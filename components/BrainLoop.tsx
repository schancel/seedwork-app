"use client";

import type { BrainData } from "@/lib/neighbour";
import { useT } from "@/lib/i18n/client";
import { useEffect, useRef, useState } from "react";

type HubId = "water" | "sewage" | "power" | "roads" | "refuse" | "health" | "schools" | "wetlands";

/** Hub labels are t(`brain.hub.${id}`). */
const HUBS: { id: HubId; topics: string[] }[] = [
  { id: "water", topics: ["water"] },
  { id: "sewage", topics: ["sewage"] },
  { id: "power", topics: ["power"] },
  { id: "roads", topics: ["roads"] },
  { id: "refuse", topics: ["refuse"] },
  { id: "health", topics: ["medicine", "ambulance"] },
  { id: "schools", topics: ["school-fees"] },
  { id: "wetlands", topics: ["wetlands"] },
];

const CROSS: [HubId, HubId][] = [
  ["water", "sewage"],
  ["water", "power"],
  ["water", "wetlands"],
  ["roads", "health"],
  ["refuse", "health"],
];

type GNode = {
  id: string;
  hub: HubId;
  kind: "hub" | "voice" | "seed" | "issue";
  label: string;
  r: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  homeX: number;
  homeY: number;
  attention?: boolean;
  voices?: number;
  seedName?: string;
  milestone?: string;
};

type GLink = { a: string; b: string; cross?: boolean };

function hash(text: string): number {
  let n = 0;
  for (let i = 0; i < text.length; i += 1) n = (n * 33 + text.charCodeAt(i)) >>> 0;
  return n;
}

function buildGraph(data: BrainData, width: number, height: number): { nodes: GNode[]; links: GLink[] } {
  const cx = width / 2;
  const cy = height / 2;
  const rx = Math.max(90, width * 0.34);
  const ry = Math.max(80, height * 0.32);
  const nodes: GNode[] = [];
  const links: GLink[] = [];
  const voiceCount = (topic: string) => data.voicesByTopic[topic] ?? 0;
  const maxVoices = Math.max(1, ...HUBS.map((hub) => hub.topics.reduce((sum, topic) => sum + voiceCount(topic), 0)));

  HUBS.forEach((hub, index) => {
    const angle = (index / HUBS.length) * Math.PI * 2 - Math.PI / 2;
    const count = hub.topics.reduce((sum, topic) => sum + voiceCount(topic), 0);
    const seeds = data.seeds.filter((seed) => hub.topics.includes(seed.topicId));
    const focus = seeds.map((seed) => seed.focus).find(Boolean);
    const attention = seeds.some((seed) => seed.focus?.status === "proposed");
    const homeX = cx + Math.cos(angle) * rx;
    const homeY = cy + Math.sin(angle) * ry;
    nodes.push({
      id: hub.id,
      hub: hub.id,
      kind: "hub",
      label: "",
      r: 32 + Math.round((count / maxVoices) * 20),
      x: homeX,
      y: homeY,
      vx: 0,
      vy: 0,
      homeX,
      homeY,
      attention,
      voices: count,
      seedName: seeds[0]?.name,
      milestone: focus?.title,
    });
    if (hub.topics.length > 1) {
      hub.topics.forEach((topic, topicIndex) => {
        const issueId = `${hub.id}-${topic}`;
        const spread = (topicIndex - 0.5) * 0.6;
        nodes.push({
          id: issueId,
          hub: hub.id,
          kind: "issue",
          label: "",
          r: 8,
          x: homeX + Math.cos(angle + spread) * 70,
          y: homeY + Math.sin(angle + spread) * 54,
          vx: 0,
          vy: 0,
          homeX,
          homeY,
        });
        links.push({ a: hub.id, b: issueId });
      });
    }
    seeds.forEach((seed, seedIndex) => {
      const id = `seed-${seed.id}`;
      const spread = (seedIndex - (seeds.length - 1) / 2) * 0.45;
      nodes.push({
        id,
        hub: hub.id,
        kind: "seed",
        label: seed.name,
        r: 7,
        x: homeX + Math.cos(angle + Math.PI + spread) * 78,
        y: homeY + Math.sin(angle + Math.PI + spread) * 58,
        vx: 0,
        vy: 0,
        homeX,
        homeY,
        attention: seed.focus?.status === "proposed",
      });
      links.push({ a: hub.id, b: id });
    });
    /* One dot per voice, up to 20. Placed by a hash of the hub and index: no voice is sent here. */
    const take = Math.min(20, count);
    for (let i = 0; i < take; i += 1) {
      const voice = { id: `${hub.id}-${i}` };
      const spin = hash(voice.id) / 4294967296;
      const dist = 46 + (hash(voice.id + "d") % 48);
      const a = angle + (spin - 0.5) * 1.4;
      nodes.push({
        id: `v-${voice.id}`,
        hub: hub.id,
        kind: "voice",
        label: "",
        r: 3.2,
        x: homeX + Math.cos(a) * dist,
        y: homeY + Math.sin(a) * dist * 0.82,
        vx: 0,
        vy: 0,
        homeX,
        homeY,
      });
      links.push({ a: hub.id, b: `v-${voice.id}` });
    }
  });
  for (const [a, b] of CROSS) links.push({ a, b, cross: true });
  return { nodes, links };
}

