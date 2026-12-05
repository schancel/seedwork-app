"use client";

import { Loading } from "@/components/Loading";
import { AskMentor } from "@/components/AskMentor";
import { PastorFrame } from "@/components/PastorFrame";
import { Path } from "@/components/Progress";
import { SeedStory } from "@/components/SeedStory";
import { Seedling, stageLabel } from "@/components/Seedling";
import { groupedQuotes, handsOn, isClosed, isResting, similarSeeds, spoken, stewardName } from "@/lib/domain";
import { toolboxFor } from "@/lib/facts";
import { currentMilestone, doneCount, effortLabel, proposedMilestone, progressLine, taskProgress, tasksByEase, workSplit } from "@/lib/milestones";
import { WorkStrip } from "@/components/WorkStrip";
import { topicById } from "@/lib/topics";
import { touchChurch, useChurch, waLink } from "@/lib/use-church";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { goalClause, topicTitle } from "@/lib/format";
import { milestoneLabel, raisedBy } from "@/lib/seed-facts";
import { DAY_ZONE } from "@/lib/calendar";
import { looksLikeActivity } from "@/lib/harvest-goal";
import type { Church } from "@/lib/domain";
import { useI18n } from "@/lib/i18n/client";
import { causeText } from "@/lib/cause-core";
import { ApiStatus, useApi, type Api } from "@/lib/client";

export default function SeedPage() {
  return <PastorFrame>{(id) => <SeedView churchId={id} />}</PastorFrame>;
}

