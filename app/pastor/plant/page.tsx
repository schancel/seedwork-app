"use client";

import { Loading } from "@/components/Loading";
import { PastorFrame } from "@/components/PastorFrame";
import { Seedling } from "@/components/Seedling";
import type { Church, HarvestGoal } from "@/lib/domain";
import { voiceCount } from "@/lib/seed-facts";
import type { GoalSuggestion } from "@/lib/harvest-goal";
import { useChurch, waLink } from "@/lib/use-church";
import { looksLikeActivity } from "@/lib/harvest-goal";
import { OTHER_TOPIC } from "@/lib/topics";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { topicTitle } from "@/lib/format";
import { useArrivalFocus } from "@/lib/focus";
import { causeTopic, causeWork } from "@/lib/voice-receipt";
import { useCauseText } from "@/components/CauseCard";
import { ApiStatus, useApi } from "@/lib/client";

const HARVEST_LINE: Record<string, string> = {
  water: "The taps will run clear for a month",
  sewage: "The council will fix the broken line",
  ambulance: "A working ambulance will answer this suburb",
  medicine: "The clinic will keep the essential medicines",
  wetlands: "The vlei edge will stay free of new plots",
  power: "The clinic road will keep its lights at night",
  refuse: "The corner heap will be cleared each week",
  roads: "A car will reach the clinic after rain",
  "school-fees": "The school will take the levy in instalments",
};

export default function PlantPage() {
  return <PastorFrame>{(id) => <Plant id={id} />}</PastorFrame>;
}

