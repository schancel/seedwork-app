"use client";

import { issueColor } from "@/lib/format";
import type { Post, ProblemNode } from "@/lib/types";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";

const ForceGraph = dynamic(() => import("react-force-graph-2d"), { ssr: false });

const SHORT: Record<string, string> = {
  "clinic-medicines": "Clinic",
  water: "Water",
  "school-fees": "School",
  roads: "Road",
};

type GNode = {
  id: string;
  name: string;
  val: number;
  color: string;
  kind: "problem" | "voice";
  problemId?: string;
  text?: string;
  x?: number;
  y?: number;
};

export function NodeMap({
  nodes,
  posts,
  onOpen,
  bare = false,
}: {
  nodes: ProblemNode[];
  posts: Post[];
  onOpen: (id: string) => void;
  bare?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const graphRef = useRef<{ zoomToFit?: (ms?: number, px?: number) => void } | undefined>(undefined);
  const [size, setSize] = useState({ width: 640, height: 560 });
  const [picked, setPicked] = useState<GNode | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setSize({ width: el.clientWidth, height: Math.max(520, Math.min(680, window.innerHeight * 0.62)) });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const data = useMemo(() => {
    const gnodes: GNode[] = [];
    const links: { source: string; target: string }[] = [];
    nodes.forEach((node, index) => {
      const count = posts.filter((post) => post.nodeId === node.id).length;
      const angle = (index / Math.max(nodes.length, 1)) * Math.PI * 2 - Math.PI / 2;
      gnodes.push({
        id: node.id,
        name: SHORT[node.id] ?? node.title,
        val: 6 + count,
        color: issueColor(node.issueId).ink,
        kind: "problem",
        problemId: node.id,
        x: Math.cos(angle) * 170,
        y: Math.sin(angle) * 130,
      });
    });
    posts.forEach((post, index) => {
      if (!post.nodeId) return;
      const parent = gnodes.find((node) => node.id === post.nodeId);
      const angle = index * 0.7;
      const id = `voice-${post.id}`;
      gnodes.push({
        id,
        name: post.isPrivate ? "Only you" : post.nickname,
        val: 1,
        color: post.isPrivate ? "#C4A35A" : "#7DAB6E",
        kind: "voice",
        problemId: post.nodeId,
        text: post.text,
        x: (parent?.x ?? 0) + Math.cos(angle) * (46 + (index % 5) * 8),
        y: (parent?.y ?? 0) + Math.sin(angle) * (46 + (index % 5) * 8),
      });
      links.push({ source: id, target: post.nodeId });
    });
    return { nodes: gnodes, links };
  }, [nodes, posts]);

  useEffect(() => {
    const timer = window.setTimeout(() => graphRef.current?.zoomToFit?.(200, 72), 700);
    return () => window.clearTimeout(timer);
  }, [size.width, size.height, nodes.length]);

  return (
    <div className={bare ? "h-full" : undefined}>
      <div ref={wrap} className={bare ? "h-full min-h-48 overflow-hidden" : "overflow-hidden rounded-3xl border border-line bg-paper"}>
        <ForceGraph
          ref={graphRef as never}
          graphData={data}
          width={size.width}
          height={size.height}
          backgroundColor="#FFFBF4"
          cooldownTicks={120}
          d3VelocityDecay={0.32}
          onEngineStop={() => graphRef.current?.zoomToFit?.(400, 72)}
          linkColor={() => "rgba(30,107,69,0.28)"}
          linkWidth={1}
          onNodeClick={(node) => {
            const item = node as GNode;
            setPicked(item);
            if (!bare && item.kind === "problem" && item.problemId) onOpen(item.problemId);
          }}
          nodePointerAreaPaint={(node, color, ctx) => {
            const item = node as GNode;
            const radius = item.kind === "problem" ? 16 : 8;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(item.x ?? 0, item.y ?? 0, radius, 0, Math.PI * 2);
            ctx.fill();
          }}
          nodeCanvasObject={(node, ctx, scale) => {
            const item = node as GNode;
            const x = item.x ?? 0;
            const y = item.y ?? 0;
            const radius = item.kind === "problem" ? 12 + Math.sqrt(item.val) : 4.5;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fillStyle = item.color;
            ctx.fill();
            if (item.kind === "problem") {
              const fontSize = Math.max(11, 13 / scale);
              ctx.font = `600 ${fontSize}px Palatino, Georgia, serif`;
              ctx.textAlign = "center";
              ctx.textBaseline = "top";
              ctx.lineWidth = 3;
              ctx.strokeStyle = "#FFFBF4";
              ctx.strokeText(item.name, x, y + radius + 4);
              ctx.fillStyle = "#1A2E24";
              ctx.fillText(item.name, x, y + radius + 4);
            }
          }}
          nodeLabel={() => ""}
        />
      </div>
      {bare ? null : picked?.kind === "voice" ? (
        <div className="mt-3 rounded-2xl border border-line bg-paper p-4">
          <div className="text-sm font-semibold text-moss">{picked.name}</div>
          <p className="mt-1 leading-relaxed">{picked.text}</p>
        </div>
      ) : null}
      {bare ? null : (
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {nodes.map((node) => {
          const count = posts.filter((post) => post.nodeId === node.id).length;
          return (
            <li key={node.id}>
              <button
                type="button"
                onClick={() => onOpen(node.id)}
                className="flex min-h-12 w-full items-center justify-between rounded-2xl border border-line bg-paper px-4 py-3 text-left"
              >
                <span className="font-semibold">{node.title}</span>
                <span className="text-sm text-ink/70">{count}</span>
              </button>
            </li>
          );
        })}
      </ul>
      )}
    </div>
  );
}
