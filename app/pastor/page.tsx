"use client";

import { Banner, Button, Card, Field, Loading, PastorBar, PhotoNote, Shell, Stepper, fieldClass } from "@/components/ui";
import { ago, issueColor, whatsAppLink } from "@/lib/format";
import { postJson } from "@/lib/client";
import type { ClassGuess } from "@/lib/fallback";
import { yourNextStep, type Offer } from "@/lib/next-step";
import { addPost, applyClassification, broadcastPost, chooseTactic, churchOf, exitDemo, setFocusStep, syncChurch, useSeedwork } from "@/lib/store";
import type { Post } from "@/lib/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";

export default function PastorHome() {
  const router = useRouter();
  const app = useSeedwork();
  const profile = app.profile;
  const bucket = churchOf(app.churches, profile?.churchId);
  const [origin, setOrigin] = useState("");
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const [hurt, setHurt] = useState("");
  const [openForm, setOpenForm] = useState(false);

  useEffect(() => {
    if (!app.ready || !profile) return;
    setOrigin(window.location.origin);
    void syncChurch(profile.churchId);
  }, [app.ready, profile]);

  const shareUrl = profile && origin ? `${origin}/c/${profile.churchId}` : "";

  useEffect(() => {
    if (!shareUrl) return;
    let cancel = false;
    void QRCode.toDataURL(shareUrl, { margin: 1, width: 320, color: { dark: "#1A2E24", light: "#FFFBF4" } }).then((url) => {
      if (!cancel) setQr(url);
    });
    return () => {
      cancel = true;
    };
  }, [shareUrl]);

  const ranked = useMemo(() => {
    if (!bucket) return [];
    return [...bucket.nodes]
      .map((node) => {
        const voices = bucket.posts.filter((post) => post.nodeId === node.id);
        const latest = [...voices].sort((a, b) => b.createdAt - a.createdAt)[0];
        return { node, voices, latest };
      })
      .sort((a, b) => b.voices.length - a.voices.length || b.node.createdAt - a.node.createdAt);
  }, [bucket]);

  if (!app.ready) return <Loading />;
  if (!profile || !bucket) {
    return (
      <Shell>
        <h1 className="font-serif text-3xl">No church on this phone yet</h1>
        <Button className="mt-6" onClick={() => router.push("/start")}>
          Start my church
        </Button>
      </Shell>
    );
  }

  async function propose() {
    const text = hurt.trim();
    if (!text || !profile) return;
    const post = addPost(profile.churchId, { text, author: "pastor", isPrivate: false, nickname: profile.displayName });
    setHurt("");
    setOpenForm(false);
    void refine(profile.churchId, post, bucket?.nodes.map((node) => ({ id: node.id, title: node.title, issueId: node.issueId })) ?? []);
    void broadcastPost(profile.churchId, post.id, true);
  }

  return (
    <Shell wide>
      <div className="mx-auto max-w-3xl space-y-4">
        <Stepper current={0} />
        {app.mode === "demo" ? (
          <Banner>
            Demo church: Hope Chapel, Glen View. Nothing here is sent onward.{" "}
            <button type="button" className="font-semibold underline" onClick={() => { exitDemo(); router.push("/"); }}>
              Leave the demo
            </button>
          </Banner>
        ) : null}
        {app.mode !== "demo" && app.relayNote ? <Banner>{app.relayNote}</Banner> : null}
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-moss">Name the hurt</p>
          <h1 className="font-serif text-4xl leading-tight">{bucket.churchName}</h1>
          <p className="text-ink/70">{bucket.pastorName}</p>
        </div>
        <NextStepCard
          churchId={profile.churchId}
          bucket={bucket}
          onPick={(offer) => {
            setFocusStep(profile.churchId, offer.id);
            if (offer.tacticId) {
              const nodeId = bucket.campaigns.find((item) => item.status === "active")?.nodeId ?? ranked[0]?.node.id;
              if (nodeId) chooseTactic(profile.churchId, nodeId, offer.tacticId);
            }
            if (offer.href === "#share") {
              document.getElementById("share")?.scrollIntoView({ behavior: "smooth", block: "start" });
              return;
            }
            if (offer.href === "#name") {
              setOpenForm(true);
              document.getElementById("name")?.scrollIntoView({ behavior: "smooth", block: "center" });
              return;
            }
            router.push(offer.href);
          }}
        />

        <div className="grid gap-4 md:grid-cols-[1.4fr_0.8fr]">
          <div className="space-y-3">
            <div className="flex items-end justify-between gap-3">
              <h2 className="font-serif text-2xl">What your people are naming</h2>
              <Link href="/pastor/map" className="text-sm font-semibold text-moss underline">
                Open the map
              </Link>
            </div>
            {ranked.length === 0 ? (
              <Card>
                <p>When someone shares a photo or a sentence, it will gather here.</p>
              </Card>
            ) : (
              ranked.map(({ node, voices, latest }) => {
                const color = issueColor(node.issueId ?? node.id);
                const onlyYou = voices.filter((post) => post.isPrivate).length;
                return (
                  <Link key={node.id} href={`/pastor/problem/${node.id}`} className="block rounded-3xl border border-line bg-paper p-4 shadow-card">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-serif text-2xl leading-tight">{node.title}</h3>
                      <span className="rounded-full px-3 py-1 text-sm font-semibold" style={{ background: color.soft, color: color.ink }}>
                        {voices.length}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-ink/70">{node.summary}</p>
                    {latest ? <Quote post={latest} /> : null}
                    {onlyYou ? <p className="mt-2 text-xs font-semibold text-clay">{onlyYou} shared only with you</p> : null}
                  </Link>
                );
              })
            )}
            <Button id="name" variant="quiet" onClick={() => setOpenForm((value) => !value)}>
              Name a problem myself
            </Button>
            {openForm ? (
              <Card className="space-y-3">
                <Field label="What are people living with?" hint="One honest sentence is enough.">
                  <textarea className={`${fieldClass} min-h-28`} value={hurt} onChange={(event) => setHurt(event.target.value)} />
                </Field>
                <Button onClick={() => void propose()}>Add it to the list</Button>
              </Card>
            ) : null}
          </div>

          <Card id="share">
            <p className="text-sm font-semibold uppercase tracking-wide text-moss">Share with your people</p>
            <h2 className="mt-1 font-serif text-2xl">A link they can open in a minute</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/75">No download. No account. They can send a photo, a thought, or a private note.</p>
            {qr ? (
              // QR is a data URL generated on this phone.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="QR code for the church listening page" className="mx-auto mt-4 w-48 rounded-2xl border border-line" />
            ) : null}
            <p className="mt-3 break-all text-xs text-ink/60">{shareUrl}</p>
            <div className="mt-3 grid gap-2">
              <Button
                variant="quiet"
                onClick={() => {
                  void navigator.clipboard.writeText(shareUrl).then(() => {
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1500);
                  });
                }}
              >
                {copied ? "Copied" : "Copy link"}
              </Button>
              <a
                className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-[#128C7E] px-4 py-3 text-center font-semibold text-white"
                href={whatsAppLink(`Our church is listening. If something in our neighbourhood is hurting, you can share it without your name: ${shareUrl}`)}
              >
                Share to WhatsApp
              </a>
            </div>
          </Card>
        </div>
        <PastorBar current="home" />
      </div>
    </Shell>
  );
}

