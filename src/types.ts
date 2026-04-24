export type PermissionStateName = 'prompt' | 'granted' | 'denied' | 'unknown';

export type PermissionSnapshot = {
  camera: PermissionStateName;
  geolocation: PermissionStateName;
};

export type GeoFix = {
  lat: number;
  lng: number;
  accuracyMeters: number;
  capturedAt: number;
};

export type Capture = {
  id: string;
  createdAt: number;
  image: Blob;
  thumbnail: Blob;
  geo: GeoFix | null;
  placeName: string | null;
  note: string;
  schemaVersion: 1;
};

export type GpsQuality = 'good' | 'ok' | 'poor' | 'none';