function stepPhysics(nodes: GNode[], links: GLink[], settle: number) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const a = nodes[i];
      const b = nodes[j];
      let dx = a.x - b.x;
      let dy = a.y - b.y;
      let dist = Math.hypot(dx, dy) || 0.1;
      const min = a.r + b.r + (a.kind === "hub" || b.kind === "hub" ? 18 : 8);
      if (dist < min) dist = min;
      const force = (140 / (dist * dist)) * settle;
      dx /= dist;
      dy /= dist;
      a.vx += dx * force;
      a.vy += dy * force;
      b.vx -= dx * force;
      b.vy -= dy * force;
    }
  }
  for (const link of links) {
    const a = byId.get(link.a);
    const b = byId.get(link.b);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 0.1;
    const rest = link.cross ? 150 : a.kind === "hub" ? 62 : 48;
    const pull = ((dist - rest) / dist) * (link.cross ? 0.012 : 0.02) * settle;
    a.vx += dx * pull;
    a.vy += dy * pull;
    b.vx -= dx * pull;
    b.vy -= dy * pull;
  }
  for (const node of nodes) {
    const anchor = node.kind === "hub" ? 0.045 : 0.012;
    node.vx += (node.homeX - node.x) * anchor * settle;
    node.vy += (node.homeY - node.y) * anchor * settle;
    node.vx *= 0.82;
    node.vy *= 0.82;
    node.x += node.vx;
    node.y += node.vy;
  }
}

