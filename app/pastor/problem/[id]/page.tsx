"use client";

import { Button, Flow, Loading, fieldClass } from "@/components/ui";
import { postJson } from "@/lib/client";
import { framingFit } from "@/lib/next-step";
import { churchOf, setPastorWords, useSeedwork } from "@/lib/store";
import type { GapSheet } from "@/lib/types";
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
  const [more, setMore] = useState(false);
  const [facts, setFacts] = useState(false);
  const [wordsOpen, setWordsOpen] = useState(false);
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
      if (!cancel && result) setSheet(result);
    });
    return () => {
      cancel = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node?.id, testimonyKey]);

  if (!app.ready) return <Loading />;
  if (!node || !bucket || !app.profile) {
    return (
      <Flow step={2} back="/pastor/voices">
        <h1 className="font-serif text-4xl">That problem is gone.</h1>
      </Flow>
    );
  }

  const fit = framingFit({
    node,
    nodes: bucket.nodes,
    posts: bucket.posts,
    pastorWords: words || campaign?.pastorWords || "",
  });
  const shown = more ? voices : voices.slice(0, 3);

  return (
    <Flow step={2} back="/pastor/voices">
      <h1 className="font-serif text-4xl leading-tight">{node.title}</h1>
      <p className="mt-4 text-lg">{fit.line}</p>
      <ul className="mt-8 space-y-3">
        {shown.map((post) => (
          <li key={post.id} className="rounded-2xl border border-line bg-paper px-4 py-3 leading-snug">
            {post.text}
          </li>
        ))}
      </ul>
      {voices.length > 3 ? (
        <button type="button" className="mt-3 text-sm font-semibold text-moss" onClick={() => setMore((value) => !value)}>
          {more ? "Show less" : "More voices"}
        </button>
      ) : null}
      <button type="button" className="mt-6 text-left text-sm font-semibold text-moss" onClick={() => setFacts((value) => !value)}>
        {facts ? "Hide what is promised" : "What is promised"}
      </button>
      {facts ? (
        <ul className="mt-3 space-y-2 text-sm leading-snug">
          {(sheet?.promised ?? ["Opening the guide…"]).slice(0, 4).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
      <button type="button" className="mt-4 text-left text-sm font-semibold text-moss" onClick={() => setWordsOpen((value) => !value)}>
        {wordsOpen ? "Hide my words" : "My words"}
      </button>
      {wordsOpen ? (
        <textarea
          className={`${fieldClass} mt-3 min-h-28`}
          value={words}
          onChange={(event) => setWords(event.target.value)}
          onBlur={() => {
            if (campaign) setPastorWords(app.profile!.churchId, campaign.id, words);
          }}
        />
      ) : null}
      <div className="mt-auto pt-8">
        <Link href={`/pastor/problem/${node.id}/campaign`} className="inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-moss font-semibold text-paper">
          Choose a response
        </Link>
      </div>
    </Flow>
  );
}
