import type { GeoFix, GpsQuality } from '../types';

const pad = (n: number) => n.toString().padStart(2, '0');

export function formatLocalTimestamp(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}  ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function captureFilename(ts: number): string {
  const d = new Date(ts);
  return `capture-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.jpg`;
}

export function formatCoords(geo: GeoFix, decimals = 5): string {
  const ns = geo.lat >= 0 ? 'N' : 'S';
  const ew = geo.lng >= 0 ? 'E' : 'W';
  return `${Math.abs(geo.lat).toFixed(decimals)} ${ns}, ${Math.abs(geo.lng).toFixed(decimals)} ${ew}`;
}

export function gpsQuality(geo: GeoFix | null): GpsQuality {
  if (!geo) return 'none';
  if (geo.accuracyMeters < 10) return 'good';
  if (geo.accuracyMeters <= 50) return 'ok';
  return 'poor';
}

export function bytesToMb(n: number): string {
  return (n / 1024 / 1024).toFixed(1);
}
