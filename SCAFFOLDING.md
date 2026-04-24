# Scaffolding: Geotagged Camera Webapp

Starter project structure and code. Copy into a fresh directory and run.

## Project layout

```
geocam/
├── public/
│   └── favicon.svg
├── src/
│   ├── routes/
│   │   ├── Capture.tsx
│   │   ├── Gallery.tsx
│   │   ├── Detail.tsx
│   │   └── Settings.tsx
│   ├── lib/
│   │   ├── camera.ts
│   │   ├── geo.ts
│   │   ├── geocode.ts
│   │   ├── watermark.ts
│   │   ├── exif.ts
│   │   ├── storage.ts
│   │   └── download.ts
│   ├── components/
│   │   ├── CameraView.tsx
│   │   ├── PermissionGate.tsx
│   │   ├── GpsBadge.tsx
│   │   └── NoteEditor.tsx
│   ├── types.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── styles.css
├── index.html
├── vite.config.ts
├── tsconfig.json
├── package.json
└── vercel.json
```

## package.json

```json
{
  "name": "geocam",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "dexie": "^4.0.8",
    "piexifjs": "^1.0.6",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0",
    "uuid": "^10.0.0"
  },
  "devDependencies": {
    "@types/piexifjs": "^1.0.3",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@types/uuid": "^10.0.0",
    "@vitejs/plugin-react": "^4.3.1",
    "typescript": "^5.5.3",
    "vite": "^5.4.1"
  }
}
```

## vite.config.ts

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Camera requires HTTPS even locally on mobile.
    // Use a tunnel (ngrok, cloudflared) or `vite --host` + self-signed cert.
    host: true,
  },
});
```

## tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "types": ["vite/client"]
  },
  "include": ["src"]
}
```

## index.html

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#000000" />
    <title>GeoCam</title>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

## vercel.json

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Permissions-Policy", "value": "camera=(self), geolocation=(self)" }
      ]
    }
  ],
  "rewrites": [
    { "source": "/((?!assets/).*)", "destination": "/" }
  ]
}
```

## src/types.ts

```ts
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
```

## src/lib/storage.ts

```ts
import Dexie, { type Table } from 'dexie';
import type { Capture } from '../types';

class GeoCamDb extends Dexie {
  captures!: Table<Capture, string>;
  constructor() {
    super('geocam');
    this.version(1).stores({
      captures: 'id, createdAt',
    });
  }
}

export const db = new GeoCamDb();

export async function saveCapture(c: Capture) {
  await db.captures.put(c);
}

export async function listCaptures(): Promise<Capture[]> {
  return db.captures.orderBy('createdAt').reverse().toArray();
}

export async function getCapture(id: string) {
  return db.captures.get(id);
}

export async function deleteCapture(id: string) {
  await db.captures.delete(id);
}

export async function wipeAll() {
  await db.captures.clear();
}

export async function storageUsage() {
  if (!navigator.storage?.estimate) return null;
  const { usage, quota } = await navigator.storage.estimate();
  return { usage: usage ?? 0, quota: quota ?? 0 };
}
```

## src/lib/camera.ts

```ts
export async function startCamera(video: HTMLVideoElement): Promise<MediaStream> {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 4096 }, height: { ideal: 3072 } },
    audio: false,
  });
  video.srcObject = stream;
  await video.play();
  return stream;
}

export function stopCamera(stream: MediaStream | null) {
  stream?.getTracks().forEach((t) => t.stop());
}

export function captureFrame(video: HTMLVideoElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas;
}
```

## src/lib/geo.ts

```ts
import type { GeoFix } from '../types';

