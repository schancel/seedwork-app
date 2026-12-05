import { growingSeeds, spoken, type Church } from "./domain";
import { seedVoiceCount, voicesByTopic } from "./seed-facts";

/** Steward map data: voices with a rough area, and a marker per growing seed at its voices' centroid. */

export const TOPIC_COLOURS: Record<string, string> = {
  water: "#1F6FB2",
  sewage: "#8C4A32",
  ambulance: "#C23B3B",
  medicine: "#7A4FB5",
  wetlands: "#2E8B57",
  power: "#C49A00",
  refuse: "#5F6B66",
  roads: "#D2691E",
  "school-fees": "#B03A7A",
};

export function topicColour(topicId: string): string {
  return TOPIC_COLOURS[topicId] ?? "#17241C";
}

export type MapVoice = { id: string; text: string; topicId: string; seedId?: string; lat: number; lng: number; createdAt: number };
export type MapSeed = { id: string; name: string; topicId: string; lat: number; lng: number; voices: number };
export type MapData = { simulated: boolean; topics: { id: string; title: string; colour: string; count: number }[]; voices: MapVoice[]; seeds: MapSeed[] };

export function parseArea(area: string | undefined): { lat: number; lng: number } | null {
  if (!area) return null;
  const [lat, lng] = area.split(",").map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

export function mapData(church: Church, now = Date.now()): MapData {
  const voices: MapVoice[] = [];
  for (const voice of church.voices) {
    const point = parseArea(voice.area);
    if (!point) continue;
    voices.push({ id: voice.id, text: spoken(voice.text), topicId: voice.topicId, seedId: voice.seedId, ...point, createdAt: voice.createdAt });
  }
  /* Counts are people (lib/seed-facts), over the voices that have a pin. */
  const placed = church.voices.filter((voice) => parseArea(voice.area));
  const byTopic = voicesByTopic(placed);
  const seeds: MapSeed[] = [];
  for (const seed of growingSeeds(church, now)) {
    const mine = voices.filter((voice) => voice.seedId === seed.id);
    if (mine.length === 0) continue;
    const lat = mine.reduce((sum, voice) => sum + voice.lat, 0) / mine.length;
    const lng = mine.reduce((sum, voice) => sum + voice.lng, 0) / mine.length;
    seeds.push({ id: seed.id, name: seed.name, topicId: seed.topicId, lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100, voices: seedVoiceCount(placed, seed.id) });
  }
  const topics = church.topics
    .map((topic) => ({ id: topic.id, title: topic.title, colour: topicColour(topic.id), count: byTopic[topic.id] ?? 0 }))
    .filter((topic) => topic.count > 0);
  return { simulated: church.simulated === true, topics, voices, seeds };
}
