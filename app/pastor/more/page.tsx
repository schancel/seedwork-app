"use client";

import { MORE_PAGES, PastorFrame } from "@/components/PastorFrame";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";

/** On a phone the header keeps four links. Everything else is one tap away here, as a page. */
export default function MorePage() {
  const t = useT();
  return (
    <PastorFrame>
      {() => (
        <main className="mx-auto max-w-3xl px-5 pb-16 md:px-8">
          <h1 className="mt-4 text-5xl font-semibold tracking-tight">{t("pastor.more.title")}</h1>
          <ul className="mt-8 grid gap-3">
            {MORE_PAGES.map((page) => (
              <li key={page.href}>
                <Link href={page.href} className="block min-h-14 rounded-3xl bg-white px-5 py-4 shadow-card">
                  <span className="block text-xl font-semibold text-leaf">{t(page.label)}</span>
                  <span className="mt-1 block text-base text-ink/80">{t(page.line)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </main>
      )}
    </PastorFrame>
  );
}
