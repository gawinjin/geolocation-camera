import type { GeoFix } from '../types';

export function isGeoPermissionDenied(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 1;
}

export function geoErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    if (error.code === 1) return 'Location blocked';
    if (error.code === 2) return 'GPS unavailable';
    if (error.code === 3) return 'GPS timeout';
  }
  return error instanceof Error ? error.message : 'GPS could not be started';
}

export function getCurrentGeo(): Promise<GeoFix> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not available in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracyMeters: pos.coords.accuracy, capturedAt: pos.timestamp }),
      reject,
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
    );
  });
}

export function watchGeo(onFix: (fix: GeoFix) => void, onError: (error: GeolocationPositionError | Error) => void): () => void {
  if (!navigator.geolocation) {
    onError(new Error('Geolocation is not available in this browser.'));
    return () => undefined;
  }
  const id = navigator.geolocation.watchPosition(
    (pos) => onFix({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracyMeters: pos.coords.accuracy, capturedAt: pos.timestamp }),
    onError,
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 }
  );
  return () => navigator.geolocation.clearWatch(id);
}
