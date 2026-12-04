"use client";

import { Button, Flow, Loading } from "@/components/ui";
import { yourNextStep, type Offer } from "@/lib/next-step";
import { chooseTactic, churchOf, setFocusStep, useSeedwork } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useState } from "react";

function stepFor(id: string): number {
  if (id === "share-link" || id === "name-it") return 0;
  if (id === "speak-gap") return 2;
  if (id === "record") return 5;
  return 4;
}

export default function PastorHome() {
  const router = useRouter();
  const app = useSeedwork();
  const profile = app.profile;
  const bucket = churchOf(app.churches, profile?.churchId);
  const [open, setOpen] = useState(false);

  if (!app.ready) return <Loading />;
  if (!profile || !bucket) {
    return (
      <Flow step={0} back="/">
        <h1 className="font-serif text-4xl">Start with your church.</h1>
        <div className="mt-auto">
          <Button className="w-full" onClick={() => router.push("/start")}>
            Start my church
          </Button>
        </div>
      </Flow>
    );
  }

  const suggestion = yourNextStep(bucket, profile.churchId);
  const nodeId = bucket.campaigns.find((item) => item.status === "active")?.nodeId ?? bucket.nodes[0]?.id;

  function pick(offer: Offer) {
    if (!profile) return;
    setFocusStep(profile.churchId, offer.id);
    if (offer.tacticId && nodeId) chooseTactic(profile.churchId, nodeId, offer.tacticId);
    router.push(offer.href);
  }

  return (
    <Flow step={stepFor(suggestion.now.id)} back="/pastor/map">
      <h1 className="font-serif text-4xl leading-tight">{suggestion.now.title}</h1>
      <p className="mt-4 text-lg">{suggestion.now.why}</p>
      <div className="mt-auto space-y-3 pt-10">
        {open ? (
          <div className="grid gap-2">
            {suggestion.alternatives.map((offer) => (
              <button key={offer.id} type="button" onClick={() => pick(offer)} className="min-h-14 rounded-2xl border border-line bg-paper px-4 py-3 text-left font-semibold">
                {offer.title}
              </button>
            ))}
          </div>
        ) : (
          <button type="button" className="text-sm font-semibold text-moss" onClick={() => setOpen(true)}>
            Other options
          </button>
        )}
        <Button className="w-full" onClick={() => pick(suggestion.now)}>
          I&apos;ll do this
        </Button>
      </div>
    </Flow>
  );
}
