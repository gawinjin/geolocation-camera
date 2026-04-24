# GeoCam

GeoCam is a phone-first browser camera for people who need geotagged photos but do not want to install a dedicated geolocation camera app.

It runs as a static website. Open it on a phone, tap **Start camera**, take a photo, and GeoCam saves a watermarked JPEG locally in the browser while also triggering a device download.

## What It Does

- Uses the phone camera from the browser, with rear-camera preference.
- Adds a visual watermark with local time, GPS coordinates, accuracy, place name, and the note typed before capture when available.
- Writes GPS EXIF metadata into captured JPEGs when a GPS fix exists.
- Allows capture without GPS, so the camera still works when location is denied or unavailable.
- Shows phone-specific recovery guidance when the browser reports that Location is blocked.
- Stores captures locally in IndexedDB for gallery/detail viewing.
- Auto-downloads each captured JPEG and keeps a manual download fallback.
- Burns the note typed before shutter into the downloaded photo, while later note edits stay local to the gallery/detail record.

## Phone Use

This app is intended for modern mobile browsers:

- iOS Safari 16+
- Android Chrome

Camera access on phones requires HTTPS. A Vercel deployment works. Plain LAN HTTP usually will not allow camera access on mobile, even if the page loads.

If the app shows `Location blocked`, the browser or OS is still denying geolocation. Allow Location for both the browser app and the site, then return to GeoCam and tap `Retry GPS`.

Local desktop testing is useful for build and route checks, but it does not prove camera, GPS, download, or EXIF behavior on phones.

## Privacy And Storage

- No account is required.
- No backend is required.
- Captures stay in the browser's IndexedDB unless the user downloads or deletes them.
- Clearing browser data deletes local captures.
- Reverse geocoding uses OpenStreetMap Nominatim and sends coordinates only when GPS accuracy is under 50m.
- Photos are not tamper-resistant. The watermark is visual context, not forensic proof.

## Tech Stack

- React
- Vite
- TypeScript
- Dexie for IndexedDB
- piexifjs for GPS EXIF injection
- Plain CSS

## Development

Install dependencies:

```powershell
npm install
```

Start the dev server:

```powershell
npm run dev -- --port 5173
```

Open:

```text
http://localhost:5173/
```

Build for production:

```powershell
npm run build
```

Preview the production build:

```powershell
npm run preview -- --port 4173
```

## Routes

- `/` - Capture screen
- `/gallery` - Local capture gallery
- `/capture/:id` - Capture detail and note editing
- `/settings` - Storage notes, limitations, and attribution

## Deployment

The app is a static SPA and can be deployed to Vercel.

The included `vercel.json`:

- Rewrites all routes to `index.html`
- Sets basic camera and geolocation permissions policy headers

## Manual Test Checklist

Test on a real phone over HTTPS:

- iOS Safari 16+
- Android Chrome
- Camera permission granted
- Camera permission denied
- Geolocation granted
- Geolocation denied
- Capture with GPS fix
- Capture without GPS fix
- Capture with a note burned into the downloaded photo
- Capture without a note and no note line in the watermark
- Download fallback after capture
- Gallery thumbnail rendering
- Detail metadata rendering
- Note editing persistence
- Delete capture
- Settings wipe all
- GPS EXIF visible in Photos or Google Photos when GPS was present

## Attribution

Reverse geocoding is provided by OpenStreetMap Nominatim. Keep the in-app attribution visible in Settings.
