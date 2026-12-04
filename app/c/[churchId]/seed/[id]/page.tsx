"use client";

import { ParishTabs } from "@/components/ParishTabs";
import { Seedling, stageLabel } from "@/components/Seedling";
import { handsOn } from "@/lib/domain";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

export default function ParishSeedPage() {
  const params = useParams<{ churchId: string; id: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const { church, ready } = useChurch(churchId);
  const [nickname, setNickname] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [level, setLevel] = useState<"posted" | "help" | null>(null);
  const [done, setDone] = useState("");

  if (!ready || !church) return <main className="min-h-dvh bg-sand" />;
  const seed = church.seeds.find((item) => item.id === params.id);
  if (!seed) {
    return (
      <main className="px-5 py-10">
        <h1 className="text-3xl font-semibold">That seed is not here.</h1>
      </main>
    );
  }

  async function join(kind: "posted" | "help" | "voice") {
    if (kind !== "voice") {
      await fetch("/api/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ churchId, op: "join", seedId: seed!.id, nickname, whatsapp, kind: kind === "help" ? "help" : "posted" }),
      });
    }
    const hands = handsOn(seed!) + (kind === "help" ? 1 : 0);
    setDone(kind === "help" ? `You're one of ${hands} hands.` : kind === "posted" ? "We'll keep you posted." : "Your voice is with this seed.");
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-28 pt-6">
      <Link href={`/c/${churchId}/garden`} className="text-sm font-semibold text-leaf">
        Garden
      </Link>
      <div className="mt-4 flex flex-col items-center text-center">
        <Seedling stage={seed.stage} size={160} />
        <p className="text-sm font-semibold text-leaf">{stageLabel(seed.stage)}</p>
        <h1 className="mt-2 text-3xl font-semibold">{seed.name}</h1>
        <p className="mt-2 text-lg">{seed.summary}</p>
      </div>
      {seed.action ? <p className="mt-6 rounded-3xl bg-sage px-4 py-4 text-lg font-semibold">{seed.action.text}</p> : null}
      {done ? (
        <div className="mt-4 text-center">
          <p className="text-lg">{done}</p>
          <Link href={`/c/${churchId}/garden`} className="mt-4 inline-flex min-h-14 w-full items-center justify-center rounded-full bg-leaf font-semibold text-white">
            See the garden
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid gap-2">
          {!level ? (
            <>
              <button type="button" className="min-h-12 rounded-full bg-sage font-semibold" onClick={() => void join("voice")}>
                Add your voice
              </button>
              <button type="button" className="min-h-12 rounded-full bg-sage font-semibold" onClick={() => setLevel("posted")}>
                Keep me posted
              </button>
              <button type="button" className="min-h-12 rounded-full bg-leaf font-semibold text-white" onClick={() => setLevel("help")}>
                Lend a hand
              </button>
            </>
          ) : (
            <>
              {level === "help" ? (
                <input className="rounded-2xl border border-line bg-white px-3 py-3" placeholder="Nickname" value={nickname} onChange={(event) => setNickname(event.target.value)} />
              ) : null}
              <input className="rounded-2xl border border-line bg-white px-3 py-3" placeholder="WhatsApp, if you want" value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} />
              <button type="button" className="min-h-12 rounded-full bg-leaf font-semibold text-white" onClick={() => void join(level)} disabled={level === "help" && !nickname.trim()}>
                Confirm
              </button>
            </>
          )}
        </div>
      )}
      <ParishTabs churchId={churchId} tab="garden" />
    </main>
  );
}
