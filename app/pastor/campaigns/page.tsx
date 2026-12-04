"use client";

import { Flow } from "@/components/ui";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function CampaignsPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/pastor");
  }, [router]);
  return (
    <Flow step={3} back="/pastor">
      <h1 className="font-serif text-4xl">Back to your next step.</h1>
    </Flow>
  );
}
