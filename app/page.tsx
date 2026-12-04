"use client";

import { Logo } from "@/components/Logo";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT } from "@/lib/i18n/client";

export default function EnterPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const t = useT();

  function open() {
    const raw = code.trim();
    const match = raw.match(/\/c\/([^/?#]+)/);
    const id = (match?.[1] || raw).replace(/\s+/g, "").toLowerCase();
    if (id) router.push(`/c/${id}`);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5">
      <Logo size={48} />
      <h1 className="mt-8 text-4xl font-semibold tracking-tight">{t("enter.title")}</h1>
      <p className="mt-3 text-lg">{t("enter.line")}</p>
      <input
        className="mt-8 w-full rounded-2xl border border-line bg-white px-4 py-4 text-lg"
        value={code}
        placeholder="hills"
        aria-label={t("enter.title")}
        onChange={(event) => setCode(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") open();
        }}
      />
      <button type="button" className="mt-4 min-h-14 rounded-full bg-leaf text-lg font-semibold text-white" onClick={open}>
        {t("enter.open")}
      </button>
      <Link href="/pastor" className="tap mt-8 text-sm font-semibold text-leaf">
        {t("enter.steward")}
      </Link>
    </main>
  );
}
