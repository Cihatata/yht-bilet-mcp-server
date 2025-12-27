export interface Station {
  name: string;
  id: number;
}

export interface SearchRoute {
  departureStationId: number;
  departureStationName: string;
  arrivalStationId: number;
  arrivalStationName: string;
  departureDate: string;
}

export interface PassengerTypeCount {
  id: number;
  count: number;
}

export interface TrainAvailabilityRequest {
  searchRoutes: SearchRoute[];
  passengerTypeCounts: PassengerTypeCount[];
  searchReservation: boolean;
  searchType: string;
  blTrainTypes: string[];
}

export interface TrainAvailabilityResponse {
  trainLegs?: TrainLeg[];
}

export interface TrainLeg {
  resultCount: number;
  trainAvailabilities: TrainAvailability[];
}

export interface TrainAvailability {
  minPrice: number;
  totalTripTime: number;
  trains: Train[];
}

export interface Train {
  id: number;
  commercialName: string;
  trainSegments: TrainSegment[];
  cabinClassAvailabilities: CabinClassAvailability[];
}

export interface TrainSegment {
  arrivalStationId: number;
  arrivalTime: Date;
  departureStationId: number;
  departureTime: Date;
}

export interface CabinClassAvailability {
  availabilityCount: number;
  cabinClass: CabinClass;
}

export interface CabinClass {
  id: number;
  code: string;
  name: string;
  additionalServices: any;
  bookingClassModels: any;
  showAvailabilityOnQuery: boolean;
}