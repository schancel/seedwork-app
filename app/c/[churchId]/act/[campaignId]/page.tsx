"use client";

import { Banner, Button, Card, Field, Loading, Shell, Stepper, fieldClass } from "@/components/ui";
import { ago, whatsAppLink } from "@/lib/format";
import { addSignup, addUpdate, churchOf, openChurchLink, setPastorWords, syncChurch, toggleMilestone, useSeedwork } from "@/lib/store";
import { HELP_ACTIONS, type Tactic } from "@/lib/types";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function PublicCampaignPage() {
  const params = useParams<{ churchId: string; campaignId: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const app = useSeedwork();
  const bucket = churchOf(app.churches, churchId);
  const campaign = bucket?.campaigns.find((item) => item.id === params.campaignId);
  const node = bucket?.nodes.find((item) => item.id === campaign?.nodeId);
  const [tactics, setTactics] = useState<Tactic[]>([]);
  const [nickname, setNickname] = useState("");
  const [action, setAction] = useState<string>(HELP_ACTIONS[0]);
  const [joined, setJoined] = useState(false);
  const [update, setUpdate] = useState("");
  const [origin, setOrigin] = useState("");
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (!app.ready) return;
    setOrigin(window.location.origin);
    let cancel = false;
    void openChurchLink(churchId)
      .then(() => syncChurch(churchId))
      .finally(() => {
        if (!cancel) setOpened(true);
      });
    return () => {
      cancel = true;
    };
  }, [app.ready, churchId]);

  useEffect(() => {
    void fetch("/api/tactics")
      .then((response) => response.json())
      .then((data: { tactics?: Tactic[] }) => setTactics(data.tactics ?? []))
      .catch(() => setTactics([]));
  }, []);

  if (!app.ready || !opened) return <Loading />;
  if (!bucket || !campaign || !node) {
    return (
      <Shell>
        <h1 className="font-serif text-3xl">This update is not on this phone yet</h1>
        <p className="mt-2">Ask the pastor to open the page once on a connected phone, or open the demo from the home screen.</p>
        <Link href="/" className="mt-4 inline-block font-semibold text-moss underline">
          Seedwork home
        </Link>
      </Shell>
    );
  }

  const tactic = tactics.find((item) => item.id === campaign.tacticId);
  const signups = bucket.signups.filter((item) => item.campaignId === campaign.id);
  const updates = bucket.updates.filter((item) => item.campaignId === campaign.id).sort((a, b) => b.createdAt - a.createdAt);
  const excerpts = bucket.posts.filter((post) => post.nodeId === node.id && post.publicExcerpt && !post.isPrivate).slice(0, 3);
  const evidence = bucket.posts.filter((post) => post.nodeId === node.id).length;
  const isPastor = app.profile?.churchId === churchId && app.role !== "guest";
  const pageUrl = origin ? `${origin}/c/${churchId}/act/${campaign.id}` : "";
  const others = tactics.filter((item) => item.id !== campaign.tacticId).slice(0, 4);

  return (
    <Shell>
      <Stepper current={4} />
      <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-moss">Act together</p>
      <h1 className="font-serif text-4xl leading-tight">{bucket.churchName || "A local church"}</h1>
      <p className="mt-1 text-ink/70">{node.title}</p>
      {tactic ? <p className="mt-2 font-semibold">The church is trying: {tactic.name}</p> : null}
      {app.relayNote ? <div className="mt-3"><Banner>{app.relayNote}</Banner></div> : null}

      <Card className="mt-4">
        <h2 className="font-serif text-2xl">In the pastor’s words</h2>
        {isPastor ? (
          <textarea
            className={`${fieldClass} mt-3 min-h-28`}
            value={campaign.pastorWords}
            onChange={(event) => setPastorWords(churchId, campaign.id, event.target.value)}
          />
        ) : (
          <p className="mt-2 leading-relaxed">{campaign.pastorWords}</p>
        )}
        <p className="mt-3 text-sm text-ink/60">These words belong to the pastor, not to the companion.</p>
      </Card>

      <Card className="mt-4">
        <div className="flex items-end justify-between">
          <h2 className="font-serif text-2xl">How far it has come</h2>
          <p className="text-sm font-semibold text-moss">{evidence} stories gathered</p>
        </div>
        <ol className="mt-3 space-y-2">
          {campaign.milestones.map((milestone) => (
            <li key={milestone.id} className="flex items-center gap-3">
              {isPastor ? (
                <button
                  type="button"
                  onClick={() => toggleMilestone(churchId, campaign.id, milestone.id)}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border ${milestone.done ? "border-moss bg-moss text-paper" : "border-line"}`}
                  aria-pressed={milestone.done}
                  aria-label={milestone.label}
                >
                  {milestone.done ? "✓" : ""}
                </button>
              ) : (
                <span className={`flex h-7 w-7 items-center justify-center rounded-full border ${milestone.done ? "border-moss bg-moss text-paper" : "border-line"}`}>
                  {milestone.done ? "✓" : ""}
                </span>
              )}
              <span className={milestone.done ? "" : "text-ink/70"}>{milestone.label}</span>
            </li>
          ))}
        </ol>
      </Card>

      {excerpts.length > 0 ? (
        <div className="mt-4 space-y-2">
          <h2 className="font-serif text-2xl">A few lines the church has shared</h2>
          {excerpts.map((post) => (
            <blockquote key={post.id} className="rounded-2xl border border-line bg-paper px-4 py-3 leading-relaxed">
              “{post.text}”
            </blockquote>
          ))}
        </div>
      ) : null}

      <Card className="mt-4">
        <h2 className="font-serif text-2xl">Updates</h2>
        <ul className="mt-2 space-y-3">
          {updates.map((item) => (
            <li key={item.id}>
              <p className="leading-relaxed">{item.text}</p>
              <p className="text-xs text-ink/50">{ago(item.createdAt)}</p>
            </li>
          ))}
        </ul>
        {isPastor ? (
          <div className="mt-3 space-y-2">
            <Field label="Tell the church something new">
              <textarea className={`${fieldClass} min-h-24`} value={update} onChange={(event) => setUpdate(event.target.value)} />
            </Field>
            <Button
              variant="quiet"
              onClick={() => {
                if (!update.trim()) return;
                addUpdate(churchId, campaign.id, update);
                setUpdate("");
              }}
            >
              Post update
            </Button>
          </div>
        ) : null}
        {pageUrl ? (
          <a
            className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-[#128C7E] px-4 py-3 text-center font-semibold text-white"
            href={whatsAppLink(`${bucket.churchName} is walking with the neighbourhood about ${node.title}. Here is the update: ${pageUrl}`)}
          >
            Share to WhatsApp
          </a>
        ) : null}
      </Card>

      <Card className="mt-4">
        <h2 className="font-serif text-2xl">I can help</h2>
        <p className="mt-1 text-sm text-ink/70">{signups.length} people have put a hand up. A nickname is optional.</p>
        {joined ? (
          <p className="mt-3 font-semibold">Thank you. Your name is only what you typed, or nothing at all.</p>
        ) : (
          <div className="mt-3 space-y-3">
            <Field label="What you can do">
              <select className={fieldClass} value={action} onChange={(event) => setAction(event.target.value)}>
                {HELP_ACTIONS.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </Field>
            <Field label="A nickname, if you want one">
              <input className={fieldClass} value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="A neighbour" />
            </Field>
            <Button
              onClick={() => {
                void addSignup(churchId, campaign.id, nickname, action).then(() => setJoined(true));
              }}
            >
              Count me in
            </Button>
          </div>
        )}
        <ul className="mt-4 space-y-1 text-sm">
          {signups.map((item) => (
            <li key={item.id}>
              {item.nickname} · {item.action}
            </li>
          ))}
        </ul>
      </Card>

      {isPastor ? (
        <div className="mt-6">
          <h2 className="font-serif text-2xl">If this has not moved</h2>
          <p className="mt-1 text-sm text-ink/75">Other options. Not a sequence. You choose.</p>
          <ul className="mt-3 space-y-3 border-l-2 border-moss/40 pl-4">
            {others.map((item) => (
              <li key={item.id}>
                <Link href={`/pastor/problem/${node.id}/campaign`} className="font-semibold text-moss underline">
                  {item.name}
                </Link>
                <p className="text-sm">{item.good_outcome}</p>
              </li>
            ))}
          </ul>
          <Link href={`/pastor/record/${campaign.id}`} className="mt-4 inline-flex min-h-12 items-center font-semibold text-moss underline">
            Record what happened
          </Link>
        </div>
      ) : null}
    </Shell>
  );
}
