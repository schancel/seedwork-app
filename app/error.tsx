"use client";

import { Button, Shell } from "@/components/ui";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <Shell>
      <h1 className="font-serif text-3xl">Something stumbled</h1>
      <p className="mt-2 text-ink/80">What you already saved on this phone is still there.</p>
      <Button className="mt-6" onClick={() => reset()}>
        Try again
      </Button>
    </Shell>
  );
}
