"use client";

import { Flow, Loading } from "@/components/ui";
import { churchOf, useSeedwork } from "@/lib/store";
import Link from "next/link";
import { useMemo, useState } from "react";

export default function VoicesPage() {
  const app = useSeedwork();
  const bucket = churchOf(app.churches, app.profile?.churchId);
  const [more, setMore] = useState(false);
  const ranked = useMemo(() => {
    if (!bucket) return [];
    return [...bucket.nodes]
      .map((node) => ({ node, count: bucket.posts.filter((post) => post.nodeId === node.id).length }))
      .sort((a, b) => b.count - a.count);
  }, [bucket]);

  if (!app.ready) return <Loading />;
  if (!bucket) {
    return (
      <Flow step={0} back="/pastor/map">
        <h1 className="font-serif text-4xl">Nothing here yet.</h1>
      </Flow>
    );
  }

  const shown = more ? ranked : ranked.slice(0, 3);
  const top = ranked[0];
  const sentence = top ? `${top.count} of ${bucket.posts.length} voices gathered on the loudest problem.` : "No voices yet.";

  return (
    <Flow step={0} back="/pastor/map">
      <h1 className="font-serif text-4xl leading-tight">What people are saying</h1>
      <p className="mt-4 text-lg">{sentence}</p>
      <div className="mt-8 grid gap-3">
        {shown.map((item, index) => (
          <Link
            key={item.node.id}
            href={`/pastor/problem/${item.node.id}`}
            className={`flex min-h-16 items-center justify-between rounded-2xl px-4 py-3 ${index === 0 && !more ? "bg-moss text-paper" : "border border-line bg-paper"}`}
          >
            <span className="font-semibold">{item.node.title}</span>
            <span className="text-lg">{item.count}</span>
          </Link>
        ))}
      </div>
      {ranked.length > 3 ? (
        <button type="button" className="mt-4 text-sm font-semibold text-moss" onClick={() => setMore((value) => !value)}>
          {more ? "Show less" : "More"}
        </button>
      ) : null}
    </Flow>
  );
}