function SeedView({ churchId }: { churchId: string }) {
  const params = useParams<{ id: string }>();
  const { church, ready, setChurch } = useChurch(churchId);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [stepTitle, setStepTitle] = useState("");
  const [tacticId, setTacticId] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [awake, setAwake] = useState(false);
  const [edit, setEdit] = useState<{ id: string; title: string } | null>(null);
  const [taskId, setTaskId] = useState("");
  const [goalEdit, setGoalEdit] = useState<string | null>(null);
  const [goalKept, setGoalKept] = useState("");
  const [goalChecking, setGoalChecking] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const { t, date } = useI18n();
  /* One request and one refusal line per control (lib/client useApi): the server's reason is shown beside it. */
  const renameApi = useApi();
  const approveApi = useApi();
  const goalApi = useApi();
  const seedApi = useApi();
  const stepApi = useApi();
  const draftApi = useApi();

  if (!ready || !church) return <Loading />;
  const seed = church.seeds.find((item) => item.id === params.id);
  if (!seed) {
    return (
      <main className="px-8 py-16">
        <h1 className="text-4xl font-semibold">{t("seed.missing")}</h1>
        <p className="mt-3 text-xl">{t("seed.renamed")}</p>
        <Link href="/pastor/seeds" className="mt-8 inline-flex min-h-14 items-center rounded-full bg-leaf px-6 font-semibold text-white">
          {t("seed.toGarden")}
        </Link>
      </main>
    );
  }
  const topic = topicById(seed.topicId);
  const box = toolboxFor(topic.issueId, t.locale);
  const proposed = proposedMilestone(seed);
  const current = currentMilestone(seed);
  const tasks = tasksByEase((current ?? proposed)?.tasks ?? []);
  const similar = similarSeeds(church, seed);
  const proposalTitle = edit && edit.id === proposed?.id ? edit.title : (proposed?.title ?? "");
  const hands = handsOn(seed);
  const recordRows = church.lessons.filter((lesson) => lesson.tacticId === (tacticId || tasks[0]?.tacticId || ""));
  const record = recordRows.length
    ? t("pastor.seed.record", { worked: recordRows.filter((lesson) => lesson.outcome === "worked").length, total: recordRows.length })
    : "";
  const goalLine = seed.goal?.line || seed.winLine;
  const cause = seed.causeId ? church.causes?.find((item) => item.id === seed.causeId) : undefined;
  /* C13: the reports joined to this work, grouped by topic, newest first. */
  const joinedVoices = church.voices.filter((voice) => voice.seedId === seed.id).sort((a, b) => b.createdAt - a.createdAt);
  const joined = [...new Set(joinedVoices.map((voice) => voice.topicId))].map((topicId) => ({ topicId, voices: joinedVoices.filter((voice) => voice.topicId === topicId) }));

  /** Run a seed op; the steward gets the saved church back, so nothing is downloaded twice. A refusal shows beside the control that sent it. */
  async function op(api: Api, name: string, extra: Record<string, unknown> = {}): Promise<boolean> {
    const reply = await api.send<{ church?: Church }>("/api/seed", { churchId, op: name, seedId: seed!.id, ...extra });
    if (reply.ok && reply.data?.church) setChurch(reply.data.church);
    touchChurch();
    return Boolean(reply.ok && reply.data?.church);
  }

  async function replant() {
    await op(seedApi, "replant");
  }

  async function wake() {
    if (await op(seedApi, "wake")) setAwake(true);
  }

  async function approve() {
    await op(approveApi, "approve", { text: proposalTitle });
  }

  async function saveGoal(line: string) {
    if (looksLikeActivity(line) && goalKept !== line) {
      setGoalChecking(true);
      return;
    }
    if (await op(goalApi, "goal", { winLine: line })) {
      setGoalEdit(null);
      setGoalChecking(false);
    }
  }

  async function choose(offer: { tacticId: string; text: string; id?: string }) {
    setStepTitle(offer.text);
    setTacticId(offer.tacticId);
    setTaskId(offer.id || "");
    setEditing(true);
    setDrafting(true);
    setText("");
    const reply = await draftApi.send<{ draft?: string }>("/api/draft", { churchId, seedId: seed!.id, tacticId: offer.tacticId, step: offer.text });
    setText(reply.data?.draft || offer.text);
    setDrafting(false);
  }

  async function save(step: string, draft: string, nextTactic: string) {
    if (await op(stepApi, "action", { text: step, draft, tacticId: nextTactic, taskId })) setEditing(false);
  }

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* The share link still carries the draft. */
    }
  }

  return (
    <main className="mx-auto max-w-[45rem] px-6 pb-20">
      <Link href="/pastor/seeds" className="tap text-sm font-semibold text-leaf">
        {t("pastor.seed.back")}
      </Link>
      <div className="mt-4">
        <Path seed={seed} />
      </div>
      <div className="mt-4 flex flex-col items-center text-center">
        <h1 className="break-words text-4xl font-semibold tracking-tight md:text-5xl">{seed.name}</h1>
        {seed.visitorPlant ? <p className="mt-1 rounded-full bg-amber-100 px-3 py-0.5 text-sm font-semibold text-amber-900">{t("seed.visitorPlant")}</p> : null}
        <p className="mt-1 text-base text-ink/70">{progressLine(seed, t)}</p>
        {cause && cause.name !== seed.name ? <p className="mt-1 break-words text-base font-semibold text-ink/80">{t("pastor.seed.likelyCause", { name: causeText(cause, t.locale ?? "en", (vars) => t("pastor.causes.nameFor", vars)).name })}</p> : null}
        {current && !isResting(seed) ? (
          renaming === null ? (
            <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setRenaming(current.title)}>
              {t("pastor.seed.rename")}
            </button>
          ) : (
            <div className="mt-2 w-full rounded-3xl bg-white p-4 shadow-card">
              <input className="w-full rounded-2xl border border-line px-4 py-3 text-lg" aria-label={t("pastor.seed.rename")} value={renaming} onChange={(event) => setRenaming(event.target.value)} />
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                <button
                  type="button"
                  disabled={!renaming.trim()}
                  className="min-h-12 rounded-full bg-leaf px-5 font-semibold text-white disabled:opacity-40"
                  onClick={() => void op(renameApi, "rename", { text: renaming }).then((ok) => ok && setRenaming(null))}
                >
                  {t("pastor.goal.save")}
                </button>
                <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setRenaming(null)}>
                  {t("pastor.goal.cancel")}
                </button>
              </div>
              <ApiStatus api={renameApi} />
            </div>
          )
        ) : null}
        {proposed && !current && !isResting(seed) ? (
          <div className="mt-4 w-full rounded-3xl bg-white p-4 text-center shadow-card">
            <p className="text-lg">{proposed.origin === "steward_edited" ? t("pastor.seed.waitingApproval") : t("pastor.seed.brainSuggests")}</p>
            <input className="mt-3 w-full rounded-2xl border border-line px-4 py-3 text-lg" value={proposalTitle} onChange={(event) => setEdit({ id: proposed.id, title: event.target.value })} />
            <button type="button" disabled={!proposalTitle.trim()} className="mt-3 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white disabled:opacity-40" onClick={() => void approve()}>
              {t("pastor.seed.approve")}
            </button>
            <ApiStatus api={approveApi} />
          </div>
        ) : null}
        <Seedling stage={seed.stage} marks={doneCount(seed)} size={84} />
        <p className="mt-2 text-sm font-semibold uppercase tracking-widest text-leaf">{isClosed(seed) ? t(seed.closed === "failed" ? "pastor.closed.failed" : seed.closed === "partial" ? "pastor.closed.partial" : "pastor.closed.abandoned") : stageLabel(seed.stage, t)}</p>
        <p className="mt-3 text-lg">{t("story.harvestWhen", { goal: goalClause(goalLine) })}</p>
        {goalEdit === null ? (
          !isClosed(seed) && seed.stage !== "harvest" ? (
            <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setGoalEdit(goalLine)}>
              {t("pastor.goal.change")}
            </button>
          ) : null
        ) : (
          <div className="mt-3 w-full rounded-3xl bg-white p-4 text-left shadow-card">
            <label className="block text-sm font-semibold">
              {t("pastor.plant.harvestWhen")}
              <input
                className="mt-2 w-full rounded-2xl border border-line px-4 py-3 text-lg font-normal"
                value={goalEdit}
                onChange={(event) => {
                  setGoalEdit(event.target.value);
                  setGoalChecking(false);
                }}
              />
            </label>
            <p className="mt-2 text-sm text-ink/70">{t("pastor.goal.kept")}</p>
            {goalChecking ? (
              <div className="mt-3" role="status">
                <p className="text-lg">{t("pastor.goal.check")}</p>
                <button
                  type="button"
                  className="tap text-sm font-semibold text-leaf"
                  onClick={() => {
                    setGoalKept(goalEdit);
                    void op(goalApi, "goal", { winLine: goalEdit }).then((ok) => {
                      if (ok) {
                        setGoalEdit(null);
                        setGoalChecking(false);
                      }
                    });
                  }}
                >
                  {t("pastor.goal.keep")}
                </button>
              </div>
            ) : null}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <button type="button" disabled={!goalEdit.trim() || goalEdit.trim() === goalLine} className="min-h-12 rounded-full bg-leaf px-5 font-semibold text-white disabled:opacity-40" onClick={() => void saveGoal(goalEdit.trim())}>
                {t("pastor.goal.save")}
              </button>
              <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setGoalEdit(null)}>
                {t("pastor.goal.cancel")}
              </button>
            </div>
            <ApiStatus api={goalApi} />
          </div>
        )}
        {seed.goalChanges?.length ? (
          <ul className="mt-2 space-y-1 text-sm text-ink/70">
            {seed.goalChanges.map((change) => (
              <li key={change.at}>{t("pastor.goal.changed", { date: date(change.at, "dayMonthYear"), from: change.from })}</li>
            ))}
          </ul>
        ) : null}
        <div className="mt-2">
          <WorkStrip {...workSplit(seed)} />
        </div>
        {awake ? <p className="mt-3 text-lg font-semibold text-leaf">{t("pastor.seed.awake")}</p> : null}
      </div>
      {isResting(seed) ? (
        <div className="mt-6 rounded-3xl bg-white px-5 py-4 text-center shadow-card">
          <p className="text-lg">{t("pastor.seed.restingUntil", { date: date(seed.fallowUntil || 0, "dayMonth", DAY_ZONE) })}</p>
          <button type="button" className="mt-3 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => void wake()}>
            {t("pastor.seed.wakeNow")}
          </button>
        </div>
      ) : null}
      <div className="mt-6 flex flex-col items-center gap-1">
        {isClosed(seed) ? null : seed.stage === "harvest" ? (
          <button type="button" className="min-h-14 rounded-full bg-leaf px-6 font-semibold text-white" onClick={() => void replant()}>
            {t("pastor.seed.replant")}
          </button>
        ) : isResting(seed) ? null : current ? (
          <Link href={`/pastor/seed/${seed.id}/happened`} className="inline-flex min-h-14 items-center rounded-full bg-leaf px-6 font-semibold text-white">
            {t("pastor.seed.whatHappened")}
          </Link>
        ) : null}
        {!isClosed(seed) && seed.stage !== "harvest" && !isResting(seed) ? (
          <Link href={`/pastor/seed/${seed.id}/rest`} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-leaf">
            {t("pastor.seed.rest")}
          </Link>
        ) : null}
        {!isClosed(seed) && seed.stage === "plant" ? (
          <Link href={`/pastor/seed/${seed.id}/harvest`} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-leaf">
            {t("pastor.seed.harvest")}
          </Link>
        ) : null}
        <ApiStatus api={seedApi} />
      </div>
      <SeedStory seed={seed} voices={church.voices} next={(current ?? proposed) ? milestoneLabel((current ?? proposed)!.title, t.locale) : t("pastor.seed.chooseNextMilestone")} />
      {joined.length ? (
        <section className="mt-6 rounded-3xl bg-white p-5 shadow-card">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("pastor.seed.joined")}</h2>
          <ul className="mt-2 space-y-3">
            {joined.map((group) => (
              <li key={group.topicId}>
                <p className="font-semibold">
                  {topicTitle(topicById(group.topicId), t)} <span className="font-normal text-ink/60">{raisedBy(group.voices)}</span>
                </p>
                <ul className="mt-1 space-y-1 text-base">
                  {groupedQuotes(group.voices, 2).map(({ voice, extra }) => (
                    <li key={voice.id} className="break-words border-l-2 border-sage pl-3">
                      {spoken(voice.text)}
                      {extra > 0 ? <span className="block text-sm text-ink/60">{t("story.sameExtra", { count: extra })}</span> : null}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="mt-6 rounded-3xl bg-white p-5 shadow-card">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{t("pastor.seed.fromBrain")}</h2>
        <p className="mt-2">{box.law[0]}</p>
        {similar.total > 0 ? <p className="mt-2 text-ink/80">{t("pastor.seed.similar", { total: similar.total, harvested: similar.harvested })}</p> : null}
      </section>
      <AskMentor seedId={seed.id} />
      <button type="button" className="tap mt-4 text-sm font-semibold text-leaf" onClick={() => setOpen((value) => !value)}>
        {open ? t("pastor.seed.hideToolbox") : t("pastor.seed.toolbox")}
      </button>
      {open ? (
        <div className="mt-3 space-y-4 rounded-3xl bg-white p-5 text-base leading-snug shadow-card">
          <div>
            <h2 className="font-semibold">{t("pastor.seed.law")}</h2>
            {box.law.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <div>
            <h2 className="font-semibold">{t("pastor.seed.who")}</h2>
            {box.who.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          {box.numbers.length ? (
            <div>
              <h2 className="font-semibold">{t("pastor.seed.numbers")}</h2>
              {box.numbers.map((item) => (
                <p key={item.text}>
                  {item.text} <span className="text-ink/60">({item.source})</span>
                </p>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      <section className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-leaf">{current ? t("pastor.seed.tasks") : t("pastor.seed.proposedTasks")}</h2>
        <div className="mt-3 grid gap-2">
          {tasks.map((task) => (
            <button key={task.id} type="button" className="rounded-3xl bg-sage px-5 py-4 text-left" onClick={() => void choose({ tacticId: task.tacticId || "written-request", text: task.title, id: task.id })}>
              <span className="block text-xl font-semibold">{milestoneLabel(task.title, t.locale)}</span>
              <span className="mt-1 block text-sm text-ink/70">{effortLabel(task.effort, t)} · {taskProgress(task, t)}</span>
              {task.signups.length ? <span className="mt-1 block text-sm">{t("pastor.seed.areIn", { names: task.signups.map((person) => stewardName(person.nickname)).join(", "), count: task.signups.length })}</span> : null}
              <span className="mt-1 block text-sm text-ink/60">{t("pastor.seed.toward", { goal: goalLine })}</span>
            </button>
          ))}
        </div>
        {record ? <p className="mt-2 text-sm">{record}</p> : null}
        {editing ? (
          <div className="mt-4">
            <p className="text-sm font-semibold text-ink/70">{stepTitle}</p>
            <textarea className="mt-2 w-full rounded-2xl border border-line bg-white px-4 py-3 text-lg" value={text} placeholder={drafting ? t("pastor.seed.writingDraft") : ""} onChange={(event) => setText(event.target.value)} />
            <ApiStatus api={draftApi} />
            <button type="button" disabled={drafting || !text.trim()} className="mt-3 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white disabled:opacity-40" onClick={() => void save(stepTitle, text, tacticId || "written-request")}>
              {t("pastor.seed.useStep")}
            </button>
            <ApiStatus api={stepApi} />
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
              <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => void copyDraft()}>
                {t("pastor.seed.copy")}
              </button>
              <a href={waLink(text)} className="tap text-sm font-semibold text-leaf">
                {t("pastor.share.whatsapp")}
              </a>
            </div>
          </div>
        ) : null}
      </section>
      <section className="mt-8">
        <h2 className="text-lg font-semibold">{t("pastor.seed.hands", { count: hands })}</h2>
        <p className="mt-2 text-ink/80">{seed.helpers.map((helper) => helper.nickname).join(", ") || (hands ? t("pastor.seed.signedNames") : t("pastor.seed.noOne"))}</p>
      </section>
    </main>
  );
}
