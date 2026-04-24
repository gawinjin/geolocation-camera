import type { GeoFix } from '../types';
import { formatCoords, formatLocalTimestamp } from './format';

export function drawWatermark(canvas: HTMLCanvasElement, timestamp: number, geo: GeoFix | null, placeName: string | null, note: string): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available.');
  const width = canvas.width;
  const height = canvas.height;
  const lines = [formatLocalTimestamp(timestamp)];
  const cleanNote = note.trim();
  if (geo) lines.push(`${formatCoords(geo)}  (+/- ${Math.round(geo.accuracyMeters)}m)`);
  if (placeName) lines.push(placeName);
  if (cleanNote) lines.push(`Note: ${cleanNote}`);
  const stripRatio = cleanNote ? 0.22 : 0.15;
  const maxStripHeight = cleanNote ? 260 : 180;
  const stripHeight = Math.min(Math.round(height * stripRatio), maxStripHeight);
  const padding = Math.max(14, Math.round(stripHeight * 0.12));
  const lineHeight = (stripHeight - padding * 2) / lines.length;
  const fontSize = Math.max(18, Math.min(44, Math.round(lineHeight * 0.68)));
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(0, height - stripHeight, width, stripHeight);
  ctx.font = `${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif`;
  ctx.textBaseline = 'top';
  ctx.lineWidth = Math.max(1, Math.round(fontSize / 18));
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillStyle = '#fff';
  lines.forEach((line, index) => {
    const y = height - stripHeight + padding + index * lineHeight;
    const trimmed = fitText(ctx, line, width - padding * 2);
    ctx.strokeText(trimmed, padding, y);
    ctx.fillText(trimmed, padding, y);
  });
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (ctx.measureText(`${text.slice(0, mid)}...`).width <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return `${text.slice(0, lo).trimEnd()}...`;
}
