import { gpsQuality } from '../lib/format';
import type { GeoFix } from '../types';

type Props = {
  geo: GeoFix | null;
};

export default function GpsBadge({ geo }: Props) {
  const quality = gpsQuality(geo);
  const label = geo ? `GPS +/- ${Math.round(geo.accuracyMeters)}m` : 'No GPS fix';
  return <span className={`gps-badge ${quality}`}>{label}</span>;
}