export function BrainLoop({ data, church = "Hills" }: { data: BrainData; church?: string }) {
  const t = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const graph = useRef<{ nodes: GNode[]; links: GLink[] } | null>(null);
  const [card, setCard] = useState<GNode | null>(null);
  const [hubs, setHubs] = useState<GNode[]>([]);
  const frame = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let alive = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function layout() {
      const width = wrap!.clientWidth;
      const height = wrap!.clientHeight;
      const ratio = window.devicePixelRatio || 1;
      canvas!.width = Math.round(width * ratio);
      canvas!.height = Math.round(height * ratio);
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
      graph.current = buildGraph(data, width, height);
      if (reduced) {
        for (let i = 0; i < 80; i += 1) stepPhysics(graph.current.nodes, graph.current.links, 1);
      }
      setHubs(graph.current.nodes.filter((node) => node.kind === "hub"));
    }
    layout();

    function draw() {
      if (!alive || !graph.current) return;
      const width = wrap!.clientWidth;
      const height = wrap!.clientHeight;
      const { nodes, links } = graph.current;
      const settle = reduced ? 0 : Math.max(0.18, 1 - frame.current / 220);
      if (!reduced) {
        stepPhysics(nodes, links, settle);
        const drift = frame.current * 0.01;
        for (const node of nodes) {
          if (node.kind === "hub") continue;
          node.x += Math.sin(drift + node.homeX) * 0.08;
          node.y += Math.cos(drift + node.homeY) * 0.06;
        }
      }
      frame.current += 1;
      ctx!.clearRect(0, 0, width, height);
      const byId = new Map(nodes.map((node) => [node.id, node]));
      for (const link of links) {
        const a = byId.get(link.a);
        const b = byId.get(link.b);
        if (!a || !b) continue;
        ctx!.beginPath();
        ctx!.moveTo(a.x, a.y);
        ctx!.lineTo(b.x, b.y);
        ctx!.strokeStyle = link.cross ? "rgba(20,108,56,0.45)" : "rgba(176,196,176,0.85)";
        ctx!.lineWidth = link.cross ? 1.4 : 1;
        ctx!.stroke();
      }
      for (const node of nodes) {
        if (node.kind === "hub") continue;
        ctx!.beginPath();
        ctx!.arc(node.x, node.y, node.r, 0, Math.PI * 2);
        if (node.kind === "seed") {
          ctx!.fillStyle = node.attention ? "#E7B84A" : "#F7FBF8";
          ctx!.fill();
          ctx!.lineWidth = 2;
          ctx!.strokeStyle = "#146C38";
          ctx!.stroke();
        } else if (node.kind === "issue") {
          ctx!.fillStyle = "#D7E6D4";
          ctx!.fill();
        } else {
          ctx!.fillStyle = "rgba(20,108,56,0.45)";
          ctx!.fill();
        }
      }
      for (const node of nodes) {
        if (node.kind !== "hub") continue;
        const el = wrap!.querySelector<HTMLButtonElement>(`[data-hub="${node.id}"]`);
        if (!el) continue;
        el.style.left = `${node.x}px`;
        el.style.top = `${node.y}px`;
      }
      if (alive) requestAnimationFrame(draw);
    }
    draw();
    const onResize = () => layout();
    window.addEventListener("resize", onResize);
    return () => {
      alive = false;
      window.removeEventListener("resize", onResize);
    };
  }, [data]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10" aria-label={t("brain.aria")}>
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{t("brain.title", { church })}</h1>
      <div ref={wrapRef} className="relative mt-4 h-[70vh] min-h-[520px] w-full overflow-hidden md:h-[78vh]">
        <canvas ref={canvasRef} className="h-full w-full" />
        {hubs.map((hub) => {
          const label = t(`brain.hub.${hub.hub}`);
          /* Longer chiShona / isiNdebele words get a smaller size so they fit the bubble whole. */
          return (
          <button
            key={hub.id}
            type="button"
            data-hub={hub.id}
            className={`absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full px-0.5 text-center font-semibold leading-tight text-white shadow-card ${label.length > 9 ? "text-[0.625rem]" : "text-xs"}`}
            style={{
              width: hub.r * 2,
              height: hub.r * 2,
              background: hub.attention ? "#C4893A" : "#146C38",
            }}
            onMouseEnter={() => setCard(hub)}
            onMouseLeave={() => setCard((current) => (current?.id === hub.id ? null : current))}
            onClick={() => setCard(hub)}
          >
            {label}
          </button>
          );
        })}
        {card ? (
          <div className="pointer-events-none absolute bottom-4 left-4 max-w-xs rounded-2xl bg-white px-4 py-3 shadow-card">
            <p className="text-sm font-semibold">{t(`brain.hub.${card.hub}`)}</p>
            <p className="mt-1 text-sm text-ink/70">{t("brain.voices", { count: card.voices ?? 0 })}</p>
            <p className="mt-1 text-sm">{card.seedName || t("brain.noSeed")}</p>
            {card.milestone ? <p className="mt-1 text-sm text-ink/70">{card.milestone}</p> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
