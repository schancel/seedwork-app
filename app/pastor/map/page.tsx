"use client";

import { NodeMap } from "@/components/NodeMap";
import { Flow, Loading } from "@/components/ui";
import { churchOf, useSeedwork } from "@/lib/store";
import Link from "next/link";

export default function MapPage() {
  const app = useSeedwork();
  const bucket = churchOf(app.churches, app.profile?.churchId);
  if (!app.ready) return <Loading />;
  if (!app.profile || !bucket) {
    return (
      <Flow step={1} back="/">
        <h1 className="font-serif text-4xl">No church on this phone.</h1>
      </Flow>
    );
  }

  return (
    <Flow step={1} back="/">
      <h1 className="shrink-0 font-serif text-4xl leading-tight">{bucket.churchName}</h1>
      <div className="mt-4 min-h-0 flex-1">
        <NodeMap bare nodes={bucket.nodes} posts={bucket.posts} onOpen={() => undefined} />
      </div>
      <Link href="/pastor/voices" className="mt-4 inline-flex min-h-14 w-full shrink-0 items-center justify-center rounded-2xl bg-moss px-4 text-center text-base font-semibold text-paper">
        See what your people are saying
      </Link>
    </Flow>
  );
}
