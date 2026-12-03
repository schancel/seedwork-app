"use client";

import { Card, Loading, PastorBar, Shell } from "@/components/ui";
import { churchOf, useSeedwork } from "@/lib/store";
import type { Tactic } from "@/lib/types";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function CampaignsPage() {
  const app = useSeedwork();
  const bucket = churchOf(app.churches, app.profile?.churchId);
  const [tactics, setTactics] = useState<Tactic[]>([]);
  useEffect(() => {
    void fetch("/api/tactics")
      .then((response) => response.json())
      .then((data: { tactics?: Tactic[] }) => setTactics(data.tactics ?? []))
      .catch(() => setTactics([]));
  }, []);
  if (!app.ready) return <Loading />;
  if (!bucket || !app.profile) return <Loading label="No church on this phone" />;

  return (
    <Shell>
      <h1 className="font-serif text-3xl">Responses in motion</h1>
      <div className="mt-4 space-y-3">
        {bucket.campaigns.length === 0 ? <Card>When you choose a way to respond, it will show here.</Card> : null}
        {bucket.campaigns.map((campaign) => {
          const node = bucket.nodes.find((item) => item.id === campaign.nodeId);
          const tactic = tactics.find((item) => item.id === campaign.tacticId);
          const done = campaign.milestones.filter((item) => item.done).length;
          return (
            <Card key={campaign.id}>
              <p className="text-sm text-moss">{node?.title}</p>
              <h2 className="font-serif text-2xl">{tactic?.name ?? "A response"}</h2>
              <p className="mt-1 text-sm text-ink/70">
                {done} of {campaign.milestones.length} markers · {campaign.status === "recorded" ? "Recorded" : "Still open"}
              </p>
              <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold">
                <Link className="text-moss underline" href={`/c/${app.profile?.churchId}/act/${campaign.id}`}>
                  Public page
                </Link>
                <Link className="text-moss underline" href={`/pastor/problem/${campaign.nodeId}/campaign`}>
                  Think it through
                </Link>
                <Link className="text-moss underline" href={`/pastor/record/${campaign.id}`}>
                  Record the change
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
      <PastorBar current="campaigns" />
    </Shell>
  );
}