function Plant({ id }: { id: string }) {
  const { church, ready, setChurch } = useChurch(id);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [why, setWhy] = useState("");
  const [name, setName] = useState("");
  const [need, setNeed] = useState<"voice" | "hands" | null>(null);
  const [winLine, setWinLine] = useState("");
  const [goal, setGoal] = useState<HarvestGoal | null>(null);
  const [goals, setGoals] = useState<GoalSuggestion[]>([]);
  const [named, setNamed] = useState(false);
  const [goaled, setGoaled] = useState(false);
  const [seedId, setSeedId] = useState<string | null>(null);
  /* The activity check: shown once per goal text; "Keep my words" accepts it as written. */
  const [checking, setChecking] = useState(false);
  const [keptLine, setKeptLine] = useState("");
  const [causeId, setCauseId] = useState<string | null>(null);
  /* Start the work on a cause whose place and problem already have a growing seed: open that one (round 3, H2). */
  const [existing, setExisting] = useState<{ id: string; name: string } | null>(null);
  const { t, locale } = useI18n();
  /* Each step's server answer is shown beside its button (lib/client useApi). The name and goal are checked when their step is left (round 4, L10). */
  const nameApi = useApi();
  const goalApi = useApi();
  const goalsApi = useApi();
  const helpApi = useApi();
  const plantApi = useApi("pastor.causes.failed");
  const causeName = useCauseText();
  const plantedHeading = useArrivalFocus(seedId);

  /* ?cause=<id>: start the work from a confirmed cause. The name and the harvest line are prefilled; the pastor can edit both. */
  useEffect(() => {
    if (!church || topicId) return;
    const id = new URLSearchParams(window.location.search).get("cause");
    const cause = id ? church.causes?.find((item) => item.id === id && item.status === "confirmed") : undefined;
    if (!cause) return;
    const work = causeWork(church, cause);
    if (work) {
      setExisting({ id: work.id, name: work.name });
      return;
    }
    const common = causeTopic(church, cause.id) ?? cause.topics?.[0] ?? OTHER_TOPIC.id;
    const shown = causeName(cause).name;
    setCauseId(cause.id);
    setTopicId(common);
    setName(shown);
    setWhy(t("pastor.plant.fromCause", { name: shown }));
    void fetch(`/api/cause?churchId=${encodeURIComponent(church.id)}`, { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ types?: { id: string; harvestWhen: string }[] }>) : null))
      .then((data) => {
        const line = data?.types?.find((type) => type.id === cause.typeId)?.harvestWhen;
        if (line) setWinLine((current) => current || line);
      })
      .catch(() => undefined);
  }, [church, topicId, t]);

  useEffect(() => {
    if (!church || topicId) return;
    if (new URLSearchParams(window.location.search).get("cause")) return;
    const topic = new URLSearchParams(window.location.search).get("topic");
    if (!topic) return;
    setTopicId(topic);
    const found = church.topics.find((item) => item.id === topic);
    if (found) setName(topicTitle(found, t));
    if (topic === OTHER_TOPIC.id) setWhy(t("pastor.plant.otherWhy"));
  }, [church, topicId, t]);

  useEffect(() => {
    if (!church || !topicId || !named || topicId === OTHER_TOPIC.id) return;
    void goalsApi.send<{ goals?: GoalSuggestion[] }>("/api/goals", { churchId: church.id, topicId }).then((reply) => {
      setGoals(reply.data?.goals?.length ? reply.data.goals : []);
    });
  }, [church, topicId, named]);

  if (!ready || !church) return <Loading />;
  const topics = [...church.topics].filter((topic) => voiceCount(church, topic.id) > 0).sort((a, b) => voiceCount(church, b.id) - voiceCount(church, a.id));
  const harvestHint = HARVEST_LINE[topicId ?? ""] ?? t("pastor.plant.otherHint");
  const activity = looksLikeActivity(winLine) && keptLine !== winLine;

  /** The same gate the final Plant uses, asked when a step is left, so a refusal is said on the step that caused it. */
  async function checked(api: typeof nameApi, kind: "seedName" | "goalLine", text: string): Promise<boolean> {
    return (await api.send("/api/public-text", { kind, text })).ok;
  }

  async function continueName() {
    if (await checked(nameApi, "seedName", name)) setNamed(true);
  }

  async function continueGoal() {
    if (activity) {
      setChecking(true);
      return;
    }
    setChecking(false);
    if (await checked(goalApi, "goalLine", winLine)) setGoaled(true);
  }

  async function help() {
    const reply = await helpApi.send<{ topicId: string; sentence: string }>("/api/choose", { churchId: church!.id });
    const data = reply.data;
    if (!reply.ok || !data?.topicId) return;
    setTopicId(data.topicId);
    /* The server's sentence quotes the English topic summary; other languages get the count. */
    setWhy(locale === "en" ? data.sentence : t("pastor.plant.voicesHere", { count: voiceCount(church!, data.topicId) }));
    const topic = church!.topics.find((item) => item.id === data.topicId);
    if (topic && !name) setName(topicTitle(topic, t));
  }

  async function plant() {
    if (!topicId || !need) return;
    const reply = await plantApi.send<{ seedId?: string; church?: Church }>("/api/seed", {
      churchId: church!.id,
      op: "plant",
      topicId,
      causeId: causeId ?? undefined,
      name,
      need,
      winLine,
      goal:
        goal && goal.line === winLine
          ? goal
          : { who: goal?.who, what: goal?.what, byWhen: goal?.byWhen, measure: winLine, line: winLine },
    });
    /* A refusal (a name that blames someone, work already growing) is said in the reader's language, beside Plant. */
    if (reply.data?.church) setChurch(reply.data.church);
    if (reply.ok && reply.data?.seedId) setSeedId(reply.data.seedId);
  }

  if (existing) {
    return (
      <main className="mx-auto max-w-[45rem] px-6 py-8">
        <Link href="/pastor/voices" className="tap text-sm font-semibold text-leaf">
          {t("common.back")}
        </Link>
        <h1 className="mt-6 break-words text-5xl font-semibold tracking-tight">{t("pastor.plant.title")}</h1>
        <p className="mt-4 break-words text-xl" role="status">
          {t("pastor.plant.alreadyGrowing", { name: existing.name })}
        </p>
        <Link href={`/pastor/seed/${existing.id}`} className="mt-6 inline-flex min-h-14 items-center break-words rounded-full bg-leaf px-6 font-semibold text-white">
          {t("pastor.causes.open", { name: existing.name })}
        </Link>
      </main>
    );
  }

  if (seedId) {
    return (
      <main className="mx-auto flex min-h-[78vh] max-w-3xl flex-col items-center justify-center px-6 text-center">
        <Seedling stage="seed" pulse size={200} />
        <h1 ref={plantedHeading} tabIndex={-1} className="mt-4 scroll-mt-4 text-5xl font-semibold tracking-tight">
          {t("pastor.plant.planted")}
        </h1>
        <p className="mt-4 text-xl">{t("pastor.plant.plantedLine", { church: church.name, name: name || t("pastor.share.aSeed") })}</p>
        <a
          href={waLink(t("pastor.share.seedMessage", { church: church.name, seed: name || t("pastor.share.aSeed"), link: `${window.location.origin}/c/${church.id}/seed/${seedId}` }))}
          className="tap mt-6 text-sm font-semibold text-leaf"
        >
          {t("pastor.share.whatsapp")}
        </a>
        <Link href={`/pastor/seed/${seedId}`} className="mt-8 inline-flex min-h-16 items-center rounded-full bg-leaf px-8 text-lg font-semibold text-white">
          {t("pastor.continue")}
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[45rem] px-6 py-8">
      {named && !goaled ? (
        <button type="button" className="tap text-sm font-semibold text-leaf" onClick={() => setNamed(false)}>
          {t("common.back")}
        </button>
      ) : (
        <Link href="/pastor/voices" className="tap text-sm font-semibold text-leaf">
          {t("common.back")}
        </Link>
      )}
      {named && !goaled ? null : (
        <>
          <h1 className="mt-6 break-words text-5xl font-semibold tracking-tight">{t("pastor.plant.title")}</h1>
          <p className="mt-3 text-xl text-ink/80">{t("pastor.plant.line")}</p>
        </>
      )}
      {!topicId ? (
        <div className="mt-8 grid gap-3">
          {topics.slice(0, 3).map((topic) => (
            <button
              key={topic.id}
              type="button"
              className="min-h-16 rounded-3xl bg-white px-5 text-left text-lg font-semibold shadow-card"
              onClick={() => {
                setTopicId(topic.id);
                setName(topicTitle(topic, t));
                setWhy(t("pastor.plant.voicesHere", { count: voiceCount(church, topic.id) }));
              }}
            >
              {topicTitle(topic, t)}
              <span className="ml-2 text-leaf">{voiceCount(church, topic.id)}</span>
            </button>
          ))}
          <button
            type="button"
            className="min-h-14 rounded-3xl border border-line bg-white/60 px-5 text-left text-lg font-semibold"
            onClick={() => {
              setTopicId(OTHER_TOPIC.id);
              setName("");
              setWhy(t("pastor.plant.otherWhy"));
            }}
          >
            {t("pastor.plant.other")}
          </button>
          <button type="button" className="tap mt-2 text-sm font-semibold text-leaf" onClick={() => void help()}>
            {t("pastor.plant.helpChoose")}
          </button>
          <ApiStatus api={helpApi} />
        </div>
      ) : !named ? (
        <div className="mt-8">
          {why ? <p className="text-xl">{why}</p> : null}
          <label className="mt-6 block text-sm font-semibold">
            {t("pastor.plant.nameIt")}
            <input className="mt-2 w-full rounded-2xl border border-line bg-white px-4 py-3 text-lg" value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <button type="button" disabled={!name.trim() || nameApi.busy} className="mt-6 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white disabled:opacity-40" onClick={() => void continueName()}>
            {t("pastor.continue")}
          </button>
          <ApiStatus api={nameApi} />
        </div>
      ) : !goaled ? (
        <div>
          <h2 className="mt-4 text-3xl font-semibold">{t("pastor.plant.goalTitle")}</h2>
          <p className="mt-2 text-lg">{t("pastor.plant.goalLine")}</p>
          <div className="mt-3 grid gap-2">
            {goals.slice(0, 2).map((item) => (
              <button
                key={item.line}
                type="button"
                className={`rounded-2xl px-4 py-3 text-left shadow-card ${winLine === item.line ? "bg-sage" : "bg-white"}`}
                onClick={() => {
                  setGoal(item);
                  setWinLine(item.line);
                  setChecking(false);
                }}
              >
                <span className="block text-lg font-semibold">{item.line}</span>
                <span className="mt-1 block text-sm text-ink/60">{item.evidence}</span>
              </button>
            ))}
          </div>
          <label className="mt-4 block text-sm font-semibold">
            {t("pastor.plant.harvestWhen")}
            <input
              className="mt-2 w-full rounded-2xl border border-line bg-white px-4 py-3 text-lg"
              value={winLine}
              placeholder={harvestHint}
              onChange={(event) => {
                setWinLine(event.target.value);
                setChecking(false);
              }}
            />
          </label>
          <ApiStatus api={goalsApi} />
          <button type="button" disabled={!winLine.trim() || goalApi.busy} className="mt-3 min-h-14 rounded-full bg-leaf px-6 font-semibold text-white disabled:opacity-40" onClick={() => void continueGoal()}>
            {t("pastor.continue")}
          </button>
          <ApiStatus api={goalApi} />
          {goals.length || topicId !== OTHER_TOPIC.id ? (
            <button type="button" className="tap mt-2 block text-sm font-semibold text-leaf" onClick={() => setWinLine(goals[0]?.line || harvestHint)}>
              {t("pastor.plant.helpWrite")}
            </button>
          ) : null}
          {winLine.trim() ? null : <p className="mt-2 text-sm text-ink/60">{t("pastor.plant.writeHarvest")}</p>}
          {checking && activity ? (
            <div className="mt-4 rounded-3xl bg-white p-4 shadow-card" role="status">
              <p className="text-lg">{t("pastor.goal.check")}</p>
              <button
                type="button"
                className="tap mt-2 text-sm font-semibold text-leaf"
                onClick={() => {
                  setKeptLine(winLine);
                  setChecking(false);
                  void checked(goalApi, "goalLine", winLine).then((ok) => ok && setGoaled(true));
                }}
              >
                {t("pastor.goal.keep")}
              </button>
            </div>
          ) : null}
        </div>
      ) : !need ? (
        <div className="mt-8 grid gap-3">
          <p className="text-xl">{t("pastor.plant.needFirst")}</p>
          <button type="button" className="min-h-16 rounded-3xl bg-white px-5 text-left text-lg font-semibold shadow-card" onClick={() => setNeed("voice")}>
            {t("pastor.plant.hearMore")}
          </button>
          <button type="button" className="min-h-16 rounded-3xl bg-leaf px-5 text-left text-lg font-semibold text-white" onClick={() => setNeed("hands")}>
            {t("pastor.plant.gather")}
          </button>
        </div>
      ) : (
        <div className="mt-10">
          <p className="text-xl">
            {name}. {need === "voice" ? t("pastor.plant.needsVoices") : t("pastor.plant.needsHands")}
          </p>
          <button type="button" className="mt-8 min-h-16 rounded-full bg-leaf px-8 text-lg font-semibold text-white" onClick={() => void plant()}>
            {t("pastor.plant.plant")}
          </button>
          <ApiStatus api={plantApi} role="alert" className="mt-4 text-base" />
          {plantApi.error ? (
            <div className="mt-1">
              <button
                type="button"
                className="tap text-sm font-semibold text-leaf"
                onClick={() => {
                  plantApi.setError("");
                  setNeed(null);
                  setGoaled(false);
                  setNamed(false);
                }}
              >
                {t("common.back")}
              </button>
            </div>
          ) : null}
        </div>
      )}
    </main>
  );
}
