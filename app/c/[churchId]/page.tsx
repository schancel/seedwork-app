"use client";

import { Banner, Button, Card, Field, Loading, Shell, fieldClass } from "@/components/ui";
import { postJson, shrinkImage } from "@/lib/client";
import type { ClassGuess } from "@/lib/fallback";
import { addPost, applyClassification, broadcastPost, churchOf, openChurchLink, syncChurch, useSeedwork } from "@/lib/store";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function CongregantPage() {
  const params = useParams<{ churchId: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const app = useSeedwork();
  const bucket = churchOf(app.churches, churchId);
  const [text, setText] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [fileName, setFileName] = useState("");
  const [photo, setPhoto] = useState<string | undefined>();
  const [sent, setSent] = useState<"local" | "relay" | "">("");
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (!app.ready) return;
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

  if (!app.ready || !opened) return <Loading label="Opening the church page" />;

  const name = bucket?.churchName || "this church";
  const isPastor = app.profile?.churchId === churchId && app.role !== "guest";

  async function onPhoto(file: File | undefined) {
    if (!file) {
      setPhoto(undefined);
      setFileName("");
      return;
    }
    setFileName(file.name);
    setPhoto(await shrinkImage(file));
  }

  async function submit() {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    const post = addPost(churchId, {
      text: body,
      author: "congregant",
      isPrivate,
      photoDataUrl: photo,
      photoCaption: fileName ? "A photo from a phone" : undefined,
    });
    const result = await postJson<ClassGuess>("/api/classify", {
      text: body,
      nodes: (bucket?.nodes ?? []).map((node) => ({ id: node.id, title: node.title, issueId: node.issueId })),
    });
    if (result?.nodeId) applyClassification(churchId, post.id, result);
    await broadcastPost(churchId, post.id, false);
    setSent(app.mode === "demo" ? "local" : "relay");
    setText("");
    setPhoto(undefined);
    setFileName("");
    setIsPrivate(false);
    setBusy(false);
  }

  return (
    <Shell>
      <p className="text-sm font-semibold uppercase tracking-wide text-moss">Name the hurt</p>
      <h1 className="font-serif text-4xl leading-tight">{name} is listening</h1>
      <p className="mt-2 leading-relaxed">Share a photo, a thought, or a complaint. Your name is not asked. It takes a few seconds.</p>
      {app.relayNote ? <div className="mt-3"><Banner>{app.relayNote}</Banner></div> : null}

      {sent ? (
        <Card className="mt-4">
          <h2 className="font-serif text-2xl">Sent. Your name is not on it.</h2>
          <p className="mt-2">
            {sent === "local" || app.mode === "demo"
              ? "Saved with this church on this phone."
              : "Shared onward where the connection allowed, and saved on this phone either way."}
          </p>
          <Button className="mt-4" variant="quiet" onClick={() => setSent("")}>
            Share something else
          </Button>
        </Card>
      ) : (
        <Card className="mt-4 space-y-4">
          <Field label="What is hurting?" hint="A sentence is enough.">
            <textarea className={`${fieldClass} min-h-32`} maxLength={600} value={text} onChange={(event) => setText(event.target.value)} />
          </Field>
          <Field label="A photo, if you have one" hint={isPrivate ? "On a private note, the photo stays on this phone." : "Optional."}>
            <input className="block w-full text-sm" type="file" accept="image/*" capture="environment" onChange={(event) => void onPhoto(event.target.files?.[0])} />
            {fileName ? <span className="mt-1 block text-xs text-ink/60">{fileName}</span> : null}
          </Field>
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 h-5 w-5" checked={isPrivate} onChange={(event) => setIsPrivate(event.target.checked)} />
            <span>
              <span className="font-semibold">Only the pastor can read this</span>
              <span className="mt-1 block text-sm text-ink/70">A private testimony. It is locked to the pastor when the connection allows.</span>
            </span>
          </label>
          <Button disabled={busy || !text.trim()} onClick={() => void submit()}>
            {busy ? "Sending…" : "Send without my name"}
          </Button>
        </Card>
      )}

      {isPastor ? (
        <p className="mt-6 text-sm">
          <Link href="/pastor" className="font-semibold text-moss underline">
            Back to the church desk
          </Link>
        </p>
      ) : null}
      {bucket?.campaigns.some((item) => item.status === "active") ? (
        <div className="mt-6">
          <h2 className="font-serif text-xl">Already in motion</h2>
          <ul className="mt-2 space-y-2">
            {bucket.campaigns
              .filter((item) => item.status === "active")
              .map((item) => (
                <li key={item.id}>
                  <Link className="font-semibold text-moss underline" href={`/c/${churchId}/act/${item.id}`}>
                    See the public update
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      ) : null}
    </Shell>
  );
}
