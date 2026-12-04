"use client";

import { Logo } from "@/components/Logo";
import { ParishTabs } from "@/components/ParishTabs";
import { Seedling } from "@/components/Seedling";
import type { RoughArea } from "@/lib/area";
import { roughAreaOnce, shrinkImage, submitVoice, type ShrunkPhoto } from "@/lib/client";
import { jumpTask } from "@/lib/milestones";
import { neighbourGrowing, neighbourWins } from "@/lib/neighbour";
import { useNeighbourView } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * What this phone keeps after a neighbour speaks: never their words, only the seed it
 * joined, how many others raised it, a fixed status line, and when. Forgotten after 30 days.
 */
type Memory = { seedId: string | null; seedName: string | null; others: number; note: string; at: number };

const MEMORY_DAYS = 30;

function readMemory(key: string): Memory | null {
  const saved = localStorage.getItem(key);
  if (!saved) return null;
  try {
    const parsed = JSON.parse(saved) as Partial<Memory> & { text?: unknown };
    const at = typeof parsed.at === "number" ? parsed.at : 0;
    /* Older entries had no date and kept the spoken text: drop them. */
    if (!at || Date.now() - at > MEMORY_DAYS * 86400000) {
      localStorage.removeItem(key);
      return null;
    }
    const memory: Memory = {
      seedId: typeof parsed.seedId === "string" ? parsed.seedId : null,
      seedName: typeof parsed.seedName === "string" ? parsed.seedName : null,
      others: typeof parsed.others === "number" ? parsed.others : 0,
      note: typeof parsed.note === "string" ? parsed.note : "",
      at,
    };
    if ("text" in parsed) localStorage.setItem(key, JSON.stringify(memory));
    return memory;
  } catch {
    localStorage.removeItem(key);
    return null;
  }
}

