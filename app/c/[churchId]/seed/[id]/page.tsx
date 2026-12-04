"use client";

import { ParishTabs } from "@/components/ParishTabs";
import { SeedStory } from "@/components/SeedStory";
import { Seedling } from "@/components/Seedling";
import { currentMilestone, effortLabel, jumpTask, progressLine, taskProgress, tasksByEase } from "@/lib/milestones";
import { WorkStrip } from "@/components/WorkStrip";
import { useNeighbourView } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { apiErrorText, useT } from "@/lib/i18n/client";
import type { T } from "@/lib/i18n";
import { Scripture } from "@/components/Scripture";

/** The server's message (full, too many tries) in the reader's language, or a general one. */
function refused(t: T, data: unknown): string {
  return apiErrorText(t, data, "common.didntGoThrough");
}

export default function ParishSeedPage() {
  const params = useParams<{ churchId: string; id: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const { church, ready } = useNeighbourView(churchId);
  const t = useT();
  const [nickname, setNickname] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [level, setLevel] = useState<"posted" | "help" | null>(null);
  const [done, setDone] = useState("");
  const [joining, setJoining] = useState<string | null>(null);
  const [joined, setJoined] = useState("");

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

  async function join(kind: "posted" | "help" | "voice") {
    if (kind !== "voice") {
      const response = await fetch("/api/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ churchId, op: "join", seedId: seed!.id, nickname, whatsapp, kind: kind === "help" ? "help" : "posted" }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string; code?: string };
        setDone(refused(t, data));
        return;
      }
    }
    const hands = seed!.hands + (kind === "help" ? 1 : 0);
    setDone(kind === "help" ? t("seed.oneOfHands", { count: hands }) : kind === "posted" ? t("seed.keepPosted.done") : t("seed.voiceWith"));
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-28 pt-6">
      <Link href={`/c/${churchId}/garden`} className="tap text-sm font-semibold text-leaf">
        {t("tabs.garden")}
      </Link>
      <div className="mt-4 text-center">
        <h1 className="text-3xl font-semibold">{seed.name}</h1>
        <p className="mt-2 text-lg font-semibold">{progressLine(seed, t)}</p>
        <p className="mt-1 text-sm font-semibold tracking-[0.14em] text-leaf">{t("garden.doingIt")}</p>
        <div className="mt-2">
          <WorkStrip {...seed.work} />
        </div>
      </div>
      {(() => {
        const now = currentMilestone(seed);
        const tasks = tasksByEase(now?.tasks ?? []);
        const easy = jumpTask(seed);
        if (!now || !tasks.length) return null;
        return (
          <div className="mt-4 grid gap-2">
            {tasks.map((task) => (
              <div key={task.id} className="rounded-3xl bg-white p-4 shadow-card">
                <p className="font-semibold">{task.title}</p>
                <p className="text-sm text-ink/70">{effortLabel(task.effort, t)} · {taskProgress(task, t)}</p>
                {task.signupCount ? <p className="text-sm">{t("seed.joinedCount", { count: task.signupCount })}</p> : null}
                {task.finished ? null : joining === task.id ? (
                  <div className="mt-2 grid gap-2">
                    <input className="rounded-2xl border border-line px-3 py-3" placeholder={t("seed.nickname")} aria-label={t("seed.nickname")} value={nickname} onChange={(event) => setNickname(event.target.value)} />
                    <button type="button" className="min-h-12 rounded-full bg-leaf font-semibold text-white" disabled={!nickname.trim()} onClick={() => void jump(task.id)}>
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
            {joined ? <p className="text-center text-lg">{joined}</p> : null}
          </div>
        );
      })()}
      {done ? (
        <div className="mt-4 text-center">
          <p className="text-lg">{done}</p>
          <Link href={`/c/${churchId}/garden`} className="mt-4 inline-flex min-h-14 w-full items-center justify-center rounded-full bg-leaf font-semibold text-white">
            {t("receipt.seeGarden")}
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid gap-2">
          {!level ? (
            <>
              <button type="button" className="min-h-12 rounded-full bg-sage font-semibold" onClick={() => void join("voice")}>
                {t("seed.addVoice")}
              </button>
              <button type="button" className="min-h-12 rounded-full bg-sage font-semibold" onClick={() => setLevel("posted")}>
                {t("seed.keepPosted")}
              </button>
              <button type="button" className={`min-h-12 rounded-full font-semibold ${jumpTask(seed) ? "bg-sage" : "bg-leaf text-white"}`} onClick={() => setLevel("help")}>
                {t("seed.lendHand")}
              </button>
            </>
          ) : (
            <>
              {level === "help" ? (
                <input className="rounded-2xl border border-line bg-white px-3 py-3" placeholder={t("seed.nickname")} aria-label={t("seed.nickname")} value={nickname} onChange={(event) => setNickname(event.target.value)} />
              ) : null}
              <input className="rounded-2xl border border-line bg-white px-3 py-3" placeholder={t("seed.whatsapp")} aria-label={t("seed.whatsapp")} value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} />
              <button type="button" className="min-h-12 rounded-full bg-leaf font-semibold text-white" onClick={() => void join(level)} disabled={level === "help" && !nickname.trim()}>
                {t("common.confirm")}
              </button>
            </>
          )}
        </div>
      )}
      <div className="mt-4 flex justify-center">
        <Seedling stage={seed.stage} marks={seed.milestones.filter((item) => item.status === "done").length} size={96} />
      </div>
      <SeedStory seed={seed} voices={seed.voices} next={currentMilestone(seed)?.title} />
      <Scripture id="burdens" />
      <ParishTabs churchId={churchId} tab="garden" />
    </main>
  );
}
