"use client";

import { BrainLoop } from "@/components/BrainLoop";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function PublicBrainPage() {
  const params = useParams<{ churchId: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const { church, ready } = useChurch(churchId);
  if (!ready || !church) return <main className="min-h-dvh bg-sand" />;
  return (
    <main className="min-h-dvh bg-sand pb-10">
      <div className="mx-auto max-w-6xl px-5 pt-6 md:px-8">
        <Link href={`/c/${churchId}`} className="tap text-sm font-semibold text-leaf">
          {church.name}
        </Link>
      </div>
      <BrainLoop church={church} churchId={churchId} />
    </main>
  );
}