export default function MyVoicePage() {
  const params = useParams<{ churchId: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const { church, ready, reload } = useNeighbourView(churchId);
  const [mode, setMode] = useState<"write" | "photo" | null>(null);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<ShrunkPhoto | undefined>();
  const [photoUrl, setPhotoUrl] = useState<string | undefined>();
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [shareArea, setShareArea] = useState(true);
  const [area, setArea] = useState<RoughArea | null>(null);
  const [areaNote, setAreaNote] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [where, setWhere] = useState("");
  const [when, setWhen] = useState("");
  const [result, setResult] = useState<{ seedName: string | null; seedId: string | null; others: number; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [composing, setComposing] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [memory, setMemory] = useState<Memory | null>(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    if (!photoUrl) return;
    return () => URL.revokeObjectURL(photoUrl);
  }, [photoUrl]);

  useEffect(() => {
    const key = `seedwork.spoken.${churchId}`;
    const saved = readMemory(key);
    if (saved) {
      setMemory(saved);
      return;
    }
    if (new URLSearchParams(window.location.search).get("returning") === "1") {
      const demo: Memory = {
        seedId: "hcc-2026-35-sewage",
        seedName: "Budiriro sewer burst",
        others: 85,
        note: "Pastor took it to Harare Water. It's growing.",
        at: Date.now(),
      };
      localStorage.setItem(key, JSON.stringify(demo));
      setMemory(demo);
    }
  }, [churchId]);

  if (!ready) return <main className="min-h-dvh bg-sand" />;
  if (!church) {
    return (
      <main className="mx-auto max-w-md px-5 py-16">
        <h1 className="text-3xl font-semibold">That church link is not open.</h1>
        <Link href="/" className="tap mt-6 inline-block font-semibold text-leaf">
          Try another code
        </Link>
      </main>
    );
  }

  const growing = neighbourGrowing(church);
  const wins = neighbourWins(church).slice(0, 4);

  function clearPhoto() {
    setPhoto(undefined);
    setPhotoUrl(undefined);
  }

  async function pickPhoto(file: File) {
    clearPhoto();
    setPhotoError(null);
    setSendError(null);
    setPreparing(true);
    const shrunk = await shrinkImage(file);
    setPreparing(false);
    if (!shrunk) {
      setPhotoError("This photo couldn't be prepared. Try another.");
      return;
    }
    setPhoto(shrunk);
    setPhotoUrl(URL.createObjectURL(shrunk.blob));
    // Rough area is on by default; the neighbour can untick it before sending.
    if (shareArea && !area) void toggleArea(true);
  }

  async function toggleArea(on: boolean) {
    setShareArea(on);
    if (!on) {
      setArea(null);
      setAreaNote(null);
      return;
    }
    setAreaNote("Finding your rough area…");
    setLocating(true);
    const found = await roughAreaOnce();
    setLocating(false);
    if (!found) {
      setShareArea(false);
      setAreaNote("Couldn't find your area. You can still send without it.");
      return;
    }
    setArea(found);
    setAreaNote("Rough area added, to about 1 km.");
  }

  async function send() {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setSendError(null);
    const spoken = text.trim() || "A photo from the neighbourhood.";
    const sent = await submitVoice({
      churchId,
      text: spoken,
      photo: photo?.bytes,
      photoType: photo?.type ?? "",
      where,
      when,
      area: mode === "photo" && shareArea && area ? area : undefined,
    });
    if (!sent.ok) {
      setSendError(
        sent.status === 415
          ? "This photo couldn't be prepared. Try another."
          : sent.status === 413
            ? "That's too long to send. Try a shorter message or another photo."
            : "That didn't send. Check your connection and try again.",
      );
      setSending(false);
      sendingRef.current = false;
      return;
    }
    const data = { seedName: sent.data.seedName ?? null, seedId: sent.data.seedId ?? null, others: sent.data.others };
    const next = { seedName: data.seedName, seedId: data.seedId, others: data.others, text: spoken };
    const remembered: Memory = {
      seedId: data.seedId,
      seedName: data.seedName,
      others: data.others,
      note: data.seedName ? "It's growing." : "Pastor sees it in Listening.",
      at: Date.now(),
    };
    localStorage.setItem(`seedwork.spoken.${churchId}`, JSON.stringify(remembered));
    setMemory(remembered);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setResult(next);
      setDropping(false);
    } else {
      setDropping(true);
      window.setTimeout(() => {
        setDropping(false);
        setResult(next);
      }, 1100);
    }
    setSending(false);
    await reload();
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-28 pt-6">
      <div className="flex items-center gap-3">
        <Logo size={40} />
        <div>
          <h1 className="text-lg font-semibold leading-tight">{church.name}</h1>
          <p className="text-[11px] text-ink/40">Converting moral authority into people power</p>
        </div>
      </div>
      {!composing && !dropping && !result ? (
        <>
          <p className="mt-4 text-xl font-semibold leading-snug">Together we turn our concerns into change.</p>
          <p className="mt-1 text-base text-ink/70">Raise what's wrong, see it grow, and help fix it.</p>
          <p className="mt-2 text-sm text-ink/60">Your voice is anonymous, and the Steward listens.</p>
          <p className="mt-2 text-base">Neighbours have spoken {church.voiceTotal === 1 ? "once" : `${church.voiceTotal} times`}.</p>
        </>
      ) : null}
      {!result && !composing && !dropping ? (
        <button type="button" className="mt-4 min-h-16 w-full rounded-full bg-leaf text-lg font-semibold text-white" onClick={() => setComposing(true)}>
          What needs fixing?
        </button>
      ) : null}
      {memory && !composing && !result ? (
        <Link href={memory.seedId ? `/c/${churchId}/seed/${memory.seedId}` : `/c/${churchId}/garden`} className="mt-4 block rounded-3xl bg-white p-4 shadow-card">
          <span className="text-xs font-semibold uppercase tracking-widest text-leaf">Since you spoke</span>
          <span className="mt-1 block text-lg">The seed you raised just grew.</span>
          <span className="mt-1 block text-lg">Your voice joined {memory.others} others. {memory.note}</span>
        </Link>
      ) : null}
      {dropping ? (
        <div className="mt-8 flex flex-col items-center">
          <span className="drop-voice h-4 w-4 rounded-full bg-leaf" />
          <p className="mt-4 text-lg">Your voice is joining the garden.</p>
          <button type="button" className="tap mt-4 text-sm font-semibold text-leaf" onClick={() => setDropping(false)}>
            Skip
          </button>
        </div>
      ) : null}
      {!result && !composing && !dropping ? (
        <section className="mt-4">
          <div className="grid grid-cols-3 gap-2">
            {growing.map((seed) => (
              <Link key={seed.id} href={`/c/${churchId}/seed/${seed.id}`} className="flex flex-col items-center rounded-3xl bg-white p-2 text-center shadow-card">
                <Seedling stage={seed.stage} size={72} />
                <span className="mt-1 line-clamp-2 text-xs font-semibold">{seed.name}</span>
                {jumpTask(seed) ? <span className="mt-1 text-[11px] font-semibold text-leaf">Jump in</span> : null}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto">
            {wins.map((seed) => (
              <Link key={seed.id} href={`/c/${churchId}/seed/${seed.id}`} className="flex w-20 shrink-0 flex-col items-center">
                <Seedling stage="harvest" size={64} />
                <span className="mt-1 line-clamp-2 text-center text-[11px]">{seed.name}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      {!result && composing && !dropping ? (
        <section className="mt-4 rounded-3xl bg-white p-5 shadow-card">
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
                  event.target.value = "";
                  if (!file) return;
                  setMode("photo");
                  void pickPhoto(file);
                }}
              />
            </label>
          </div>
          {preparing ? <p className="mt-4 text-sm text-ink/60" aria-live="polite">Preparing your photo…</p> : null}
          {photoError ? (
            <p className="mt-4 rounded-2xl bg-sand px-3 py-2 text-sm" role="alert">
              {photoError}
            </p>
          ) : null}
          {photo && photoUrl ? (
            <div className="relative mt-4 h-24 w-24">
              <img src={photoUrl} alt="" className="h-24 w-24 rounded-2xl object-cover" />
              <button type="button" aria-label="Remove photo" className="tap absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-lg shadow-card" onClick={clearPhoto}>
                ×
              </button>
            </div>
          ) : null}
          {mode === "write" || text ? (
            <textarea className="mt-4 w-full rounded-2xl border border-line px-3 py-3 text-lg" value={text} onChange={(event) => setText(event.target.value)} />
          ) : null}
          {mode === "photo" ? (
            <div className="mt-4 grid gap-2">
              <p className="text-sm">Details help your pastor act.</p>
              <label className="text-sm font-semibold">
                Where? <span className="font-normal text-ink/50">(optional)</span>
                <input className="mt-1 w-full rounded-2xl border border-line px-3 py-3 font-normal" placeholder="Where?" value={where} onChange={(event) => setWhere(event.target.value)} />
              </label>
              <label className="text-sm font-semibold">
                When? <span className="font-normal text-ink/50">(optional)</span>
                <input className="mt-1 w-full rounded-2xl border border-line px-3 py-3 font-normal" placeholder="When?" value={when} onChange={(event) => setWhen(event.target.value)} />
              </label>
              <label className="flex min-h-12 items-start gap-3 text-sm">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-leaf" checked={shareArea} onChange={(event) => void toggleArea(event.target.checked)} />
                <span>
                  Add my rough area <span className="text-ink/50">(only your pastor sees it)</span>
                  {areaNote ? (
                    <span className="mt-1 block text-ink/60" aria-live="polite">
                      {areaNote}
                    </span>
                  ) : null}
                </span>
              </label>
            </div>
          ) : null}
          {sendError ? (
            <p className="mt-4 rounded-2xl bg-sand px-3 py-2 text-sm" role="alert">
              {sendError}
            </p>
          ) : null}
          <button type="button" disabled={sending || preparing || locating || (!text.trim() && !photo)} className="mt-4 min-h-14 w-full rounded-full bg-leaf font-semibold text-white disabled:opacity-40" onClick={() => void send()}>
            Send
          </button>
        </section>
      ) : null}
      {result && !dropping ? (
        <section className="mt-4 rounded-3xl bg-white p-5 shadow-card">
          <h1 className="text-3xl font-semibold">
            {result.seedName ? `Your voice was added to ${result.seedName}` : "Your voice was heard."}
          </h1>
          <p className="mt-3 text-lg">
            {result.seedName ? `You and ${result.others} others raised this.` : `${result.others} neighbours raised this too.`}
          </p>
          <blockquote className="mt-4 line-clamp-3 break-words border-l-2 border-sage pl-3 text-lg">{result.text}</blockquote>
          {result.seedId ? (
            <Link href={`/c/${churchId}/seed/${result.seedId}`} className="mt-6 inline-flex min-h-14 w-full items-center justify-center rounded-full bg-leaf font-semibold text-white">
              Open seed
            </Link>
          ) : (
            <Link href={`/c/${churchId}/garden`} className="mt-6 inline-flex min-h-14 w-full items-center justify-center rounded-full bg-leaf font-semibold text-white">
              See the garden
            </Link>
          )}
        </section>
      ) : null}
      <Link href={`/c/${churchId}/garden`} className="mt-4 flex min-h-14 w-full items-center justify-center rounded-full bg-white text-lg font-semibold shadow-card">
        Seeds growing ({growing.length})
      </Link>
      <ParishTabs churchId={churchId} tab="voice" />
    </main>
  );
}
