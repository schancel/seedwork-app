"use client";

import { Flow, Loading, fieldClass } from "@/components/ui";
import { postJson } from "@/lib/client";
import { peopleLabel, riskLabel } from "@/lib/format";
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
  const [more, setMore] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [ask, setAsk] = useState(false);
  const [message, setMessage] = useState("");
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
      <Flow step={3} back="/pastor/voices">
        <h1 className="font-serif text-4xl">Back to the list.</h1>
      </Flow>
    );
  }

  const ordered = [...tactics].sort((a, b) => effortRank(a.id) - effortRank(b.id));
  const picked = ordered.find((tactic) => tactic.id === campaign?.tacticId);
  const rest = ordered.filter((tactic) => tactic.id !== picked?.id);
  const shown = more ? ordered : [picked, ...rest].filter((tactic): tactic is Tactic => Boolean(tactic)).slice(0, 3);
  const churchId = app.profile.churchId;

  async function send() {
    if (!campaign || !message.trim()) return;
    addChat(churchId, campaign.id, "pastor", message.trim());
    const result = await postJson<{ reply: string }>("/api/chat", {
      tacticId: campaign.tacticId,
      problem: node?.title,
      message: message.trim(),
      history: campaign.chat,
    });
    addChat(churchId, campaign.id, "companion", result?.reply || "The choice stays yours.");
    setMessage("");
  }

  return (
    <Flow step={3} back={`/pastor/problem/${node.id}`}>
      <h1 className="font-serif text-4xl leading-tight">Choose a response</h1>
      <p className="mt-4 text-lg">Start small enough to do this week.</p>
      <div className="mt-8 grid gap-3">
        {shown.map((tactic) => {
          const selected = campaign?.tacticId === tactic.id;
          return (
            <button
              key={tactic.id}
              type="button"
              onClick={() => {
                chooseTactic(churchId, node.id, tactic.id);
                setOpenId((current) => (current === tactic.id ? null : tactic.id));
              }}
              className={`min-h-16 rounded-2xl border px-4 py-3 text-left ${selected ? "border-moss bg-[#eef5ee]" : "border-line bg-paper"}`}
            >
              <span className="block font-semibold">{tactic.name}</span>
              {openId === tactic.id ? (
                <span className="mt-1 block text-sm text-ink/70">
                  {riskLabel(tactic.risk)} · {peopleLabel(tactic.people_needed)} · {tactic.time_needed}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {ordered.length > 3 ? (
        <button type="button" className="mt-3 text-sm font-semibold text-moss" onClick={() => setMore((value) => !value)}>
          {more ? "Show less" : "More"}
        </button>
      ) : null}
      <button type="button" className="mt-6 text-sm font-semibold text-moss" onClick={() => setAsk((value) => !value)}>
        {ask ? "Hide the question" : "Ask one question"}
      </button>
      {ask && campaign ? (
        <div className="mt-3 space-y-2">
          {campaign.chat.slice(-2).map((turn, index) => (
            <p key={`${turn.role}-${index}`} className="text-sm leading-snug">
              {turn.text}
            </p>
          ))}
          <textarea className={`${fieldClass} min-h-20`} value={message} onChange={(event) => setMessage(event.target.value)} />
          <button type="button" className="text-sm font-semibold text-moss" onClick={() => void send()}>
            Ask
          </button>
        </div>
      ) : null}
      {campaign ? (
        <Link href={`/c/${churchId}/act/${campaign.id}`} className="mt-auto inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-moss pt-0 font-semibold text-paper">
          Open the public page
        </Link>
      ) : null}
    </Flow>
  );
}
