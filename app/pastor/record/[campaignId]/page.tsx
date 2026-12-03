"use client";

import { Button, Card, Loading, Shell, Stepper, fieldClass } from "@/components/ui";
import { postJson } from "@/lib/client";
import { outcomeLabel } from "@/lib/format";
import { slightlyBigger } from "@/lib/next-step";
import { chooseTactic, churchOf, saveLesson, setFocusStep, useSeedwork } from "@/lib/store";
import type { Outcome, Tactic } from "@/lib/types";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const OUTCOMES: { id: Outcome; label: string; hint: string }[] = [
  { id: "worked", label: "It worked", hint: "Something real changed." },
  { id: "partly", label: "Partly", hint: "A piece moved. A piece did not." },
  { id: "didnt", label: "It did not", hint: "This path did not help." },
];

export default function RecordPage() {
  const params = useParams<{ campaignId: string }>();
  const router = useRouter();
  const app = useSeedwork();
  const bucket = churchOf(app.churches, app.profile?.churchId);
  const campaign = bucket?.campaigns.find((item) => item.id === params.campaignId);
  const node = bucket?.nodes.find((item) => item.id === campaign?.nodeId);
  const [tactics, setTactics] = useState<Tactic[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [note, setNote] = useState("");
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<string[]>(["", ""]);
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetch("/api/tactics")
      .then((response) => response.json())
      .then((data: { tactics?: Tactic[] }) => setTactics(data.tactics ?? []))
      .catch(() => setTactics([]));
  }, []);

  if (!app.ready) return <Loading />;
  if (!app.profile || !bucket || !campaign || !node) {
    return (
      <Shell>
        <Link href="/pastor/campaigns" className="font-semibold text-moss underline">
          Back
        </Link>
      </Shell>
    );
  }

  const tactic = tactics.find((item) => item.id === campaign.tacticId);
  const others = tactics.filter((item) => item.id !== campaign.tacticId);
  const churchId = app.profile.churchId;

  async function ask(next: Outcome) {
    setOutcome(next);
    setSummary("");
    const result = await postJson<{ questions: string[] }>("/api/reflect", {
      phase: "questions",
      outcome: next,
      note,
      tacticName: tactic?.name ?? "This response",
      problem: node?.title,
    });
    const qs = result?.questions?.slice(0, 2) ?? [];
    setQuestions(qs.length ? qs : ["What did you see with your own eyes?"]);
    setAnswers(qs.map(() => ""));
  }

  async function finish() {
    if (!outcome || !app.profile || !campaign || !node) return;
    setBusy(true);
    const packed = questions.map((q, index) => ({ q, a: answers[index] ?? "" }));
    const result = await postJson<{ summary: string }>("/api/reflect", {
      phase: "lesson",
      outcome,
      note,
      answers: packed,
      tacticName: tactic?.name ?? "This response",
      problem: node.title,
    });
    const text = result?.summary || `${tactic?.name ?? "This response"} — ${outcomeLabel(outcome)}. ${note}`;
    saveLesson({
      churchId: app.profile.churchId,
      campaignId: campaign.id,
      nodeId: node.id,
      tacticId: campaign.tacticId,
      outcome,
      note,
      answers: packed,
      summary: text,
    });
    setSummary(text);
    setBusy(false);
  }

  return (
    <Shell>
      <Stepper current={5} />
      <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-moss">Record the change</p>
      <h1 className="font-serif text-4xl leading-tight">{tactic?.name ?? "This response"}</h1>
      <p className="mt-2 text-ink/75">{node.title}</p>

      {!summary ? (
        <div className="mt-4 space-y-4">
          <div className="grid gap-2">
            {OUTCOMES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => void ask(item.id)}
                className={`rounded-3xl border px-4 py-4 text-left ${outcome === item.id ? "border-moss bg-[#eef5ee]" : "border-line bg-paper"}`}
              >
                <span className="block font-serif text-2xl">{item.label}</span>
                <span className="text-sm text-ink/70">{item.hint}</span>
              </button>
            ))}
          </div>
          <Card>
            <label className="block text-sm font-semibold" htmlFor="note">
              A note in your own words
            </label>
            <textarea id="note" className={`${fieldClass} mt-2 min-h-24`} value={note} onChange={(event) => setNote(event.target.value)} />
          </Card>
          {questions.length > 0 ? (
            <Card className="space-y-3">
              {questions.map((question, index) => (
                <label key={question} className="block">
                  <span className="font-semibold">{question}</span>
                  <textarea
                    className={`${fieldClass} mt-2 min-h-20`}
                    value={answers[index] ?? ""}
                    onChange={(event) =>
                      setAnswers((current) => {
                        const next = [...current];
                        next[index] = event.target.value;
                        return next;
                      })
                    }
                  />
                </label>
              ))}
              <Button disabled={busy} onClick={() => void finish()}>
                {busy ? "Saving…" : "Save this lesson"}
              </Button>
            </Card>
          ) : null}
        </div>
      ) : (
        <Remembered
          summary={summary}
          tacticId={campaign.tacticId}
          onChoose={(tacticId) => {
            chooseTactic(churchId, node.id, tacticId);
            setFocusStep(churchId, tacticId);
            router.push(`/pastor/problem/${node.id}/campaign`);
          }}
          onMenu={() => router.push(`/pastor/problem/${node.id}/campaign`)}
        />
      )}

      {outcome === "didnt" && (
        <div className="mt-6">
          <h2 className="font-serif text-2xl">If this has not moved</h2>
          <p className="mt-1 text-sm text-ink/75">Other ways churches have responded. They are options, not a sequence. You choose.</p>
          <ul className="mt-3 space-y-3 border-l-2 border-moss/40 pl-4">
            {others.slice(0, 5).map((item) => (
              <li key={item.id}>
                <Link href={`/pastor/problem/${node.id}/campaign`} className="font-semibold text-moss underline">
                  {item.name}
                </Link>
                <p className="text-sm text-ink/75">{item.good_outcome}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Shell>
  );
}

function Remembered({
  summary,
  tacticId,
  onChoose,
  onMenu,
}: {
  summary: string;
  tacticId: string;
  onChoose: (tacticId: string) => void;
  onMenu: () => void;
}) {
  const next = slightlyBigger(tacticId, "");
  return (
    <div className="mt-4 space-y-4">
      <Card>
        <h2 className="font-serif text-2xl">Remembered</h2>
        <p className="mt-2 leading-relaxed">{summary}</p>
        <p className="mt-2 text-sm text-ink/70">It will show beside this response the next time you weigh it.</p>
        <Button className="mt-4" variant="quiet" onClick={onMenu}>
          See it on the menu
        </Button>
      </Card>
      <Card className="border-moss/30 bg-[#eef5ee]">
        <p className="text-sm font-semibold uppercase tracking-wide text-moss">A slightly bigger step</p>
        <h2 className="mt-1 font-serif text-3xl leading-tight">{next.now.title}</h2>
        <p className="mt-2 leading-relaxed">{next.now.why}</p>
        <Button className="mt-4" onClick={() => next.now.tacticId && onChoose(next.now.tacticId)}>
          Choose this for now
        </Button>
        <button type="button" className="mt-3 block text-left text-sm font-semibold text-moss underline" onClick={() => next.smaller.tacticId && onChoose(next.smaller.tacticId)}>
          Or stay smaller: {next.smaller.title}
        </button>
      </Card>
    </div>
  );
}
