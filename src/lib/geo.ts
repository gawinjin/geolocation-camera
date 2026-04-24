import type { GeoFix } from '../types';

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
