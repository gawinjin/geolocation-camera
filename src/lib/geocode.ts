const cache = new Map<string, string>();
let lastRequestAt = 0;

function key(lat: number, lng: number): string {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`;
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  const cacheKey = key(lat, lng);
  const cached = cache.get(cacheKey);
  if (cached) return cached;
  const waitMs = Math.max(0, 1100 - (Date.now() - lastRequestAt));
  if (waitMs) await new Promise((resolve) => window.setTimeout(resolve, waitMs));
  lastRequestAt = Date.now();

  try {
    const params = new URLSearchParams({ format: 'jsonv2', lat: String(lat), lon: String(lng), zoom: '16' });
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, { headers: { 'Accept-Language': 'en' } });
    if (!res.ok) return null;
    const data = (await res.json()) as { name?: string; display_name?: string; address?: Record<string, string | undefined> };
    const address = data.address ?? {};
    const name =
      data.name ||
      [address.road, address.suburb || address.neighbourhood, address.city || address.town || address.village, address.state, address.country]
        .filter(Boolean)
        .slice(0, 3)
        .join(', ') ||
      data.display_name;
    if (name) cache.set(cacheKey, name);
    return name || null;
  } catch {
    return null;
  }
}
