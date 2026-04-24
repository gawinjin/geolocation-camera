import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useObjectUrl } from '../hooks';
import { formatCoords } from '../lib/format';
import { listCaptures } from '../lib/storage';
import type { Capture } from '../types';

export default function Gallery() {
  const [items, setItems] = useState<Capture[]>([]);

  useEffect(() => {
    void listCaptures().then(setItems);
  }, []);

  return (
    <section className="page gallery-page">
      <header className="page-header">
        <h1>Gallery</h1>
        <span>{items.length} captures</span>
      </header>
      {items.length === 0 ? (
        <div className="empty-state">No captures yet.</div>
      ) : (
        <div className="gallery-grid">
          {items.map((item) => <GalleryTile key={item.id} item={item} />)}
        </div>
      )}
    </section>
  );
}

function GalleryTile({ item }: { item: Capture }) {
  const url = useObjectUrl(item.thumbnail);
  const location = item.placeName ?? (item.geo ? formatCoords(item.geo, 4) : 'No location');
  return (
    <Link to={`/capture/${item.id}`} className="gallery-tile">
      {url && <img src={url} alt="" loading="lazy" />}
      <span>{new Date(item.createdAt).toLocaleString()}</span>
      <strong>{location}</strong>
    </Link>
  );
}
