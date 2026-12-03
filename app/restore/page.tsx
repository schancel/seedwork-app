"use client";

import { Button, Card, Field, Shell, fieldClass } from "@/components/ui";
import { restoreChurch } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RestorePage() {
  const router = useRouter();
  const [phrase, setPhrase] = useState("");
  const [churchName, setChurchName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text) as { phrase?: string; churchName?: string; displayName?: string };
      if (data.phrase) setPhrase(data.phrase);
      if (data.churchName) setChurchName(data.churchName);
      if (data.displayName) setDisplayName(data.displayName);
      setError("");
    } catch {
      setError("That file could not be read. Paste the 12 words instead.");
    }
  }

  async function onRestore() {
    setBusy(true);
    setError("");
    const profile = await restoreChurch(phrase, churchName, displayName);
    setBusy(false);
    if (!profile) {
      setError("Those words were not recognised. Check the spelling and the number of words.");
      return;
    }
    if (!profile.churchName || !profile.displayName) {
      setError("Add the church name and your name, then restore again.");
      return;
    }
    router.push("/pastor");
  }

  return (
    <Shell>
      <h1 className="font-serif text-3xl">Bring a church back</h1>
      <Card className="mt-4 space-y-4">
        <Field label="Backup file">
          <input
            className="block w-full text-sm"
            type="file"
            accept="application/json,.json"
            onChange={(event) => void onFile(event.target.files?.[0])}
          />
        </Field>
        <Field label="Or the 12 words" hint="Lower case is fine. The order matters.">
          <textarea className={`${fieldClass} min-h-28`} value={phrase} onChange={(event) => setPhrase(event.target.value)} />
        </Field>
        <Field label="Church name">
          <input className={fieldClass} value={churchName} onChange={(event) => setChurchName(event.target.value)} />
        </Field>
        <Field label="Your name">
          <input className={fieldClass} value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
        </Field>
        {error ? <p className="text-sm text-clay">{error}</p> : null}
        <Button disabled={busy} onClick={() => void onRestore()}>
          {busy ? "Restoring…" : "Restore"}
        </Button>
      </Card>
    </Shell>
  );
}
