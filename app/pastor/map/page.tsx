"use client";

import { Loading } from "@/components/Loading";
import "maplibre-gl/dist/maplibre-gl.css";
import { PastorFrame } from "@/components/PastorFrame";
import { topicColour, type MapData, type MapVoice } from "@/lib/map";
import type { FilterSpecification, Map as MapLibreMap } from "maplibre-gl";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { topicTitle } from "@/lib/format";

export default function MapPage() {
  return <PastorFrame>{(id) => <ChurchMap churchId={id} />}</PastorFrame>;
}

type Pick = { lat: number; lng: number; seedId?: string };

const OSM_STYLE = {
  version: 8 as const,
  sources: {
    osm: {
      type: "raster" as const,
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    },
  },
  layers: [{ id: "osm", type: "raster" as const, source: "osm" }],
};

function voiceFeatures(voices: MapVoice[]) {
  return {
    type: "FeatureCollection" as const,
    features: voices.map((voice) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [voice.lng, voice.lat] },
      properties: { id: voice.id, topicId: voice.topicId, colour: topicColour(voice.topicId) },
    })),
  };
}

function ChurchMap({ churchId }: { churchId: string }) {
  const [data, setData] = useState<MapData | null>(null);
  const [failed, setFailed] = useState(false);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [pick, setPick] = useState<Pick | null>(null);
  /* The map pictures (~700 KB with the map code) load only when the pastor asks, once per visit. */
  const [load, setLoad] = useState(() => typeof window !== "undefined" && sessionStorage.getItem("seedwork.map") === "1");
  const box = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const { t, date } = useI18n();
  const when = (at: number) => date(at, "dayMonthYear");

  useEffect(() => {
    void fetch(`/api/steward/map?churchId=${encodeURIComponent(churchId)}`, { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<MapData>) : Promise.reject(new Error("map"))))
      .then(setData)
      .catch(() => setFailed(true));
  }, [churchId]);

  const shown = useMemo(() => (data ? data.voices.filter((voice) => !hidden.has(voice.topicId)) : []), [data, hidden]);

  /* Load MapLibre only on this page, after the data arrives. */
  useEffect(() => {
    if (!data || !load || !box.current || map.current || !data.voices.length) return;
    let cancelled = false;
    void import("maplibre-gl").then((module) => {
      if (cancelled || !box.current) return;
      const maplibregl = module.default ?? module;
      const points = data.voices;
      const bounds = new maplibregl.LngLatBounds();
      for (const voice of points) bounds.extend([voice.lng, voice.lat]);
      const instance = new maplibregl.Map({ container: box.current, style: OSM_STYLE, bounds, fitBoundsOptions: { padding: 48, maxZoom: 14 }, attributionControl: { compact: false } });
      instance.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      instance.on("load", () => {
        instance.addSource("voices", { type: "geojson", data: voiceFeatures(points) });
        instance.addSource("seeds", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: data.seeds.map((seed) => ({
              type: "Feature",
              geometry: { type: "Point", coordinates: [seed.lng, seed.lat] },
              properties: { id: seed.id, topicId: seed.topicId, colour: topicColour(seed.topicId) },
            })),
          },
        });
        instance.addLayer({
          id: "voice-dots",
          type: "circle",
          source: "voices",
          paint: { "circle-radius": 7, "circle-color": ["get", "colour"], "circle-opacity": 0.8, "circle-stroke-color": "#FFFFFF", "circle-stroke-width": 1.5 },
        });
        instance.addLayer({
          id: "seed-rings",
          type: "circle",
          source: "seeds",
          paint: { "circle-radius": 14, "circle-color": "#FFFFFF", "circle-opacity": 0.9, "circle-stroke-color": ["get", "colour"], "circle-stroke-width": 4 },
        });
        instance.addLayer({ id: "seed-centres", type: "circle", source: "seeds", paint: { "circle-radius": 4, "circle-color": ["get", "colour"] } });
        instance.on("click", (event) => {
          const hits = instance.queryRenderedFeatures(event.point, { layers: ["seed-rings", "voice-dots"] });
          const hit = hits[0];
          const id = String(hit?.properties?.id ?? "");
          if (hit?.layer.id === "seed-rings") {
            const seed = data.seeds.find((item) => item.id === id);
            setPick(seed ? { lat: seed.lat, lng: seed.lng, seedId: seed.id } : null);
            return;
          }
          /* Rendered coordinates are tile-quantised; use the voice's own rounded area. */
          const voice = data.voices.find((item) => item.id === id);
          setPick(voice ? { lat: voice.lat, lng: voice.lng } : null);
        });
        for (const layer of ["voice-dots", "seed-rings"]) {
          instance.on("mouseenter", layer, () => (instance.getCanvas().style.cursor = "pointer"));
          instance.on("mouseleave", layer, () => (instance.getCanvas().style.cursor = ""));
        }
      });
      map.current = instance;
      /* The UX journeys find a dot's pixel through the instance. */
      (box.current as HTMLDivElement & { map?: MapLibreMap }).map = instance;
    });
    return () => {
      cancelled = true;
    };
  }, [data, load]);

  /* On a phone the details open below the map: bring them into view. */
  useEffect(() => {
    if (pick) detail.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [pick]);

  useEffect(
    () => () => {
      map.current?.remove();
      map.current = null;
    },
    [],
  );

  /* Topic chips filter both layers. */
  useEffect(() => {
    const instance = map.current;
    if (!instance || !instance.isStyleLoaded()) return;
    const filter = ["!", ["in", ["get", "topicId"], ["literal", [...hidden]]]] as unknown as FilterSpecification;
    for (const layer of ["voice-dots", "seed-rings", "seed-centres"]) if (instance.getLayer(layer)) instance.setFilter(layer, filter);
  }, [hidden]);

  if (failed) return <main className="mx-auto max-w-[45rem] px-6 py-16 text-xl">{t("pastor.map.failed")}</main>;
  if (!data) return <Loading />;

  const seed = pick?.seedId ? data.seeds.find((item) => item.id === pick.seedId) : undefined;
  const here = pick
    ? seed
      ? shown.filter((voice) => voice.seedId === seed.id)
      : shown.filter((voice) => voice.lat === pick.lat && voice.lng === pick.lng)
    : [];

  function toggle(topicId: string) {
    setPick(null);
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(topicId)) next.delete(topicId);
      else next.add(topicId);
      return next;
    });
  }

  return (
    <main className="mx-auto max-w-5xl px-5 pb-16 md:px-8">
      <Link href="/pastor" className="tap text-sm font-semibold text-leaf">
        {t("common.back")}
      </Link>
      <h1 className="mt-4 break-words text-5xl font-semibold tracking-tight">{t("pastor.nav.map")}</h1>
      <p className="mt-3 text-xl text-ink/80">{t("pastor.map.line")}</p>
      {data.simulated ? <p className="mt-2 text-sm font-semibold uppercase tracking-widest text-clay">{t("pastor.map.simulated")}</p> : null}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${hidden.size === 0 ? "border-leaf bg-leaf text-white" : "border-line bg-white"}`}
          onClick={() => {
            setPick(null);
            setHidden(new Set());
          }}
        >
          {t("pastor.map.all")}
        </button>
        {data.topics.map((topic) => (
          <button
            key={topic.id}
            type="button"
            aria-pressed={!hidden.has(topic.id)}
            className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${hidden.has(topic.id) ? "border-line bg-white text-ink/50" : "border-ink/20 bg-white"}`}
            onClick={() => toggle(topic.id)}
          >
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: hidden.has(topic.id) ? "#E4DCCE" : topic.colour }} />
            {topicTitle(topic, t)} {topic.count}
          </button>
        ))}
      </div>
      {data.voices.length && !load ? (
        <div className="mt-4 rounded-3xl bg-white p-5 shadow-card">
          <button
            type="button"
            className="min-h-14 rounded-full bg-leaf px-6 font-semibold text-white"
            onClick={() => {
              sessionStorage.setItem("seedwork.map", "1");
              setLoad(true);
            }}
          >
            {t("pastor.map.load")}
          </button>
          <p className="mt-3 text-base text-ink/70">{t("pastor.map.tiles")}</p>
        </div>
      ) : data.voices.length ? (
        <>
          <div ref={box} data-map className="mt-4 h-[60vh] min-h-[22rem] w-full overflow-hidden rounded-3xl bg-sage shadow-card" />
          <p className="mt-2 text-sm text-ink/60">{t("pastor.map.tiles")}</p>
        </>
      ) : (
        <p className="mt-6 rounded-3xl bg-white p-5 text-lg shadow-card">{t("pastor.map.none")}</p>
      )}
      <p className="mt-2 text-sm text-ink/60">{t("pastor.map.legend")}</p>
      {pick ? (
        <section ref={detail} className="mt-4 rounded-3xl bg-white p-5 shadow-card">
          {seed ? (
            <>
              <p className="text-xs font-semibold uppercase tracking-widest text-leaf">{t("pastor.map.growingSeed")}</p>
              <h2 className="mt-1 text-2xl font-semibold">{seed.name}</h2>
              <Link href={`/pastor/seed/${seed.id}`} className="tap mt-2 inline-block text-sm font-semibold text-leaf">
                {t("pastor.voices.openSeed")}
              </Link>
            </>
          ) : (
            <p className="text-xs font-semibold uppercase tracking-widest text-leaf">
              {t("pastor.map.near", { count: here.length })}
            </p>
          )}
          <ul className="mt-3 space-y-3">
            {here.slice(0, 20).map((voice) => (
              <li key={voice.id} data-voice-id={voice.id} className="border-l-4 pl-3" style={{ borderColor: topicColour(voice.topicId) }}>
                <p className="text-lg">{voice.text}</p>
                <p className="text-sm text-ink/60">
                  {(() => {
                    const topic = data.topics.find((item) => item.id === voice.topicId);
                    return topic ? topicTitle(topic, t) : voice.topicId;
                  })()} · {when(voice.createdAt)}
                </p>
              </li>
            ))}
          </ul>
          {here.length > 20 ? <p className="mt-2 text-sm text-ink/60">{t("pastor.map.more", { count: here.length - 20 })}</p> : null}
          <button type="button" className="tap mt-3 text-sm font-semibold text-leaf" onClick={() => setPick(null)}>
            {t("pastor.map.close")}
          </button>
        </section>
      ) : null}
    </main>
  );
}
