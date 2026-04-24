import { useCallback, useEffect, useRef, useState } from 'react';
import GpsBadge from '../components/GpsBadge';
import PermissionGate from '../components/PermissionGate';
import { captureFrame, startCamera, stopCamera, streamIsLive } from '../lib/camera';
import { downloadBlob } from '../lib/download';
import { injectGpsExif } from '../lib/exif';
import { captureFilename } from '../lib/format';
import { reverseGeocode } from '../lib/geocode';
import { geoErrorMessage, getCurrentGeo, isGeoPermissionDenied, watchGeo } from '../lib/geo';
import { canvasToJpeg, createThumbnail } from '../lib/image';
import { uuidV7 } from '../lib/id';
import { cameraErrorMessage, getPermissionSnapshot } from '../lib/permissions';
import { saveCapture } from '../lib/storage';
import { drawWatermark } from '../lib/watermark';
import type { GeoFix, PermissionSnapshot } from '../types';

export default function Capture() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [started, setStarted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [geo, setGeo] = useState<GeoFix | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [placeName, setPlaceName] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<PermissionSnapshot>({ camera: 'unknown', geolocation: 'unknown' });
  const [lastDownload, setLastDownload] = useState<{ blob: Blob; filename: string } | null>(null);
  const [geoRequesting, setGeoRequesting] = useState(false);
  const [geoWatching, setGeoWatching] = useState(false);
  const geocodeKey = geo && geo.accuracyMeters < 50 ? `${geo.lat.toFixed(4)},${geo.lng.toFixed(4)}` : null;

  const refreshPermissions = useCallback(async () => {
    setPermissions(await getPermissionSnapshot());
  }, []);

  const startGps = useCallback(async () => {
    if (geoRequesting) return;
    setGeoRequesting(true);
    try {
      setGeoError(null);
      const fix = await getCurrentGeo();
      setGeo(fix);
      setGeoWatching(true);
      await refreshPermissions();
    } catch (error) {
      if (isGeoPermissionDenied(error)) {
        setGeo(null);
        setGeoWatching(false);
      }
      setGeoError(geoErrorMessage(error));
      await refreshPermissions();
    } finally {
      setGeoRequesting(false);
    }
  }, [geoRequesting, refreshPermissions]);

  const start = useCallback(async () => {
    setCameraError(null);
    void startGps();
    await refreshPermissions();
    try {
      if (!videoRef.current) throw new Error('Camera preview is not ready.');
      stopCamera(streamRef.current);
      streamRef.current = await startCamera(videoRef.current);
      setStarted(true);
      await refreshPermissions();
    } catch (error) {
      setStarted(false);
      setCameraError(cameraErrorMessage(error));
      await refreshPermissions();
    }
  }, [refreshPermissions, startGps]);

  useEffect(() => {
    void refreshPermissions();
  }, [refreshPermissions]);

  useEffect(() => {
    if (!started || !geoWatching) return;
    const stopWatching = watchGeo(
      (fix) => {
        setGeo(fix);
        setGeoError(null);
      },
      (error) => {
        if ('code' in error && error.code === error.PERMISSION_DENIED) {
          setGeo(null);
          setGeoWatching(false);
        }
        setGeoError(geoErrorMessage(error));
        void refreshPermissions();
      }
    );
    return stopWatching;
  }, [geoWatching, refreshPermissions, started]);

  useEffect(() => {
    if (!geocodeKey) {
      setPlaceName(null);
      return;
    }
    const [lat, lng] = geocodeKey.split(',').map(Number);
    const timer = window.setTimeout(() => {
      void reverseGeocode(lat, lng).then((name) => setPlaceName(name));
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [geocodeKey]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible' || !started) return;
      if (!streamIsLive(streamRef.current)) void start();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [start, started]);

  useEffect(() => () => stopCamera(streamRef.current), []);

  async function handleShutter() {
    if (busy) return;
    setBusy(true);
    setCameraError(null);
    try {
      if (!videoRef.current) throw new Error('Camera preview is not ready.');
      const timestamp = Date.now();
      const canvas = captureFrame(videoRef.current);
      drawWatermark(canvas, timestamp, geo, placeName, note);
      const watermarked = await canvasToJpeg(canvas, 0.92);
      const image = geo ? await injectGpsExif(watermarked, geo) : watermarked;
      const thumbnail = await createThumbnail(canvas);
      const filename = captureFilename(timestamp);
      await saveCapture({ id: uuidV7(), createdAt: timestamp, image, thumbnail, geo, placeName, note, schemaVersion: 1 });
      downloadBlob(image, filename);
      setLastDownload({ blob: image, filename });
      setNote('');
    } catch (error) {
      setCameraError(error instanceof Error ? error.message : 'Photo capture failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`capture-screen ${started ? 'active' : 'waiting'}`}>
      <video ref={videoRef} className="camera-video" playsInline muted aria-label="Live camera preview" />
      {!started ? (
        <div className="start-overlay">
          <PermissionGate permissions={permissions} error={cameraError} onRetry={start} />
        </div>
      ) : (
        <>
          <div className="top-hud">
            <GpsBadge geo={geo} />
            {placeName ? (
              <span className="place-chip">{placeName}</span>
            ) : geoError ? (
              <button className="place-chip muted geo-retry-chip" type="button" onClick={startGps} disabled={geoRequesting}>{geoError} - Retry GPS</button>
            ) : !geo ? (
              <button className="place-chip muted geo-retry-chip" type="button" onClick={startGps} disabled={geoRequesting}>{geoRequesting ? 'Starting GPS...' : 'Start GPS'}</button>
            ) : null}
          </div>
          {geoError === 'Location blocked' && (
            <div className="gps-help-panel">
              <strong>Location is blocked for this site.</strong>
              <span>Allow Location for this browser app and this website, then return here and tap Retry GPS.</span>
              <span>iPhone: Settings &gt; Privacy &amp; Security &gt; Location Services &gt; Safari Websites, and the site Location setting must be Allow.</span>
              <span>Android Chrome: lock icon or site settings &gt; Permissions &gt; Location &gt; Allow.</span>
            </div>
          )}
          {cameraError && (
            <div className="floating-error">
              <span>{cameraError}</span>
              <button type="button" onClick={start}>Retry</button>
            </div>
          )}
          <div className="capture-controls">
            <textarea aria-label="Optional note" placeholder="Note (optional)" value={note} maxLength={300} onChange={(event) => setNote(event.target.value)} />
            <div className="shutter-row">
              {lastDownload ? (
                <button className="secondary-button" type="button" onClick={() => downloadBlob(lastDownload.blob, lastDownload.filename)}>Download</button>
              ) : (
                <span className="button-spacer" />
              )}
              <button className="shutter-button" type="button" onClick={handleShutter} disabled={busy} aria-label="Take photo"><span>{busy ? '...' : ''}</span></button>
              <span className="button-spacer" />
            </div>
          </div>
        </>
      )}
    </section>
  );
}
