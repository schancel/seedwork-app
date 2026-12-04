import { areaString, roundArea } from "./area";

/**
 * SIMULATED rough areas for the Hills demo's photo voices, so the steward map is not empty.
 * Not real locations: a stable pick from the voice id around three Harare high-density
 * suburbs, jittered and rounded to two decimals (about 1 km), like a real shared area.
 */
const CENTRES = [
  { name: "Budiriro", lat: -17.89, lng: 30.93 },
  { name: "Glen View", lat: -17.9, lng: 30.96 },
  { name: "Mabvuku", lat: -17.83, lng: 31.15 },
];

function hash(text: string): number {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

export function simulatedArea(voiceId: string): string {
  const h = hash(voiceId);
  const centre = CENTRES[h % CENTRES.length];
  const dLat = (((h >>> 4) % 5) - 2) / 100;
  const dLng = (((h >>> 8) % 5) - 2) / 100;
  const area = roundArea(centre.lat + dLat, centre.lng + dLng);
  return area ? areaString(area) : `${centre.lat.toFixed(2)},${centre.lng.toFixed(2)}`;
}
