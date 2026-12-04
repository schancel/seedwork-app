"use client";

import { Button, Loading, Shell, fieldClass } from "@/components/ui";
import { shrinkImage } from "@/lib/client";
import { addPost, broadcastPost, churchOf, openChurchLink, syncChurch, useSeedwork } from "@/lib/store";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function CongregantPage() {
  const params = useParams<{ churchId: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const app = useSeedwork();
  const bucket = churchOf(app.churches, churchId);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<string | undefined>();
  const [sent, setSent] = useState(false);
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

  if (!app.ready || !opened) return <Loading />;

  const name = bucket?.churchName || "Your church";

  async function submit() {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    const post = addPost(churchId, { text: body, author: "congregant", isPrivate: false, photoDataUrl: photo });
    await broadcastPost(churchId, post.id, false);
    setSent(true);
    setText("");
    setPhoto(undefined);
    setBusy(false);
  }

  return (
    <Shell>
      <div className="flex min-h-[calc(100dvh-5rem)] flex-col">
        <h1 className="font-serif text-4xl leading-tight">{sent ? "Sent." : name}</h1>
        <p className="mt-4 text-lg">{sent ? "Your name is not on it." : "Say what is hurting."}</p>
        {sent ? (
          <Button className="mt-auto w-full" onClick={() => setSent(false)}>
            Send another
          </Button>
        ) : (
          <>
            <textarea className={`${fieldClass} mt-8 min-h-36 text-lg`} value={text} maxLength={600} onChange={(event) => setText(event.target.value)} />
            <div className="mt-auto grid gap-3 pt-8">
              <label className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border border-line bg-paper font-semibold">
                {photo ? "Photo added" : "Add a photo"}
                <input
                  className="sr-only"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void shrinkImage(file).then(setPhoto);
                  }}
                />
              </label>
              <Button className="w-full" disabled={busy || !text.trim()} onClick={() => void submit()}>
                {busy ? "Sending…" : "Send"}
              </Button>
            </div>
          </>
        )}
      </div>
    </Shell>
  );
}