function NextStepCard({
  churchId,
  bucket,
  onPick,
}: {
  churchId: string;
  bucket: NonNullable<ReturnType<typeof churchOf>>;
  onPick: (offer: Offer) => void;
}) {
  const suggestion = yourNextStep(bucket, churchId);
  const picked = bucket.focusStepId;
  return (
    <Card className="border-moss/30 bg-[#eef5ee]">
      <p className="text-sm font-semibold uppercase tracking-wide text-moss">Your next step</p>
      <h2 className="mt-1 font-serif text-3xl leading-tight">{suggestion.now.title}</h2>
      <p className="mt-2 leading-relaxed">{suggestion.now.why}</p>
      <Button className="mt-4" onClick={() => onPick(suggestion.now)}>
        {picked === suggestion.now.id ? "This is the one" : "I'll do this"}
      </Button>
      <p className="mt-4 text-sm font-semibold">Two other ways to use this week. Not a plan. You pick one.</p>
      <div className="mt-2 grid gap-2">
        {suggestion.alternatives.map((offer) => (
          <button
            key={offer.id}
            type="button"
            onClick={() => onPick(offer)}
            className={`rounded-2xl border bg-paper px-3 py-3 text-left ${picked === offer.id ? "border-moss" : "border-line"}`}
          >
            <span className="block font-semibold">{offer.title}</span>
            <span className="mt-1 block text-sm text-ink/70">{offer.why}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}

function Quote({ post }: { post: Post }) {
  return (
    <figure className="mt-3 border-l-2 border-moss/40 pl-3">
      <blockquote className="text-sm leading-relaxed">“{post.text.length > 140 ? `${post.text.slice(0, 140)}…` : post.text}”</blockquote>
      <figcaption className="mt-1 text-xs text-ink/60">
        {post.nickname} · {ago(post.createdAt)}
        {post.photoCaption || post.photoUrl || post.photoDataUrl ? " · photo" : ""}
      </figcaption>
      {post.photoDataUrl || post.photoUrl ? <div className="mt-2"><PhotoNote src={post.photoDataUrl || post.photoUrl} caption={post.photoCaption} /></div> : null}
    </figure>
  );
}

async function refine(churchId: string, post: Post, nodes: { id: string; title: string; issueId?: string }[]) {
  const result = await postJson<ClassGuess & { source?: string }>("/api/classify", { text: post.text, nodes });
  if (!result?.nodeId) return;
  applyClassification(churchId, post.id, result);
}
