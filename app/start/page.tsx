"use client";

import { Button, Flow, fieldClass } from "@/components/ui";
import { createChurch } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Profile } from "@/lib/types";

export default function StartPage() {
  const router = useRouter();
  const [churchName, setChurchName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");

  function download() {
    if (!profile) return;
    const blob = new Blob([JSON.stringify({ seedwork: 1, churchName: profile.churchName, displayName: profile.displayName, phrase: profile.mnemonic }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "seedwork-church-backup.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  if (profile) {
    return (
      <Flow step={0} back="/">
        <h1 className="font-serif text-4xl leading-tight">Save these 12 words.</h1>
        <p className="mt-4 text-lg">Anyone with them can speak as the church.</p>
        <p className="mt-8 font-serif text-2xl leading-snug">{profile.mnemonic}</p>
        <div className="mt-auto space-y-3 pt-8">
          <button type="button" className="text-sm font-semibold text-moss" onClick={download}>
            Download a file
          </button>
          <Button className="w-full" onClick={() => router.push("/pastor")}>
            I saved them
          </Button>
        </div>
      </Flow>
    );
  }

  return (
    <Flow step={0} back="/">
      <h1 className="font-serif text-4xl leading-tight">Start my church</h1>
      <p className="mt-4 text-lg">This stays on your phone.</p>
      <div className="mt-8 grid gap-3">
        <input className={fieldClass} placeholder="Church name" value={churchName} onChange={(event) => setChurchName(event.target.value)} />
        <input className={fieldClass} placeholder="Your name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
      </div>
      {error ? <p className="mt-3 text-sm text-clay">{error}</p> : null}
      <div className="mt-auto pt-8">
        <Button
          className="w-full"
          onClick={() => {
            if (!churchName.trim() || !displayName.trim()) {
              setError("Add both names.");
              return;
            }
            void createChurch(churchName, displayName).then(setProfile).catch(() => setError("Try again."));
          }}
        >
          Create my church
        </Button>
      </div>
    </Flow>
  );
}
