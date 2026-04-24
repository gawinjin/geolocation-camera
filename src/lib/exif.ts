import piexif from 'piexifjs';
import type { GeoFix } from '../types';

function toDms(value: number): [[number, number], [number, number], [number, number]] {
  const abs = Math.abs(value);
  const degrees = Math.floor(abs);
  const minutesFloat = (abs - degrees) * 60;
  const minutes = Math.floor(minutesFloat);
  const seconds = Math.round((minutesFloat - minutes) * 60 * 10000);
  return [[degrees, 1], [minutes, 1], [seconds, 10000]];
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('Could not read image blob.'));
    reader.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [metadata, body] = dataUrl.split(',');
  const mime = metadata.match(/data:(.*?);base64/)?.[1] ?? 'image/jpeg';
  const bytes = atob(body);
  const output = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i += 1) output[i] = bytes.charCodeAt(i);
  return new Blob([output], { type: mime });
}

export async function injectGpsExif(jpeg: Blob, geo: GeoFix): Promise<Blob> {
  const dataUrl = await blobToDataUrl(jpeg);
  const d = new Date(geo.capturedAt);
  const pad = (n: number) => n.toString().padStart(2, '0');
  const gps = {
    [piexif.GPSIFD.GPSLatitudeRef]: geo.lat >= 0 ? 'N' : 'S',
    [piexif.GPSIFD.GPSLatitude]: toDms(geo.lat),
    [piexif.GPSIFD.GPSLongitudeRef]: geo.lng >= 0 ? 'E' : 'W',
    [piexif.GPSIFD.GPSLongitude]: toDms(geo.lng),
    [piexif.GPSIFD.GPSTimeStamp]: [[d.getUTCHours(), 1], [d.getUTCMinutes(), 1], [d.getUTCSeconds(), 1]],
    [piexif.GPSIFD.GPSDateStamp]: `${d.getUTCFullYear()}:${pad(d.getUTCMonth() + 1)}:${pad(d.getUTCDate())}`
  };
  return dataUrlToBlob(piexif.insert(piexif.dump({ GPS: gps }), dataUrl));
}
