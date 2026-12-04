"use client";

import { Button, Flow, Loading, fieldClass } from "@/components/ui";
import { addPost, churchOf, useSeedwork } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NamePage() {
  const router = useRouter();
  const app = useSeedwork();
  const profile = app.profile;
  const bucket = churchOf(app.churches, profile?.churchId);
  const [text, setText] = useState("");

  if (!app.ready) return <Loading />;
  if (!profile || !bucket) {
    return (
      <Flow step={0} back="/pastor">
        <h1 className="font-serif text-4xl">No church yet.</h1>
      </Flow>
    );
  }

  return (
    <Flow step={0} back="/pastor">
      <h1 className="font-serif text-4xl leading-tight">Name a hurt</h1>
      <p className="mt-4 text-lg">One sentence you have already heard.</p>
      <textarea className={`${fieldClass} mt-8 min-h-32`} value={text} onChange={(event) => setText(event.target.value)} />
      <div className="mt-auto pt-8">
        <Button
          className="w-full"
          disabled={!text.trim()}
          onClick={() => {
            addPost(profile.churchId, { text, author: "pastor", isPrivate: false, nickname: profile.displayName });
            router.push("/pastor/voices");
          }}
        >
          Add it
        </Button>
      </div>
    </Flow>
  );
}
