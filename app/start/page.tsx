"use client";

import { Button, Card, Field, Shell, fieldClass } from "@/components/ui";
import { createChurch } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Profile } from "@/lib/types";

export default function StartPage() {
  const router = useRouter();
  const [churchName, setChurchName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onCreate() {
    if (!churchName.trim() || !displayName.trim()) {
      setError("Add the church name and the name people know you by.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const created = await createChurch(churchName, displayName);
      setProfile(created);
    } catch {
      setError("The church key could not be made on this phone. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function download() {
    if (!profile) return;
    const blob = new Blob(
      [
        JSON.stringify(
          { seedwork: 1, churchName: profile.churchName, displayName: profile.displayName, phrase: profile.mnemonic },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "seedwork-church-backup.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Shell>
      <h1 className="font-serif text-3xl">Start my church</h1>
      {!profile ? (
        <Card className="mt-4 space-y-4">
          <p>This stays on your phone. People who write in do not need an account.</p>
          <Field label="Church name" hint="The name your people already use.">
            <input className={fieldClass} value={churchName} onChange={(event) => setChurchName(event.target.value)} autoComplete="organization" />
          </Field>
          <Field label="Your name" hint="How the congregation knows you.">
            <input className={fieldClass} value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="name" />
          </Field>
          {error ? <p className="text-sm text-clay">{error}</p> : null}
          <Button onClick={() => void onCreate()} disabled={busy}>
            {busy ? "Creating…" : "Create my church key"}
          </Button>
        </Card>
      ) : (
        <Card className="mt-4 space-y-4">
          <h2 className="font-serif text-2xl">Save this phrase</h2>
          <p>
            Your church key lives on this phone. If the phone is lost, these 12 words bring it back. Write them down. Anyone with the phrase can speak as the church.
          </p>
          <p className="rounded-2xl bg-[#f8f1df] p-4 font-serif text-lg leading-relaxed">{profile.mnemonic}</p>
          <Button variant="quiet" onClick={download}>
            Download a backup file
          </Button>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 h-5 w-5" checked={saved} onChange={(event) => setSaved(event.target.checked)} />
            I have written the phrase somewhere safe.
          </label>
          <Button disabled={!saved} onClick={() => router.push("/pastor")}>
            Go to my church
          </Button>
        </Card>
      )}
    </Shell>
  );
}
