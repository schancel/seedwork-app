"use client";

import { Banner, Button, Card, Loading, Shell, Stepper, fieldClass } from "@/components/ui";
import { postJson } from "@/lib/client";
import { peopleLabel, riskLabel, stageLabel, tacticStats, visibilityLabel } from "@/lib/format";
import { effortRank } from "@/lib/next-step";
import { addChat, chooseTactic, churchOf, useSeedwork } from "@/lib/store";
import type { Tactic } from "@/lib/types";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function CampaignBuilder() {
  const params = useParams<{ id: string }>();
  const app = useSeedwork();
  const bucket = churchOf(app.churches, app.profile?.churchId);
  const node = bucket?.nodes.find((item) => item.id === params.id);
  const [tactics, setTactics] = useState<Tactic[]>([]);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [source, setSource] = useState("");
  const campaign = bucket?.campaigns.find((item) => item.nodeId === params.id && item.status === "active") ?? bucket?.campaigns.find((item) => item.nodeId === params.id);

  useEffect(() => {
    void fetch("/api/tactics")
      .then((response) => response.json())
      .then((data: { tactics?: Tactic[] }) => setTactics(data.tactics ?? []))
      .catch(() => setTactics([]));
  }, []);

  if (!app.ready) return <Loading />;
  if (!app.profile || !bucket || !node) {
    return (
      <Shell>
        <Link href="/pastor" className="font-semibold text-moss underline">
          Back to the list
        </Link>
      </Shell>
    );
  }

  const churchId = app.profile.churchId;

  async function send(text: string) {
    if (!campaign || !text.trim()) return;
    addChat(churchId, campaign.id, "pastor", text.trim());
    setMessage("");
    setPending(true);
    const result = await postJson<{ reply: string; options: string[]; source: string }>("/api/chat", {
      tacticId: campaign.tacticId,
      problem: node?.title,
      message: text.trim(),
      history: campaign.chat,
    });
    addChat(churchId, campaign.id, "companion", result?.reply || "The choice stays yours. What do you want to weigh?");
    setSource(result?.source === "live" ? "" : "Using the saved guide.");
    setPending(false);
  }

  return (
    <Shell wide>
      <Stepper current={3} />
      <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-moss">Build the campaign</p>
      <h1 className="font-serif text-4xl leading-tight">{node.title}</h1>
      <p className="mt-2 max-w-2xl">Pick one respectful way to respond. The others stay on the table. Nothing here is an order.</p>

      <div className="mt-4 grid gap-3">
        <p className="text-sm text-ink/70">Small, low-effort ways are listed first, so people can taste their own power before anything larger.</p>
        {[...tactics].sort((a, b) => effortRank(a.id) - effortRank(b.id)).map((tactic) => {
          const selected = campaign?.tacticId === tactic.id;
          const stats = tacticStats(bucket.lessons, tactic.id);
          const latest = bucket.lessons.find((lesson) => lesson.tacticId === tactic.id);
          return (
            <button
              key={tactic.id}
              type="button"
              onClick={() => chooseTactic(churchId, node.id, tactic.id)}
              className={`rounded-3xl border bg-paper p-4 text-left shadow-card ${selected ? "border-moss ring-2 ring-moss" : "border-line"}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-2xl">{tactic.name}</h2>
                {selected ? <span className="rounded-full bg-moss px-3 py-1 text-xs font-semibold text-paper">Chosen</span> : null}
              </div>
              <p className="mt-1 text-sm text-ink/70">{stageLabel(tactic.stage)}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                <span className="rounded-full bg-[#f8f1df] px-2 py-1">{visibilityLabel(tactic.visibility)}</span>
                <span className="rounded-full bg-[#f8f1df] px-2 py-1">{riskLabel(tactic.risk)}</span>
                <span className="rounded-full bg-[#f8f1df] px-2 py-1">{peopleLabel(tactic.people_needed)}</span>
                <span className="rounded-full bg-[#f8f1df] px-2 py-1">{tactic.time_needed}</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed">A good outcome looks like: {tactic.good_outcome}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink/80">{tactic.body}</p>
              {stats.total > 0 ? (
                <p className="mt-3 text-sm font-semibold text-moss">
                  Remembered here: worked {stats.worked} of {stats.total} times.
                </p>
              ) : null}
              {latest ? <p className="mt-1 text-sm text-ink/70">{latest.summary}</p> : null}
            </button>
          );
        })}
      </div>

      {campaign ? (
        <Card className="mt-4">
          <h2 className="font-serif text-2xl">Think it through</h2>
          <p className="mt-1 text-sm text-ink/70">Ask the companion about trade-offs. It will not give you a sequence to obey. {source}</p>
          <div className="mt-3 space-y-2">
            {campaign.chat.map((turn, index) => (
              <p key={`${turn.role}-${index}`} className={`rounded-2xl px-3 py-2 leading-relaxed ${turn.role === "pastor" ? "bg-[#f8f1df]" : "bg-[#eef5ee]"}`}>
                <span className="block text-xs font-semibold uppercase tracking-wide text-ink/50">{turn.role === "pastor" ? "You" : "Companion"}</span>
                {turn.text}
              </p>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {["What should I weigh?", "What could go gently wrong?", "What would a good week look like?"].map((prompt) => (
              <button key={prompt} type="button" className="rounded-full border border-line px-3 py-2 text-sm" onClick={() => void send(prompt)}>
                {prompt}
              </button>
            ))}
          </div>
          <textarea className={`${fieldClass} mt-3 min-h-24`} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="What is on your mind?" />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button disabled={pending} onClick={() => void send(message)}>
              {pending ? "Thinking…" : "Ask"}
            </Button>
            <Link href={`/c/${churchId}/act/${campaign.id}`} className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-moss px-4 py-3 font-semibold text-paper">
              Open the public page
            </Link>
          </div>
        </Card>
      ) : (
        <Banner>Choose one option above to open the conversation.</Banner>
      )}
    </Shell>
  );
}
