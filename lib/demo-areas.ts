import { areaString, roundArea } from "./area";

/**
 * SIMULATED rough areas for the Hills demo's photo voices, so the steward map is not empty.
 * Not real locations: the voice's named suburb (approximate centre) when known, otherwise a
 * stable pick from Budiriro, Glen View and Mabvuku, jittered by the voice id and rounded
 * to two decimals (about 1 km), like a real shared area.
 */
const SUBURBS: Record<string, { lat: number; lng: number }> = {
  Budiriro: { lat: -17.89, lng: 30.93 },
  "Glen View": { lat: -17.9, lng: 30.96 },
  Mabvuku: { lat: -17.83, lng: 31.15 },
  "Glen Norah": { lat: -17.91, lng: 30.98 },
  Highfield: { lat: -17.87, lng: 31.0 },
  Kambuzuma: { lat: -17.85, lng: 30.96 },
  Kuwadzana: { lat: -17.83, lng: 30.92 },
  Mbare: { lat: -17.86, lng: 31.04 },
  Waterfalls: { lat: -17.89, lng: 31.03 },
  Hopley: { lat: -17.92, lng: 31.02 },
  Hatfield: { lat: -17.88, lng: 31.09 },
};

const FALLBACK = ["Budiriro", "Glen View", "Mabvuku"];

function hash(text: string): number {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

export function simulatedArea(voiceId: string, suburb?: string): string {
  const h = hash(voiceId);
  const centre = (suburb && SUBURBS[suburb]) || SUBURBS[FALLBACK[h % FALLBACK.length]];
  const dLat = (((h >>> 4) % 3) - 1) / 100;
  const dLng = (((h >>> 8) % 3) - 1) / 100;
  const area = roundArea(centre.lat + dLat, centre.lng + dLng);
  return area ? areaString(area) : `${centre.lat.toFixed(2)},${centre.lng.toFixed(2)}`;
}

/** Suburb names the app knows. A title for the shared guide must not carry one (it would say where a church is). */
export const KNOWN_PLACES: readonly string[] = [...Object.keys(SUBURBS), "Harare", "Bulawayo", "Chitungwiza", "Epworth"];
