"use client";

import { ParishTabs } from "@/components/ParishTabs";
import { Contribution } from "@/components/Progress";
import { growingSeeds } from "@/lib/domain";
import { useChurch } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";

export default function MyVoicePage() {
  const params = useParams<{ churchId: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const { church, ready, reload } = useChurch(churchId);
  const [mode, setMode] = useState<"write" | "photo" | null>(null);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<string | undefined>();
  const [where, setWhere] = useState("");
  const [when, setWhen] = useState("");
  const [result, setResult] = useState<{ seedName: string | null; seedId: string | null; others: number } | null>(null);
  const [stay, setStay] = useState<"no" | "posted" | "help" | null>(null);
  const [nickname, setNickname] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [done, setDone] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);

  if (!ready) return <main className="min-h-dvh bg-sand" />;
  if (!church) {
    return (
      <main className="mx-auto max-w-md px-5 py-16">
        <h1 className="text-3xl font-semibold">That church link is not open.</h1>
        <Link href="/" className="mt-6 inline-block font-semibold text-leaf">
          Try another code
        </Link>
      </main>
    );
  }

  const growing = growingSeeds(church);

  async function send() {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    const spoken = text.trim() || "A photo from the neighbourhood.";
    const response = await fetch("/api/voice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, text: spoken, photo, where, when }),
    });
    const data = (await response.json()) as { seedName: string | null; seedId: string | null; others: number };
    setResult({ seedName: data.seedName, seedId: data.seedId, others: data.others ?? 0 });
    setSending(false);
    await reload();
  }

  async function involve(kind: "posted" | "help") {
    if (result?.seedId) {
      await fetch("/api/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ churchId, op: "join", seedId: result.seedId, kind, nickname, whatsapp }),
      });
    }
    const hands = (church?.seeds.find((item) => item.id === result?.seedId)?.helpers.filter((helper) => helper.kind === "help").length ?? 0) + 1;
    setDone(kind === "help" ? `You're one of ${hands} hands.` : "We'll send news to that number.");
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-28 pt-6">
      <p className="text-sm font-semibold text-leaf">{church.name}</p>
      <Contribution church={church} />
      {!result ? (
        <section className="rise mt-4 rounded-3xl bg-white p-5 shadow-card">
          <h1 className="text-3xl font-semibold tracking-tight">What needs fixing?</h1>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button type="button" className={`min-h-12 rounded-full font-semibold ${mode === "write" ? "bg-leaf text-white" : "bg-sage"}`} onClick={() => setMode("write")}>
              Write
            </button>
            <label className={`flex min-h-12 cursor-pointer items-center justify-center rounded-full font-semibold ${mode === "photo" ? "bg-leaf text-white" : "bg-sage"}`}>
              Photo
              <input
                className="sr-only"
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  setMode("photo");
                  const reader = new FileReader();
                  reader.onload = () => setPhoto(typeof reader.result === "string" ? reader.result : undefined);
                  reader.readAsDataURL(file);
                }}
              />
            </label>
          </div>
          {mode === "write" || text ? (
            <textarea className="mt-4 w-full rounded-2xl border border-line px-3 py-3 text-lg" value={text} onChange={(event) => setText(event.target.value)} />
          ) : null}
          {mode === "photo" ? (
            <div className="mt-4 grid gap-2">
              <p className="text-sm">Details help your pastor act.</p>
              <input className="rounded-2xl border border-line px-3 py-3" placeholder="Where?" value={where} onChange={(event) => setWhere(event.target.value)} />
              <input className="rounded-2xl border border-line px-3 py-3" placeholder="When?" value={when} onChange={(event) => setWhen(event.target.value)} />
            </div>
          ) : null}
          <button type="button" disabled={sending || (!text.trim() && !photo)} className="mt-4 min-h-14 w-full rounded-full bg-leaf font-semibold text-white disabled:opacity-40" onClick={() => void send()}>
            Send
          </button>
        </section>
      ) : (
        <section className="rise mt-4 rounded-3xl bg-white p-5 shadow-card">
          <h1 className="text-3xl font-semibold">
            {result.seedName ? `Your voice was added to ${result.seedName}` : "Your voice was heard."}
          </h1>
          <p className="mt-3 text-lg">
            {result.seedName ? `You and ${result.others} others raised this.` : `${result.others} neighbours raised this too.`}
          </p>
          {result.seedId ? (
            <Link href={`/c/${churchId}/seed/${result.seedId}`} className="mt-4 inline-flex min-h-12 items-center font-semibold text-leaf">
              Open seed
            </Link>
          ) : null}
          <p className="mt-6 text-lg font-semibold">Stay involved?</p>
          {done ? (
            <p className="mt-3 text-lg">{done}</p>
          ) : (
            <div className="mt-3 grid gap-2">
              <button type="button" className="min-h-12 rounded-full bg-sage font-semibold" onClick={() => setDone("Thank you.")}>
                No thanks
              </button>
              <button type="button" className="min-h-12 rounded-full bg-sage font-semibold" onClick={() => setStay("posted")}>
                Keep me posted
              </button>
              <button type="button" className="min-h-12 rounded-full bg-leaf font-semibold text-white" onClick={() => setStay("help")}>
                I want to help
              </button>
              {stay ? (
                <div className="grid gap-2 pt-2">
                  {stay === "help" ? (
                    <input className="rounded-2xl border border-line px-3 py-3" placeholder="Nickname" value={nickname} onChange={(event) => setNickname(event.target.value)} />
                  ) : null}
                  <input className="rounded-2xl border border-line px-3 py-3" placeholder="WhatsApp number" value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} />
                  <button
                    type="button"
                    className="min-h-12 rounded-full bg-leaf font-semibold text-white"
                    onClick={() => {
                      if (stay === "posted" || stay === "help") void involve(stay);
                    }}
                  >
                    Save
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </section>
      )}
      <Link href={`/c/${churchId}/garden`} className="mt-4 block rounded-3xl bg-sage px-4 py-4 font-semibold">
        Seeds growing ({growing.length})
      </Link>
      <ParishTabs churchId={churchId} tab="voice" />
    </main>
  );
}
