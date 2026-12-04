"use client";

import { Button, Flow, Loading, fieldClass } from "@/components/ui";
import { postJson } from "@/lib/client";
import { slightlyBigger } from "@/lib/next-step";
import { chooseTactic, churchOf, saveLesson, setFocusStep, useSeedwork } from "@/lib/store";
import type { Outcome } from "@/lib/types";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

const OUTCOMES: { id: Outcome; label: string }[] = [
  { id: "worked", label: "It worked" },
  { id: "partly", label: "Partly" },
  { id: "didnt", label: "It did not" },
];

export default function RecordPage() {
  const params = useParams<{ campaignId: string }>();
  const router = useRouter();
  const app = useSeedwork();
  const bucket = churchOf(app.churches, app.profile?.churchId);
  const campaign = bucket?.campaigns.find((item) => item.id === params.campaignId);
  const node = bucket?.nodes.find((item) => item.id === campaign?.nodeId);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [note, setNote] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [summary, setSummary] = useState("");
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!app.ready) return <Loading />;
  if (!app.profile || !bucket || !campaign || !node) {
    return (
      <Flow step={5} back="/pastor">
        <h1 className="font-serif text-4xl">Nothing to record.</h1>
      </Flow>
    );
  }

  const churchId = app.profile.churchId;
  const next = slightlyBigger(campaign.tacticId, `/pastor/problem/${node.id}/campaign`);

  async function choose(nextOutcome: Outcome) {
    setOutcome(nextOutcome);
    const result = await postJson<{ questions: string[] }>("/api/reflect", {
      phase: "questions",
      outcome: nextOutcome,
      note,
      tacticName: campaign?.tacticId,
      problem: node?.title,
    });
    setQuestion(result?.questions?.[0] ?? "What did you see?");
  }

  async function finish() {
    if (!outcome) return;
    setBusy(true);
    const answers = [{ q: question, a: answer }];
    const result = await postJson<{ summary: string }>("/api/reflect", {
      phase: "lesson",
      outcome,
      note,
      answers,
      tacticName: campaign?.tacticId,
      problem: node?.title,
    });
    const text = result?.summary || note || "The church remembered this.";
    saveLesson({
      churchId,
      campaignId: campaign!.id,
      nodeId: node!.id,
      tacticId: campaign!.tacticId,
      outcome,
      note,
      answers,
      summary: text,
    });
    setSummary(text);
    setBusy(false);
  }

  function take(tacticId: string) {
    chooseTactic(churchId, node!.id, tacticId);
    setFocusStep(churchId, tacticId);
    router.push(`/pastor/problem/${node!.id}/campaign`);
  }

  if (summary) {
    return (
      <Flow step={5} back={`/c/${churchId}/act/${campaign.id}`}>
        <h1 className="font-serif text-4xl leading-tight">{next.now.title}</h1>
        <p className="mt-4 text-lg">{next.now.why}</p>
        <div className="mt-auto space-y-3 pt-10">
          {more ? (
            <button type="button" className="min-h-14 w-full rounded-2xl border border-line bg-paper px-4 text-left font-semibold" onClick={() => next.smaller.tacticId && take(next.smaller.tacticId)}>
              {next.smaller.title}
            </button>
          ) : (
            <button type="button" className="text-sm font-semibold text-moss" onClick={() => setMore(true)}>
              Other options
            </button>
          )}
          <Button className="w-full" onClick={() => next.now.tacticId && take(next.now.tacticId)}>
            I&apos;ll do this
          </Button>
        </div>
      </Flow>
    );
  }

  return (
    <Flow step={5} back={`/c/${churchId}/act/${campaign.id}`}>
      <h1 className="font-serif text-4xl leading-tight">What happened?</h1>
      <p className="mt-4 text-lg">{question || "Pick one."}</p>
      {!outcome ? (
        <div className="mt-8 grid gap-3">
          {OUTCOMES.map((item) => (
            <button key={item.id} type="button" className="min-h-16 rounded-2xl border border-line bg-paper px-4 text-left text-lg font-semibold" onClick={() => void choose(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-8">
          <textarea className={`${fieldClass} min-h-28`} value={note || answer} onChange={(event) => { setNote(event.target.value); setAnswer(event.target.value); }} />
          <Button className="mt-4 w-full" disabled={busy} onClick={() => void finish()}>
            {busy ? "Saving…" : "Save"}
          </Button>
        </div>
      )}
    </Flow>
  );
}
