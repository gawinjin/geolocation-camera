import { useEffect, useState } from 'react';
import { bytesToMb } from '../lib/format';
import { storageUsage, wipeAllCaptures } from '../lib/storage';

export default function Settings() {
  const [usage, setUsage] = useState<{ usage: number; quota: number } | null>(null);

  async function refreshUsage() {
    setUsage(await storageUsage());
  }

  useEffect(() => {
    void refreshUsage();
  }, []);

  async function wipeAll() {
    if (!window.confirm('Delete all captures? This cannot be undone.')) return;
    await wipeAllCaptures();
    await refreshUsage();
  }

  return (
    <section className="page settings-page">
      <header className="page-header">
        <h1>Settings</h1>
      </header>
      <section className="settings-section">
        <h2>Storage</h2>
        <p>{usage ? `${bytesToMb(usage.usage)} MB used of about ${bytesToMb(usage.quota)} MB available` : 'Storage estimate unavailable.'}</p>
        <button className="danger-button" type="button" onClick={wipeAll}>Wipe all captures</button>
      </section>
      <section className="settings-section">
        <h2>Notes</h2>
        <p>Captures are stored only in this browser. Clearing browser data erases them.</p>
        <p>Photos are not tamper-resistant. The watermark is visual context, not proof.</p>
        <p>iOS Safari downloads may open in Files or a new tab depending on device settings.</p>
        <p>Geocoding by OpenStreetMap Nominatim. Reverse geocoding sends coordinates to that service when GPS accuracy is under 50m.</p>
      </section>
    </section>
  );
}
