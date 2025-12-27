import type {
  Station,
  TrainAvailabilityResponse,
  Train,
  TrainAvailability,
} from "./types.ts";

/**
 * Formats API responses into user-friendly text
 */
export class ResponseFormatter {
  private readonly WHEELCHAIR_CABIN_CLASS_ID = 12;

  /**
   * Formats train availability response
   */
  public formatTrainAvailabilityResponse(
    response: TrainAvailabilityResponse,
    fromStation: Station,
    toStation: Station,
    date: string,
    passengerCount: number,
    includeWheelchairSeats: boolean
  ): string {
    const formattedDate = new Date(date).toLocaleDateString("tr-TR");

    // Check if trainLegs exists and has data
    if (!response.trainLegs || response.trainLegs.length === 0) {
      return `✗ ${fromStation.name} - ${toStation.name} arası ${formattedDate} tarihi için ${passengerCount} yolcu ile bilet bulunamadı.`;
    }

    const trainLeg = response.trainLegs[0];

    if (
      !trainLeg.trainAvailabilities ||
      trainLeg.trainAvailabilities.length === 0
    ) {
      return `✗ ${fromStation.name} - ${toStation.name} arası ${formattedDate} tarihi için ${passengerCount} yolcu ile bilet bulunamadı.`;
    }

    // Filter and format future trains
    const futureTrains = this.filterAndFormatFutureTrains(
      trainLeg.trainAvailabilities,
      fromStation,
      toStation,
      includeWheelchairSeats
    );

    if (futureTrains.length === 0) {
      return `✗ ${fromStation.name} - ${toStation.name} arası ${formattedDate} tarihi için gelecekte kalkacak tren bulunamadı.`;
    }

    return this.buildSuccessMessage(
      fromStation.name,
      toStation.name,
      formattedDate,
      futureTrains
    );
  }

  /**
   * Filters and formats future trains
   */
  private filterAndFormatFutureTrains(
    trainAvailabilities: TrainAvailability[],
    fromStation: Station,
    toStation: Station,
    includeWheelchairSeats: boolean
  ): string[] {
    const now = new Date();
    const futureTrains: string[] = [];

    for (const availability of trainAvailabilities) {
      if (!availability.trains || availability.trains.length === 0) {
        continue;
      }

      const train = availability.trains[0];
      const trainInfo = this.formatSingleTrain(
        train,
        availability,
        fromStation,
        toStation,
        now,
        includeWheelchairSeats
      );

      if (trainInfo) {
        futureTrains.push(trainInfo);
      }
    }

    return futureTrains;
  }

  /**
   * Formats a single train
   */
  private formatSingleTrain(
    train: Train,
    availability: TrainAvailability,
    fromStation: Station,
    toStation: Station,
    now: Date,
    includeWheelchairSeats: boolean
  ): string | null {
    const trainName = train.commercialName || "Tren";

    // Get departure and arrival times
    const times = this.extractTrainTimes(train, fromStation, toStation);

    if (!times) {
      return null;
    }

    // Skip trains that have already departed
    if (times.departureDateTime <= now) {
      return null;
    }

    // Filter wheelchair seats if needed
    const filteredTrain = includeWheelchairSeats 
      ? train 
      : this.filterWheelchairSeats(train);

    // Skip train if only wheelchair seats were available
    if (!this.hasAvailableSeats(filteredTrain)) {
      return null;
    }

    return this.buildTrainInfoString(
      trainName,
      times.departureTime,
      times.arrivalTime,
      availability.minPrice,
      filteredTrain
    );
  }

  /**
   * Filters out wheelchair cabin class from train
   */
  private filterWheelchairSeats(train: Train): Train {
    if (!train.cabinClassAvailabilities) {
      return train;
    }

    return {
      ...train,
      cabinClassAvailabilities: train.cabinClassAvailabilities.filter( 
        (cabin) => cabin.cabinClass.id !== this.WHEELCHAIR_CABIN_CLASS_ID
      ),
    };
  }

  /**
   * Checks if train has any available seats
   */
  private hasAvailableSeats(train: Train): boolean {
    if (!train.cabinClassAvailabilities || train.cabinClassAvailabilities.length === 0) {
      return false;
    }

    return train.cabinClassAvailabilities.some(
      (cabin) => cabin.availabilityCount > 0
    );
  }

  /**
   * Extracts departure and arrival times from train
   */
  private extractTrainTimes(
    train: Train,
    fromStation: Station,
    toStation: Station
  ): {
    departureTime: string;
    arrivalTime: string;
    departureDateTime: Date;
  } | null {
    if (!train.trainSegments || train.trainSegments.length === 0) {
      return null;
    }

    // Find departure segment
    const departureSegment = train.trainSegments.find(
      (segment) => segment.departureStationId === fromStation.id
    );

    if (!departureSegment || !departureSegment.departureTime) {
      return null;
    }

    const departureDateTime = new Date(departureSegment.departureTime);
    const departureTime = departureDateTime.toLocaleTimeString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    // Find arrival segment
    const arrivalSegment = train.trainSegments.find(
      (segment) => segment.arrivalStationId === toStation.id
    );

    if (!arrivalSegment || !arrivalSegment.arrivalTime) {
      return null;
    }

    const arrivalDateTime = new Date(arrivalSegment.arrivalTime);
    const arrivalTime = arrivalDateTime.toLocaleTimeString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    return { departureTime, arrivalTime, departureDateTime };
  }

  /**
   * Builds train info string
   */
  private buildTrainInfoString(
    trainName: string,
    departureTime: string,
    arrivalTime: string,
    minPrice: number,
    train: Train
  ): string {
    let info = `🚂 ${trainName} (${departureTime} - ${arrivalTime}):\n`;
    info += `   Minimum Fiyat: ${minPrice} TL\n`;

    if (
      train.cabinClassAvailabilities &&
      train.cabinClassAvailabilities.length > 0
    ) {
      info += `   \n   📍 Müsait Kabinler:\n`;

      for (const cabin of train.cabinClassAvailabilities) {
        const cabinName =
          cabin.cabinClass.name || cabin.cabinClass.code || "Bilinmeyen";
        const availableCount = cabin.availabilityCount;

        if (availableCount > 0) {
          info += `      • ${cabinName}: ${availableCount} koltuk\n`;
        } else {
          info += `      • ${cabinName}: Dolu\n`;
        }
      }
    }

    info += `\n`;
    return info;
  }

  /**
   * Builds success message
   */
  private buildSuccessMessage(
    fromStationName: string,
    toStationName: string,
    formattedDate: string,
    futureTrains: string[]
  ): string {
    let message = `✓ ${fromStationName} - ${toStationName} arası ${formattedDate} tarihi için ${futureTrains.length} adet tren sefer bulundu.\n\n`;
    message += futureTrains.join("");
    return message;
  }
}

