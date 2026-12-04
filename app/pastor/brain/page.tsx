"use client";

import { BrainLoop } from "@/components/BrainLoop";
import { PastorFrame } from "@/components/PastorFrame";
import { useChurch } from "@/lib/use-church";

export default function PastorBrainPage() {
  return <PastorFrame>{(id) => <Brain churchId={id} />}</PastorFrame>;
}

function Brain({ churchId }: { churchId: string }) {
  const { church, ready } = useChurch(churchId);
  if (!ready || !church) return <main className="min-h-[50vh]" />;
  return (
    <main>
      <BrainLoop church={church} churchId={churchId} />
    </main>
  );
}
