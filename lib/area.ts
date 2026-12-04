/** Rough area: two decimals is about 1 km. Used on the phone and again on the server. */
export type RoughArea = { lat: number; lng: number };

const round2 = (value: number) => Math.round(value * 100) / 100;

export function roundArea(lat: number, lng: number): RoughArea | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  // `+ 0` turns -0 into 0 so the stored string never reads "-0.00".
  return { lat: round2(lat) + 0, lng: round2(lng) + 0 };
}

/** Stored on the voice as "lat,lng". */
export function areaString(area: RoughArea): string {
  return `${area.lat.toFixed(2)},${area.lng.toFixed(2)}`;
}

export function osmLink(area: string): string | null {
  const [lat, lng] = area.split(",").map(Number);
  const rounded = roundArea(lat, lng);
  if (!rounded) return null;
  return `https://www.openstreetmap.org/?mlat=${rounded.lat}&mlon=${rounded.lng}#map=14/${rounded.lat}/${rounded.lng}`;
}
