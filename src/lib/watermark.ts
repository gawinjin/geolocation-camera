import type { GeoFix } from '../types';
import { formatCoords, formatLocalTimestamp } from './format';

export function drawWatermark(canvas: HTMLCanvasElement, timestamp: number, geo: GeoFix | null, placeName: string | null, note: string): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available.');
  const width = canvas.width;
  const height = canvas.height;
  const cleanNote = note.trim();
  const timestampLine = formatLocalTimestamp(timestamp);
  const geoLine = geo ? `${formatCoords(geo)}  (+/- ${Math.round(geo.accuracyMeters)}m)` : '';
  const detailLines = [placeName, cleanNote ? `Note: ${cleanNote}` : null].filter(Boolean) as string[];
  const primaryFontSize = Math.max(34, Math.min(64, Math.round(width / 28)));
  const detailFontSize = Math.max(30, Math.round(primaryFontSize * 0.88));
  const padding = Math.max(24, Math.round(width * 0.02));
  const rowGap = Math.max(8, Math.round(primaryFontSize * 0.22));
  const primaryLineHeight = Math.round(primaryFontSize * 1.18);
  const detailLineHeight = Math.round(detailFontSize * 1.18);
  const neededHeight = padding * 2 + primaryLineHeight + detailLines.length * detailLineHeight + Math.max(0, detailLines.length) * rowGap;
  const stripHeight = Math.max(neededHeight, Math.min(Math.round(height * (cleanNote ? 0.24 : 0.18)), cleanNote ? 360 : 300));
  const top = height - stripHeight;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(0, top, width, stripHeight);
  ctx.textBaseline = 'top';

  ctx.font = font(primaryFontSize);
  const columnGap = Math.max(24, Math.round(width * 0.04));
  const columnWidth = geoLine ? (width - padding * 2 - columnGap) / 2 : width - padding * 2;
  drawText(ctx, timestampLine, padding, top + padding, columnWidth, 'left', primaryFontSize);
  if (geoLine) drawText(ctx, geoLine, width - padding, top + padding, columnWidth, 'right', primaryFontSize);

  ctx.font = font(detailFontSize);
  detailLines.forEach((line, index) => {
    const y = top + padding + primaryLineHeight + rowGap + index * detailLineHeight;
    drawText(ctx, line, padding, y, width - padding * 2, 'left', detailFontSize);
  });
}

function font(size: number): string {
  return `700 ${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif`;
}

function drawText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, align: CanvasTextAlign, fontSize: number): void {
  const trimmed = fitText(ctx, text, maxWidth);
  ctx.textAlign = align;
  ctx.lineWidth = Math.max(2, Math.round(fontSize / 14));
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
  ctx.fillStyle = '#fff';
  ctx.strokeText(trimmed, x, y);
  ctx.fillText(trimmed, x, y);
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
