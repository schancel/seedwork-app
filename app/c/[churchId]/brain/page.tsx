"use client";

import { BrainLoop } from "@/components/BrainLoop";
import { brainFromView } from "@/lib/neighbour";
import { useNeighbourView } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo } from "react";

export default function PublicBrainPage() {
  const params = useParams<{ churchId: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const { church, ready } = useNeighbourView(churchId);
  const data = useMemo(() => (church ? brainFromView(church) : null), [church]);
  if (!ready || !church || !data) return <main className="min-h-dvh bg-sand" />;
  return (
    <main className="min-h-dvh bg-sand pb-10">
      <div className="mx-auto max-w-6xl px-5 pt-6 md:px-8">
        <Link href={`/c/${churchId}`} className="tap text-sm font-semibold text-leaf">
          {church.name}
        </Link>
      </div>
      <BrainLoop data={data} />
    </main>
  );
}
