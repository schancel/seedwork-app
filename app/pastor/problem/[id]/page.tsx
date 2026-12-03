"use client";

import { Banner, Button, Card, Loading, PhotoNote, Shell, Stepper, fieldClass } from "@/components/ui";
import { postJson } from "@/lib/client";
import { ago } from "@/lib/format";
import { framingFit } from "@/lib/next-step";
import { churchOf, setPastorWords, useSeedwork } from "@/lib/store";
import type { GapSheet, Post } from "@/lib/types";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function GapPage() {
  const params = useParams<{ id: string }>();
  const app = useSeedwork();
  const bucket = churchOf(app.churches, app.profile?.churchId);
  const node = bucket?.nodes.find((item) => item.id === params.id);
  const voices = (bucket?.posts ?? []).filter((post) => post.nodeId === params.id).sort((a, b) => b.createdAt - a.createdAt);
  const campaign = bucket?.campaigns.find((item) => item.nodeId === params.id && item.status === "active");
  const [sheet, setSheet] = useState<GapSheet | null>(null);
  const [source, setSource] = useState<"live" | "cached" | "">("");
  const [words, setWords] = useState("");
  const testimonyKey = voices
    .filter((post) => !post.isPrivate)
    .slice(0, 6)
    .map((post) => post.id)
    .join("|");

  useEffect(() => {
    if (campaign?.pastorWords) setWords(campaign.pastorWords);
  }, [campaign?.id, campaign?.pastorWords]);

  useEffect(() => {
    if (!node) return;
    const testimonies = voices.filter((post) => !post.isPrivate).slice(0, 6).map((post) => post.text);
    let cancel = false;
    void postJson<GapSheet>("/api/gap", { issueId: node.issueId ?? node.id, title: node.title, testimonies }).then((result) => {
      if (cancel || !result) return;
      setSheet(result);
      setSource(result.source);
    });
    return () => {
      cancel = true;
    };
    // voices is read for the current testimonyKey only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node?.id, node?.issueId, node?.title, testimonyKey]);

  if (!app.ready) return <Loading />;
  if (!node || !bucket) {
    return (
      <Shell>
        <p>That problem is not on this phone.</p>
        <Link href="/pastor" className="mt-4 inline-block font-semibold text-moss underline">
          Back to the list
        </Link>
      </Shell>
    );
  }

  return (
    <Shell wide>
      <Stepper current={2} />
      <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-moss">Speak the gap</p>
      <h1 className="font-serif text-4xl leading-tight">{node.title}</h1>
      <p className="mt-2 max-w-2xl text-ink/75">{node.summary}</p>
      <Banner className="mt-4">
        The message is yours. These are facts and questions, not a script. Seedwork does not tell you what to say or what you must do.
        {source === "cached" ? " The companion is using the saved guide." : ""}
      </Banner>
      <Framing
        line={
          framingFit({
            node,
            nodes: bucket.nodes,
            posts: bucket.posts,
            pastorWords: words || campaign?.pastorWords || "",
          }).line
        }
        onNode={bucket.posts.filter((post) => post.nodeId === node.id).length}
        total={bucket.posts.length}
      />

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-serif text-2xl">What people are living</h2>
          {voices.map((post) => (
            <Voice key={post.id} post={post} />
          ))}
        </div>
        <Card className="h-fit bg-[#eef5ee]">
          <h2 className="font-serif text-2xl">What the service is meant to provide</h2>
          <p className="mt-1 text-sm text-ink/70">Check these. Do not treat them as a statute quoted from memory.</p>
          <ul className="mt-3 space-y-2">
            {(sheet?.promised ?? ["Opening the guide…"]).map((line) => (
              <li key={line} className="rounded-2xl bg-paper/80 px-3 py-2 leading-relaxed">
                {line}
              </li>
            ))}
          </ul>
          <h3 className="mt-5 font-semibold">Questions you could ask</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {(sheet?.questions ?? []).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {sheet?.caution ? <p className="mt-4 text-sm leading-relaxed text-ink/75">{sheet.caution}</p> : null}
        </Card>
      </div>

      <Card className="mt-4">
        <h2 className="font-serif text-2xl">Words I may say, in my own voice</h2>
        <textarea className={`${fieldClass} mt-3 min-h-32`} value={words} onChange={(event) => setWords(event.target.value)} placeholder="Write what you would actually say. The companion will not fill this in for you." />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="quiet"
            onClick={() => {
              if (app.profile && campaign) setPastorWords(app.profile.churchId, campaign.id, words);
            }}
          >
            Keep these words
          </Button>
          <Button
            onClick={() => {
              if (app.profile && campaign) setPastorWords(app.profile.churchId, campaign.id, words);
              window.location.assign(`/pastor/problem/${node.id}/campaign`);
            }}
          >
            Choose how we respond
          </Button>
        </div>
      </Card>
    </Shell>
  );
}

function Framing({ line, onNode, total }: { line: string; onNode: number; total: number }) {
  const width = total === 0 ? 0 : Math.round((onNode / total) * 100);
  return (
    <Card className="mt-4">
      <p className="text-sm font-semibold uppercase tracking-wide text-moss">Are you in sync?</p>
      <p className="mt-1 font-serif text-2xl leading-snug">{line}</p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full rounded-full bg-moss" style={{ width: `${width}%` }} />
      </div>
    </Card>
  );
}

function Voice({ post }: { post: Post }) {
  return (
    <article className="rounded-3xl border border-line bg-paper p-4">
      {post.isPrivate ? <p className="text-xs font-semibold uppercase tracking-wide text-clay">Only you can read this</p> : null}
      <p className="mt-1 leading-relaxed">{post.text}</p>
      {(post.photoDataUrl || post.photoUrl || post.photoCaption) && (
        <div className="mt-3">
          <PhotoNote src={post.photoDataUrl || post.photoUrl} caption={post.photoCaption} />
        </div>
      )}
      <p className="mt-2 text-xs text-ink/60">
        {post.nickname} · {ago(post.createdAt)}
      </p>
    </article>
  );
}
