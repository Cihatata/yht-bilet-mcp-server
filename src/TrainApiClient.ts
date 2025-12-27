  import type {
  Station,
  TrainAvailabilityRequest,
  TrainAvailabilityResponse,
} from "./types.js";

/**
 * Handles communication with TCDD API
 */
export class TrainApiClient {
  private readonly apiUrl =
    "https://web-api-prod-ytp.tcddtasimacilik.gov.tr/tms/train/train-availability?environment=dev&userId=1";
  private authToken: string;

  constructor(authToken: string) {
    if (!authToken) {
      throw new Error(
        "AUTH_TOKEN not found. Please define AUTH_TOKEN in .env file."
      );
    }
    this.authToken = authToken;
  }

  /**
   * Converts date format to API expected format
   * @param dateStr - Date in YYYY-MM-DD format
   * @returns Date in DD-MM-YYYY 21:00:00 format (one day prior)
   */
  private formatDateForAPI(dateStr: string): string {
    const date = new Date(dateStr);
    date.setDate(date.getDate() - 1);

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}-${month}-${year} 21:00:00`;
  }

  /**
   * Builds API request body
   */
  private buildRequestBody(
    fromStation: Station,
    toStation: Station,
    date: string,
    passengerCount: number
  ): TrainAvailabilityRequest {
    return {
      searchRoutes: [
        {
          departureStationId: fromStation.id,
          departureStationName: fromStation.name.toUpperCase(),
          arrivalStationId: toStation.id,
          arrivalStationName: toStation.name.toUpperCase(),
          departureDate: this.formatDateForAPI(date),
        },
      ],
      passengerTypeCounts: [
        {
          id: 0,
          count: passengerCount,
        },
      ],
      searchReservation: false,
      searchType: "DOMESTIC",
      blTrainTypes: ["TURISTIK_TREN"],
    };
  }

  /**
   * Builds API headers
   */
  private getHeaders(): HeadersInit {
    return {
      Accept: "application/json, text/plain, */*",
      "Accept-Language": "tr",
      Authorization: this.authToken,
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "Content-Type": "application/json",
      Origin: "https://ebilet.tcddtasimacilik.gov.tr",
      Pragma: "no-cache",
      "Sec-Fetch-Dest": "empty",
      "Sec-Fetch-Mode": "cors",
      "Sec-Fetch-Site": "same-site",
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36",
      "sec-ch-ua":
        '"Chromium";v="142", "Google Chrome";v="142", "Not_A Brand";v="99"',
      "sec-ch-ua-mobile": "?0",
      "sec-ch-ua-platform": '"macOS"',
      "unit-id": "3895",
    };
  }

  /**
   * Searches for train availability
   * @param fromStation - Departure station
   * @param toStation - Arrival station
   * @param date - Travel date (YYYY-MM-DD)
   * @param passengerCount - Number of passengers
   * @returns API response
   */
  public async searchTrainAvailability(
    fromStation: Station,
    toStation: Station,
    date: string,
    passengerCount: number
  ): Promise<TrainAvailabilityResponse> {
    const requestBody = this.buildRequestBody(
      fromStation,
      toStation,
      date,
      passengerCount
    );

    const response = await fetch(this.apiUrl, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(
        `API request failed: ${response.status} ${response.statusText}`
      );
    }

    return await response.json();
  }
}

