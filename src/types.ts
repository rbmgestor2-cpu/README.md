export interface Location {
  lat: number;
  lng: number;
  address: string;
}

export type StopStatus = 'pending' | 'completed' | 'failed' | 'skipped';

export interface Stop {
  id: string;
  location: Location;
  status: StopStatus;
  order: number;
  notes?: string;
  contactName?: string;
  phone?: string;
  cep?: string;
  originallyOrder?: number;
}

export interface RouteStats {
  totalDistance: number; // in km
  totalTime: number; // in minutes
  completedStops: number;
  totalStops: number;
}
