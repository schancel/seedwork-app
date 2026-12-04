"use client";

import { Button, Flow, fieldClass } from "@/components/ui";
import { restoreChurch } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RestorePage() {
  const router = useRouter();
  const [phrase, setPhrase] = useState("");
  const [churchName, setChurchName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");

  return (
    <Flow step={0} back="/">
      <h1 className="font-serif text-4xl leading-tight">Bring a church back</h1>
      <p className="mt-4 text-lg">Paste the 12 words.</p>
      <div className="mt-8 grid gap-3">
        <textarea className={`${fieldClass} min-h-24`} value={phrase} onChange={(event) => setPhrase(event.target.value)} />
        <input className={fieldClass} placeholder="Church name" value={churchName} onChange={(event) => setChurchName(event.target.value)} />
        <input className={fieldClass} placeholder="Your name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
        <label className="text-sm font-semibold text-moss">
          Or choose a backup file
          <input
            className="sr-only"
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              void file.text().then((text) => {
                const data = JSON.parse(text) as { phrase?: string; churchName?: string; displayName?: string };
                if (data.phrase) setPhrase(data.phrase);
                if (data.churchName) setChurchName(data.churchName);
                if (data.displayName) setDisplayName(data.displayName);
              }).catch(() => setError("That file could not be read."));
            }}
          />
        </label>
      </div>
      {error ? <p className="mt-3 text-sm text-clay">{error}</p> : null}
      <div className="mt-auto pt-8">
        <Button
          className="w-full"
          onClick={() => {
            void restoreChurch(phrase, churchName, displayName).then((profile) => {
              if (!profile) {
                setError("Those words were not recognised.");
                return;
              }
              router.push("/pastor");
            });
          }}
        >
          Restore
        </Button>
      </div>
    </Flow>
  );
}
