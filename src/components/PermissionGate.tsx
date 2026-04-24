import type { PermissionSnapshot } from '../types';

type Props = {
  permissions: PermissionSnapshot;
  error: string | null;
  onRetry: () => void;
};

export default function PermissionGate({ permissions, error, onRetry }: Props) {
  const blocked = permissions.camera === 'denied' || permissions.geolocation === 'denied';

  return (
    <section className="permission-panel">
      <h1>GeoCam</h1>
      <p className="lede">Capture photos with time, location, and GPS metadata from your browser.</p>
      {error && <p className="error-text">{error}</p>}
      {blocked && (
        <div className="permission-help">
          <p>Permissions are blocked for this site.</p>
          <p>iPhone: Settings &gt; Safari &gt; Camera and Location, then allow this website.</p>
          <p>Android Chrome: site settings &gt; Camera and Location, then allow.</p>
        </div>
      )}
      <button className="primary-button" type="button" onClick={onRetry}>Start camera</button>
      <p className="small-muted">Camera starts only after tapping this button. GPS can be denied and capture still works.</p>
    </section>
  );
}
