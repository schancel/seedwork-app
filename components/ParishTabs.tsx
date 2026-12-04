"use client";

import { useT } from "@/lib/i18n/client";
import Link from "next/link";

export function ParishTabs({ churchId, tab }: { churchId: string; tab: "voice" | "garden" }) {
  const t = useT();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white/95 px-4 py-2 backdrop-blur" aria-label={t("tabs.aria")}>
      <div className="mx-auto grid max-w-md grid-cols-2 gap-2">
        <Link
          href={`/c/${churchId}`}
          className={`flex min-h-12 items-center justify-center rounded-full text-sm font-semibold ${tab === "voice" ? "bg-leaf text-white" : "text-ink"}`}
        >
          {t("tabs.voice")}
        </Link>
        <Link
          href={`/c/${churchId}/garden`}
          className={`flex min-h-12 items-center justify-center rounded-full text-sm font-semibold ${tab === "garden" ? "bg-leaf text-white" : "text-ink"}`}
        >
          {t("tabs.garden")}
        </Link>
      </div>
    </nav>
  );
}
