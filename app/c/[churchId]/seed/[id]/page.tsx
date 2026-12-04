"use client";
import { milestoneLabel } from "@/lib/seed-facts";

import { NeighbourStory } from "@/components/NeighbourStory";
import { ParishTabs } from "@/components/ParishTabs";
import { Seedling } from "@/components/Seedling";
import { harvestAt } from "@/lib/domain";
import { currentMilestone, effortLabel, jumpTask, progressLine, taskProgress, tasksByEase } from "@/lib/milestones";
import { isFollowing, lentHands, remember, rememberHand } from "@/lib/neighbour-memory";
import { WorkStrip } from "@/components/WorkStrip";
import { useNeighbourView } from "@/lib/use-church";
import { useArrivalFocus } from "@/lib/focus";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { apiErrorText, useI18n } from "@/lib/i18n/client";
import type { T } from "@/lib/i18n";
import { Scripture } from "@/components/Scripture";

/** The server's message (full, too many tries) in the reader's language, or a general one. */
function refused(t: T, data: unknown): string {
  return apiErrorText(t, data, "common.didntGoThrough");
}

export default function ParishSeedPage() {
  const params = useParams<{ churchId: string; id: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const { church, ready, reload } = useNeighbourView(churchId);
  const { t, date } = useI18n();
  const ids = useId();
  const [nickname, setNickname] = useState("");
  const [lending, setLending] = useState(false);
  const [lendError, setLendError] = useState("");
  /* What this phone did here, read back on every load: the helper id the server stored, and the follow kept on this phone. */
  const [lent, setLent] = useState<string | null>(null);
  const [lentHandsNow, setLentHandsNow] = useState<number | null>(null);
  const [following, setFollowing] = useState(false);
  const [joining, setJoining] = useState<string | null>(null);
  const [joined, setJoined] = useState("");
  /* Set only by the neighbour's own taps, so a page load never moves focus. */
  const [arrival, setArrival] = useState<string | null>(null);
  const helpHeading = useArrivalFocus(arrival);
  const joinedNote = useArrivalFocus<HTMLParagraphElement>(joined);

  useEffect(() => {
    setLent(lentHands(churchId)[params.id] ?? null);
    setFollowing(isFollowing(churchId, params.id));
  }, [churchId, params.id]);

  if (!ready || !church) return <main className="min-h-dvh bg-sand" />;
  const seed = church.seeds.find((item) => item.id === params.id);
  if (!seed) {
    return (
      <main className="px-5 py-10">
        <h1 className="text-3xl font-semibold">{t("seed.missing")}</h1>
        <p className="mt-3 text-lg">{t("seed.renamed")}</p>
        <Link href={`/c/${churchId}/garden`} className="mt-8 inline-flex min-h-14 items-center rounded-full bg-leaf px-6 font-semibold text-white">
          {t("seed.toGarden")}
        </Link>
        <ParishTabs churchId={churchId} tab="garden" />
      </main>
    );
  }
  const fixed = seed.stage === "harvest";
  const open = !fixed && !seed.closed;

  async function jump(taskId: string) {
    const response = await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "task", seedId: seed!.id, taskId, nickname }),
    });
    const data = (await response.json().catch(() => ({}))) as { done?: number; error?: string; code?: string };
    if (!response.ok) setJoined(refused(t, data));
    else setJoined(typeof data.done === "number" ? t("seed.signedUpIn", { count: data.done }) : t("seed.youreIn"));
    setJoining(null);
  }

  async function lend() {
    setLendError("");
    const response = await fetch("/api/seed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ churchId, op: "join", seedId: seed!.id, nickname, kind: "help" }),
    }).catch(() => null);
    const data = (await response?.json().catch(() => ({}))) as { helperId?: string; hands?: number; error?: string; code?: string } | undefined;
    if (!response?.ok || typeof data?.helperId !== "string") {
      setLendError(refused(t, data ?? {}));
      return;
    }
    /* The confirmation counts what the server stored, and the page reads it back after a reload. */
    rememberHand(churchId, seed!.id, data.helperId);
    setLent(data.helperId);
    setLentHandsNow(typeof data.hands === "number" ? data.hands : null);
    setLending(false);
    setArrival("lent");
    await reload();
  }

  function follow() {
    remember(churchId, { seedId: seed!.id, seedName: seed!.name, at: Date.now(), followed: true });
    setFollowing(isFollowing(churchId, seed!.id));
    setArrival("following");
  }

  /* Lent here: the stored record has this phone's helper id (or the server just said so). */
  const mine = Boolean(lent && (seed.helperIds.includes(lent) || lentHandsNow !== null));
  const handsNow = seed.helperIds.includes(lent ?? "") ? seed.hands : (lentHandsNow ?? seed.hands);

  const nicknameField = (
    <div className="grid gap-1">
      <label className="grid gap-1 text-base font-semibold">
        {t("seed.nicknameLabel")}
        <input required aria-required="true" className="rounded-2xl border border-line bg-white px-3 py-3 font-normal" aria-describedby={`${ids}-lend`} value={nickname} onChange={(event) => setNickname(event.target.value)} />
      </label>
      <p id={`${ids}-lend`} className="text-sm text-ink/70">
        {t("seed.lendLine")}
      </p>
      {/* Why Confirm is not yet available, in words and tied to the button (round 3, L3). */}
      {nickname.trim() ? null : (
        <p id={`${ids}-needed`} className="text-sm font-semibold text-ink/80">
          {t("seed.nicknameNeeded")}
        </p>
      )}
    </div>
  );

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-36 pt-6">
      <Link href={`/c/${churchId}/garden`} className="tap text-sm font-semibold text-leaf">
        {t("tabs.garden")}
      </Link>
      <div className="mt-4 text-center">
        {fixed ? (
          <p className="mb-2 inline-block rounded-full bg-leaf px-4 py-1 text-sm font-semibold text-white">
            {t("seed.fixedOn", { date: date(harvestAt(seed), "monthYear") })}
          </p>
        ) : null}
        <h1 className="break-words text-3xl font-semibold">{seed.name}</h1>
        {seed.visitorPlant ? <p className="mt-1 text-sm font-semibold text-amber-900">{t("seed.visitorPlant")}</p> : null}
        {open ? <p className="mt-2 text-lg font-semibold">{progressLine(seed, t)}</p> : null}
        {seed.closed ? <p className="mt-2 text-lg font-semibold">{t("seed.stopped")}</p> : null}
        <div className="mt-2">
          <WorkStrip {...seed.work} />
        </div>
      </div>
      {(() => {
        if (!open) return null;
        const now = currentMilestone(seed);
        const tasks = tasksByEase(now?.tasks ?? []);
        const easy = jumpTask(seed);
        if (!now || !tasks.length) return null;
        return (
          <div className="mt-4 grid gap-2">
            {tasks.map((task) => (
              <div key={task.id} className="rounded-3xl bg-white p-4 shadow-card">
                <p className="font-semibold">{milestoneLabel(task.title, t.locale)}</p>
                <p className="text-sm text-ink/70">
                  {effortLabel(task.effort, t)} · {taskProgress(task, t)}
                </p>
                {task.signupCount ? <p className="text-sm">{t("seed.joinedCount", { count: task.signupCount })}</p> : null}
                {task.finished ? null : joining === task.id ? (
                  <div className="mt-2 grid gap-2">
                    {nicknameField}
                    <button type="button" className="min-h-12 rounded-full bg-leaf font-semibold text-white disabled:opacity-40" disabled={!nickname.trim()} aria-describedby={nickname.trim() ? undefined : `${ids}-needed`} onClick={() => void jump(task.id)}>
                      {t("common.confirm")}
                    </button>
                  </div>
                ) : (
                  <button type="button" className={`mt-2 min-h-12 w-full rounded-full font-semibold ${task.id === easy?.id ? "bg-leaf text-white" : "bg-sage"}`} onClick={() => setJoining(task.id)}>
                    {t("seed.imIn")}
                  </button>
                )}
              </div>
            ))}
            {joined ? (
              <p ref={joinedNote} tabIndex={-1} className="scroll-mt-4 text-center text-lg" role="status">
                {joined}
              </p>
            ) : null}
          </div>
        );
      })()}
      {open ? (
        <section className="mt-6" aria-labelledby={`${ids}-help`}>
          <h2 ref={helpHeading} tabIndex={-1} id={`${ids}-help`} className="scroll-mt-4 text-xs font-semibold uppercase tracking-widest text-leaf">
            {t("seed.howToHelp")}
          </h2>
          {lending ? (
            <div className="mt-2 grid gap-2">
              {nicknameField}
              {lendError ? (
                <p className="rounded-2xl bg-sand px-3 py-2 text-sm" role="alert">
                  {lendError}
                </p>
              ) : null}
              <button type="button" className="min-h-12 rounded-full bg-leaf font-semibold text-white disabled:opacity-40" onClick={() => void lend()} disabled={!nickname.trim()} aria-describedby={nickname.trim() ? undefined : `${ids}-needed`}>
                {t("common.confirm")}
              </button>
              <button type="button" className="tap min-h-12 font-semibold text-leaf" onClick={() => setLending(false)}>
                {t("voice.back")}
              </button>
            </div>
          ) : (
            <div className="mt-2 grid gap-2">
              {mine ? (
                <div className="text-center">
                  <p className="text-lg" role="status">
                    {t("seed.oneOfHands", { count: handsNow })}
                  </p>
                  <Link href={`/c/${churchId}/garden`} className="mt-3 inline-flex min-h-14 w-full items-center justify-center rounded-full bg-leaf font-semibold text-white">
                    {t("receipt.seeGarden")}
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  className={`min-h-12 rounded-full font-semibold ${jumpTask(seed) ? "bg-sage" : "bg-leaf text-white"}`}
                  onClick={() => {
                    setLending(true);
                    setArrival("lend-form");
                  }}
                >
                  {t("seed.lendHand")}
                </button>
              )}
              {following ? (
                <p className="text-center text-base" role="status">
                  {t("seed.followDone")}
                </p>
              ) : (
                <>
                  <button type="button" className="min-h-12 rounded-full bg-sage font-semibold" aria-describedby={`${ids}-follow`} onClick={follow}>
                    {t("seed.follow")}
                  </button>
                  <p id={`${ids}-follow`} className="text-sm text-ink/70">
                    {t("seed.followLine")}
                  </p>
                </>
              )}
            </div>
          )}
        </section>
      ) : null}
      <div className="mt-4 flex justify-center">
        <Seedling stage={seed.stage} marks={seed.milestones.filter((item) => item.status === "done").length} size={96} />
      </div>
      <NeighbourStory seed={seed} />
      <Scripture id="burdens" />
      <ParishTabs churchId={churchId} tab="garden" />
    </main>
  );
}
