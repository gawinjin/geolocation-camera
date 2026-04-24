# PRD: Geotagged Camera Webapp

## 1. Summary

A browser-based camera utility that captures photos with embedded location, time, and notes. Designed for phones that lack a native geotagging camera app. Photos are saved locally in the browser and auto-downloaded to the device on capture.

**Not** an evidence or audit-trail tool. Watermarks deter casual edits but do not constitute forensic proof.

## 2. Goals

- Capture a photo using the phone's rear camera from a website (no install).
- Burn a visual watermark into the image containing time, GPS coordinates, place name, and the note typed before capture.
- Write GPS metadata into the JPEG EXIF so other apps recognize the location.
- Allow a short note per photo.
- Save photos locally (IndexedDB) and auto-download to device storage on capture.
- Work on modern mobile browsers (iOS Safari 16+, Chrome Android).
- Deploy as a static site on Vercel.

## 3. Non-goals

- No user accounts, no cloud sync, no backend.
- No tamper-resistance, cryptographic signing, or trusted timestamps.
- No offline-first / PWA install (just a website).
- No video, no burst mode, no filters.
- No multi-language support (English only for v1).
- No editing of the captured image beyond watermark and note.

## 4. Users and use cases

Single user on a mobile browser. Typical flows:

- Field notes: "I need to document where I saw X."
- Inventory or site walks where a plain photo isn't enough.
- Personal logging where location context matters later.

The user trusts themselves. There is no adversary in the threat model.

## 5. User flows

### 5.1 First visit

1. User opens the URL on their phone.
2. Landing is the Capture screen with a "Start camera" button (required by iOS).
3. Tapping it requests camera and geolocation permissions in parallel.
4. If granted, live preview starts with a GPS accuracy badge.
5. If denied, a PermissionGate explains how to re-enable in browser settings.

### 5.2 Capture

1. User sees live preview with an overlay showing current time and GPS accuracy.
2. User optionally types a note before capture.
3. User taps the shutter.
4. App freezes the frame, draws the watermark including the pre-capture note when present, encodes JPEG, injects GPS EXIF.
5. App writes the result to IndexedDB and triggers a silent download.
6. Browser's native "downloaded" indicator appears (outside app control).
7. App returns to live preview, ready for the next shot.

### 5.3 Gallery

1. User navigates to Gallery.
2. Grid of thumbnails, newest first, shows date and place name.
3. Tapping a thumbnail opens Detail.

### 5.4 Detail

1. Full-size image preview.
2. Metadata shown: timestamp, coordinates, place name, accuracy.
3. Note is editable; changes persist to IndexedDB only and do not alter the already downloaded image.
4. Actions: re-download, delete.

### 5.5 Settings

1. Storage used (MB) and estimated capacity.
2. Wipe all captures (with confirm).

## 6. Functional requirements

### 6.1 Camera

- Use `getUserMedia` with `facingMode: { ideal: 'environment' }`.
- Require HTTPS (Vercel provides).
- Re-acquire stream on `visibilitychange` when tab returns to foreground.
- Show a retry control if the stream fails.

### 6.2 Geolocation

- Use `watchPosition` with `enableHighAccuracy: true`.
- Display live accuracy as a colored badge:
  - green: < 10m
  - amber: 10 to 50m
  - red: > 50m or no fix
- Do not block capture on GPS; allow shooting with "no fix" state, which produces a photo without geo metadata.

### 6.3 Reverse geocoding

- Provider: Nominatim (OpenStreetMap), free tier.
- Trigger only when accuracy < 50m and fix has been stable for 2 seconds.
- Cache by coordinates rounded to 4 decimals (~11m).
- On failure or offline, display coordinates only.
- Include a descriptive `Referer` via the browser default; Nominatim requires attribution and reasonable usage.

### 6.4 Watermark

- Rendered on a canvas at full image resolution.
- Bottom strip, height = min(15% of image height, 180px).
- Background: rgba(0, 0, 0, 0.55).
- Text: white system sans, 1px dark stroke for legibility.
- Lines (omit any that are unavailable):
  1. `YYYY-MM-DD  HH:MM:SS` (local time, 24h)
  2. `<lat> N/S, <lng> E/W  (+/- <accuracy>m)`
  3. `<place name>`
  4. `Note: <note text>` when the note typed before capture is non-empty.
- Detail-page note edits update local app storage only; they do not redraw or re-download the image.

### 6.5 EXIF GPS

- Inject using `piexifjs`:
  - GPSLatitude / GPSLatitudeRef
  - GPSLongitude / GPSLongitudeRef
  - GPSTimeStamp, GPSDateStamp
- Skip EXIF injection when no GPS fix is available.

### 6.6 Storage

- IndexedDB via Dexie.
- Schema v1: `captures` table keyed by UUID v7.
- Store watermarked JPEG blob and 256px thumbnail blob.
- Show storage-used estimate in Settings via `navigator.storage.estimate()`.

### 6.7 Auto-download

- Triggered immediately after successful save.
- Filename pattern: `capture-YYYYMMDD-HHMMSS.jpg`.
- Mechanism: hidden `<a download>` click.
- No in-app confirmation or toast (user sees only the browser's own download indicator).
- On iOS Safari: the browser may open the image in a new tab; this is an OS limitation and acceptable for v1.

### 6.8 Permissions UX

- Handle three states per permission: prompt, granted, denied.
- Denied state shows a gated screen with platform-specific instructions (iOS Settings > Safari > Camera, Chrome site settings).
- No programmatic re-prompt (browsers ignore it once denied).

## 7. Non-functional requirements

- Shutter-to-download should complete in < 2 seconds on a mid-range 2023 phone for a 12MP capture.
- First meaningful paint < 1.5s on 4G.
- No runtime dependencies on a backend after initial page load (Nominatim excepted).
- Bundle size < 250KB gzipped.

## 8. Tech stack

- React + Vite + TypeScript
- Dexie (IndexedDB wrapper)
- piexifjs (EXIF writing)
- No UI framework (vanilla CSS or Tailwind at author's choice)
- Deployed on Vercel as a static SPA

## 9. Known limitations (document in-app)

- Clearing browser data erases all captures.
- Browser storage has quotas (Safari ~1GB, Chrome variable); users may hit limits after hundreds of photos.
- Photos are not tamper-resistant. Anyone can edit them.
- iOS Safari downloads go to Files, not Photos. User must manually move if they want them in the camera roll.
- Reverse geocoding requires network; offline captures show coords only.
- Client clock is trusted as-is.

## 10. Success criteria (v1 shipped)

- User can go from URL to downloaded geotagged photo in < 30 seconds on first visit (including permission grants).
- Captured photos open in iOS Photos / Google Photos with correct GPS location.
- Gallery renders 100 captures without jank.
- No server-side code required.

## 11. Open questions (defer)

- Bulk export as ZIP: add if users start hitting storage limits.
- Burning note text into watermark as an option: likely yes in v2.
- Custom watermark template: v2+.
- Sharing via Web Share API: low priority since auto-download is primary exit path.