export function watchGeo(onFix: (fix: GeoFix) => void, onError: (e: GeolocationPositionError) => void): () => void {
  if (!navigator.geolocation) {
    onError({ code: 2, message: 'Geolocation unavailable', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
    return () => {};
  }
  const id = navigator.geolocation.watchPosition(
    (pos) => {
      onFix({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracyMeters: pos.coords.accuracy,
        capturedAt: pos.timestamp,
      });
    },
    onError,
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 }
  );
  return () => navigator.geolocation.clearWatch(id);
}
```

## src/lib/geocode.ts

```ts
const cache = new Map<string, string>();

function key(lat: number, lng: number) {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`;
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  const k = key(lat, lng);
  if (cache.has(k)) return cache.get(k)!;
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
    if (!res.ok) return null;
    const data = await res.json();
    const name =
      data.name ||
      [data.address?.suburb, data.address?.city || data.address?.town || data.address?.village, data.address?.country]
        .filter(Boolean)
        .join(', ');
    if (name) cache.set(k, name);
    return name || null;
  } catch {
    return null;
  }
}
```

## src/lib/watermark.ts

```ts
import type { GeoFix } from '../types';

function fmtDate(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}  ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function fmtCoords(geo: GeoFix): string {
  const ns = geo.lat >= 0 ? 'N' : 'S';
  const ew = geo.lng >= 0 ? 'E' : 'W';
  return `${Math.abs(geo.lat).toFixed(5)} ${ns}, ${Math.abs(geo.lng).toFixed(5)} ${ew}  (+/- ${Math.round(geo.accuracyMeters)}m)`;
}

export function drawWatermark(canvas: HTMLCanvasElement, ts: number, geo: GeoFix | null, placeName: string | null) {
  const ctx = canvas.getContext('2d')!;
  const W = canvas.width;
  const H = canvas.height;

  const lines: string[] = [fmtDate(ts)];
  if (geo) lines.push(fmtCoords(geo));
  if (placeName) lines.push(placeName);

  const stripH = Math.min(Math.round(H * 0.15), 180);
  const pad = Math.round(stripH * 0.12);
  const lineH = Math.round((stripH - pad * 2) / lines.length);
  const fontSize = Math.round(lineH * 0.7);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(0, H - stripH, W, stripH);

  ctx.font = `${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif`;
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 1;

  lines.forEach((line, i) => {
    const y = H - stripH + pad + i * lineH;
    ctx.strokeText(line, pad, y);
    ctx.fillText(line, pad, y);
  });
}
```

## src/lib/exif.ts

```ts
// piexifjs has no proper ESM types in some versions; import permissively.
import piexif from 'piexifjs';
import type { GeoFix } from '../types';

function toDms(deg: number): [[number, number], [number, number], [number, number]] {
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const m = Math.floor((abs - d) * 60);
  const s = Math.round(((abs - d) * 60 - m) * 60 * 100);
  return [[d, 1], [m, 1], [s, 100]];
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, b64] = dataUrl.split(',');
  const mime = meta.match(/data:(.*?);base64/)![1];
  const bytes = atob(b64);
  const arr = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

export async function injectGpsExif(jpeg: Blob, geo: GeoFix): Promise<Blob> {
  const dataUrl = await blobToDataUrl(jpeg);
  const d = new Date(geo.capturedAt);
  const pad = (n: number) => n.toString().padStart(2, '0');

  const gps: Record<number, unknown> = {
    [piexif.GPSIFD.GPSLatitudeRef]: geo.lat >= 0 ? 'N' : 'S',
    [piexif.GPSIFD.GPSLatitude]: toDms(geo.lat),
    [piexif.GPSIFD.GPSLongitudeRef]: geo.lng >= 0 ? 'E' : 'W',
    [piexif.GPSIFD.GPSLongitude]: toDms(geo.lng),
    [piexif.GPSIFD.GPSTimeStamp]: [[d.getUTCHours(), 1], [d.getUTCMinutes(), 1], [d.getUTCSeconds(), 1]],
    [piexif.GPSIFD.GPSDateStamp]: `${d.getUTCFullYear()}:${pad(d.getUTCMonth() + 1)}:${pad(d.getUTCDate())}`,
  };

  const exifBytes = piexif.dump({ GPS: gps });
  const newDataUrl = piexif.insert(exifBytes, dataUrl);
  return dataUrlToBlob(newDataUrl);
}
```

## src/lib/download.ts

```ts
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function captureFilename(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `capture-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.jpg`;
}
```

## src/main.tsx

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

## src/App.tsx

```tsx
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import Capture from './routes/Capture';
import Gallery from './routes/Gallery';
import Detail from './routes/Detail';
import Settings from './routes/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <main>
          <Routes>
            <Route path="/" element={<Capture />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/capture/:id" element={<Detail />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
        <nav className="tabbar">
          <NavLink to="/">Capture</NavLink>
          <NavLink to="/gallery">Gallery</NavLink>
          <NavLink to="/settings">Settings</NavLink>
        </nav>
      </div>
    </BrowserRouter>
  );
}
```

## src/routes/Capture.tsx (skeleton, wired to lib)

```tsx
import { useEffect, useRef, useState } from 'react';
import { v7 as uuidv7 } from 'uuid';
import { startCamera, stopCamera, captureFrame } from '../lib/camera';
import { watchGeo } from '../lib/geo';
import { reverseGeocode } from '../lib/geocode';
import { drawWatermark } from '../lib/watermark';
import { injectGpsExif } from '../lib/exif';
import { saveCapture } from '../lib/storage';
import { downloadBlob, captureFilename } from '../lib/download';
import type { GeoFix } from '../types';

export default function Capture() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [geo, setGeo] = useState<GeoFix | null>(null);
  const [placeName, setPlaceName] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!started) return;
    const stopWatch = watchGeo(setGeo, (e) => setError(`GPS: ${e.message}`));
    return stopWatch;
  }, [started]);

  // Debounced reverse geocode when accuracy is decent.
  useEffect(() => {
    if (!geo || geo.accuracyMeters > 50) return;
    const t = setTimeout(async () => {
      const name = await reverseGeocode(geo.lat, geo.lng);
      if (name) setPlaceName(name);
    }, 2000);
    return () => clearTimeout(t);
  }, [geo?.lat?.toFixed(4), geo?.lng?.toFixed(4)]);

  async function handleStart() {
    try {
      if (!videoRef.current) return;
      streamRef.current = await startCamera(videoRef.current);
      setStarted(true);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    return () => stopCamera(streamRef.current);
  }, []);

  async function handleShutter() {
    if (!videoRef.current || busy) return;
    setBusy(true);
    try {
      const ts = Date.now();
      const canvas = captureFrame(videoRef.current);
      drawWatermark(canvas, ts, geo, placeName);

      const blob = await new Promise<Blob>((res) =>
        canvas.toBlob((b) => res(b!), 'image/jpeg', 0.92)
      );

      const finalBlob = geo ? await injectGpsExif(blob, geo) : blob;

      // Thumbnail
      const thumbCanvas = document.createElement('canvas');
      const scale = 256 / Math.max(canvas.width, canvas.height);
      thumbCanvas.width = Math.round(canvas.width * scale);
      thumbCanvas.height = Math.round(canvas.height * scale);
      thumbCanvas.getContext('2d')!.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
      const thumb = await new Promise<Blob>((res) =>
        thumbCanvas.toBlob((b) => res(b!), 'image/jpeg', 0.75)
      );

      await saveCapture({
        id: uuidv7(),
        createdAt: ts,
        image: finalBlob,
        thumbnail: thumb,
        geo,
        placeName,
        note,
        schemaVersion: 1,
      });

      downloadBlob(finalBlob, captureFilename(ts));
      setNote('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!started) {
    return (
      <div className="start-screen">
        <button onClick={handleStart}>Start camera</button>
        {error && <p className="error">{error}</p>}
      </div>
    );
  }

  return (
    <div className="capture">
      <video ref={videoRef} playsInline muted />
      <div className="hud">
        <span className={`gps ${geo ? (geo.accuracyMeters < 10 ? 'good' : geo.accuracyMeters < 50 ? 'ok' : 'poor') : 'none'}`}>
          {geo ? `GPS +/- ${Math.round(geo.accuracyMeters)}m` : 'No GPS'}
        </span>
        {placeName && <span className="place">{placeName}</span>}
      </div>
      <textarea
        placeholder="Note (optional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <button className="shutter" onClick={handleShutter} disabled={busy}>
        {busy ? '...' : 'Shoot'}
      </button>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
```

## src/routes/Gallery.tsx (minimal)

```tsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listCaptures } from '../lib/storage';
import type { Capture } from '../types';

export default function Gallery() {
  const [items, setItems] = useState<Capture[]>([]);
  useEffect(() => {
    listCaptures().then(setItems);
  }, []);
  return (
    <div className="gallery">
      {items.map((c) => (
        <Link key={c.id} to={`/capture/${c.id}`} className="tile">
          <img src={URL.createObjectURL(c.thumbnail)} alt="" />
          <div className="meta">
            <div>{new Date(c.createdAt).toLocaleString()}</div>
            <div>{c.placeName ?? (c.geo ? `${c.geo.lat.toFixed(4)}, ${c.geo.lng.toFixed(4)}` : 'No location')}</div>
          </div>
        </Link>
      ))}
    </div>
  );
}
```

## src/routes/Detail.tsx (minimal)

```tsx
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { deleteCapture, getCapture, saveCapture } from '../lib/storage';
import { downloadBlob, captureFilename } from '../lib/download';
import type { Capture } from '../types';

export default function Detail() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Capture | null>(null);

  useEffect(() => {
    if (id) getCapture(id).then((c) => setItem(c ?? null));
  }, [id]);

  if (!item) return <div>Loading...</div>;

  async function saveNote(note: string) {
    if (!item) return;
    const updated = { ...item, note };
    await saveCapture(updated);
    setItem(updated);
  }

  return (
    <div className="detail">
      <img src={URL.createObjectURL(item.image)} alt="" />
      <div>{new Date(item.createdAt).toLocaleString()}</div>
      {item.geo && <div>{item.geo.lat.toFixed(5)}, {item.geo.lng.toFixed(5)} (+/- {Math.round(item.geo.accuracyMeters)}m)</div>}
      {item.placeName && <div>{item.placeName}</div>}
      <textarea value={item.note} onChange={(e) => saveNote(e.target.value)} />
      <button onClick={() => downloadBlob(item.image, captureFilename(item.createdAt))}>Re-download</button>
      <button onClick={async () => { await deleteCapture(item.id); history.back(); }}>Delete</button>
      <Link to="/gallery">Back</Link>
    </div>
  );
}
```

## src/routes/Settings.tsx (minimal)

```tsx
import { useEffect, useState } from 'react';
import { storageUsage, wipeAll } from '../lib/storage';

export default function Settings() {
  const [usage, setUsage] = useState<{ usage: number; quota: number } | null>(null);
  useEffect(() => { storageUsage().then(setUsage); }, []);

  const mb = (n: number) => (n / 1024 / 1024).toFixed(1);

  return (
    <div className="settings">
      <h2>Storage</h2>
      {usage ? <p>{mb(usage.usage)} MB used of ~{mb(usage.quota)} MB available</p> : <p>Unknown</p>}
      <button onClick={async () => {
        if (confirm('Delete all captures? This cannot be undone.')) {
          await wipeAll();
          alert('Wiped.');
        }
      }}>
        Wipe all captures
      </button>
      <h2>Notes</h2>
      <ul>
        <li>Captures are stored in your browser only. Clearing browser data will erase them.</li>
        <li>Photos are auto-downloaded on capture. Check your Downloads folder.</li>
        <li>GPS EXIF is written into each JPEG so other apps can read the location.</li>
      </ul>
    </div>
  );
}
```

## src/styles.css (starter only)

```css
* { box-sizing: border-box; }
html, body, #root { height: 100%; margin: 0; }
body { font-family: -apple-system, system-ui, sans-serif; background: #000; color: #fff; }

.app { display: flex; flex-direction: column; height: 100%; }
main { flex: 1; overflow: auto; }

.tabbar { display: flex; border-top: 1px solid #222; }
.tabbar a {
  flex: 1; text-align: center; padding: 0.9rem; color: #aaa; text-decoration: none;
}
.tabbar a.active { color: #fff; }

.start-screen { display: grid; place-items: center; height: 100%; gap: 1rem; }
.start-screen button { padding: 1rem 2rem; font-size: 1.2rem; }

.capture { position: relative; height: 100%; }
.capture video { width: 100%; height: 100%; object-fit: cover; }
.hud {
  position: absolute; top: 1rem; left: 1rem; right: 1rem;
  display: flex; justify-content: space-between; gap: 0.5rem;
  font-size: 0.85rem;
}
.hud .gps { padding: 0.3rem 0.6rem; border-radius: 4px; background: rgba(0,0,0,0.5); }
.gps.good { color: #6f6; }
.gps.ok { color: #fc6; }
.gps.poor, .gps.none { color: #f66; }

.capture textarea {
  position: absolute; bottom: 6rem; left: 1rem; right: 1rem;
  height: 3rem; padding: 0.5rem; background: rgba(0,0,0,0.5); color: #fff;
  border: 1px solid #444; border-radius: 4px; resize: none;
}
.shutter {
  position: absolute; bottom: 1rem; left: 50%; transform: translateX(-50%);
  width: 72px; height: 72px; border-radius: 50%; border: 4px solid #fff;
  background: rgba(255,255,255,0.2);
}

.gallery { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.5rem; padding: 0.5rem; }
.tile { color: inherit; text-decoration: none; }
.tile img { width: 100%; height: auto; display: block; }
.tile .meta { font-size: 0.75rem; padding: 0.25rem; color: #ccc; }

.detail { padding: 1rem; }
.detail img { max-width: 100%; }
.detail textarea { width: 100%; min-height: 4rem; background: #111; color: #fff; border: 1px solid #333; }

.settings { padding: 1rem; }
.error { color: #f66; }
```

## Getting started

```bash
npm install
npm run dev
# open the printed URL on your phone (same network, or use a tunnel for HTTPS)
```

For iOS testing, HTTPS is mandatory. Easiest path:

```bash
# use cloudflared or ngrok
npx cloudflared tunnel --url http://localhost:5173
```

Deploy:

```bash
# Vercel auto-detects Vite; just push to Git and import.
# Or:
npx vercel --prod
```

## What's intentionally left out

- Automated tests (add Vitest + Playwright once product shape is stable).
- Nominatim attribution UI (add a small "Geocoding by OpenStreetMap" line in Settings to comply with their usage policy).
- Error boundary / toast system (good idea but not scaffold-critical).
- Pinch-to-zoom on preview, tap-to-focus (possible with MediaStream constraints on some devices).
- Landscape layout tweaks.

## Known footguns in this scaffold

- `URL.createObjectURL(thumbnail)` in Gallery leaks if re-rendered often; add a `useEffect` cleanup when this matters.
- `confirm()` and `alert()` in Settings are placeholders; swap for a proper modal before shipping.
- Reverse geocoding runs client-side and exposes user IPs to Nominatim. Fine for personal use; note it if privacy matters.
- piexifjs uses data URLs which means two extra allocations per photo. On a large image and an old phone this can cost ~500ms. Acceptable for v1.
