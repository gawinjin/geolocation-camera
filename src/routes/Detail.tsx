import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useObjectUrl } from '../hooks';
import { downloadBlob } from '../lib/download';
import { captureFilename, formatCoords } from '../lib/format';
import { deleteCapture, getCapture, saveCapture } from '../lib/storage';
import type { Capture } from '../types';

export default function Detail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<Capture | null>(null);
  const [missing, setMissing] = useState(false);
  const imageUrl = useObjectUrl(item?.image);

  useEffect(() => {
    if (!id) return;
    void getCapture(id).then((capture) => {
      setItem(capture ?? null);
      setMissing(!capture);
    });
  }, [id]);

  async function updateNote(note: string) {
    if (!item) return;
    const updated = { ...item, note };
    setItem(updated);
    await saveCapture(updated);
  }

  async function remove() {
    if (!item || !window.confirm('Delete this capture? This cannot be undone.')) return;
    await deleteCapture(item.id);
    navigate('/gallery', { replace: true });
  }

  if (missing) {
    return (
      <section className="page">
        <div className="empty-state">Capture not found.</div>
        <Link className="secondary-button inline-button" to="/gallery">Back to gallery</Link>
      </section>
    );
  }

  if (!item) return <section className="page">Loading...</section>;

  return (
    <section className="page detail-page">
      <header className="page-header">
        <h1>Detail</h1>
        <Link to="/gallery">Back</Link>
      </header>
      {imageUrl && <img className="detail-image" src={imageUrl} alt="" />}
      <div className="metadata-list">
        <div>
          <span>Time</span>
          <strong>{new Date(item.createdAt).toLocaleString()}</strong>
        </div>
        <div>
          <span>Location</span>
          <strong>{item.geo ? `${formatCoords(item.geo)} (+/- ${Math.round(item.geo.accuracyMeters)}m)` : 'No GPS fix'}</strong>
        </div>
        <div>
          <span>Place</span>
          <strong>{item.placeName ?? 'Unavailable'}</strong>
        </div>
      </div>
      <label className="field-label">
        Note
        <textarea value={item.note} maxLength={300} onChange={(event) => void updateNote(event.target.value)} />
      </label>
      <div className="action-row">
        <button className="primary-button" type="button" onClick={() => downloadBlob(item.image, captureFilename(item.createdAt))}>Re-download</button>
        <button className="danger-button" type="button" onClick={remove}>Delete</button>
      </div>
    </section>
  );
}
