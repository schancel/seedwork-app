"use client";

import { Loading } from "@/components/Loading";
import { BrainLoop } from "@/components/BrainLoop";
import { PastorFrame } from "@/components/PastorFrame";
import { brainFromChurch } from "@/lib/neighbour";
import { useChurch } from "@/lib/use-church";
import { useMemo } from "react";

export default function PastorBrainPage() {
  return <PastorFrame>{(id) => <Brain churchId={id} />}</PastorFrame>;
}

function Brain({ churchId }: { churchId: string }) {
  const { church, ready } = useChurch(churchId);
  const data = useMemo(() => (church ? brainFromChurch(church) : null), [church]);
  if (!ready || !church || !data) return <Loading />;
  return (
    <main>
      <BrainLoop data={data} />
    </main>
  );
}
