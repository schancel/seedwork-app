"use client";

import { useT } from "@/lib/i18n/client";

/** Shown while a page waits for the church on slow data, so the screen is never blank. */
export function Loading() {
  const t = useT();
  return (
    <main className="mx-auto min-h-[40vh] max-w-[45rem] px-6 py-10" aria-busy="true">
      <p className="text-lg text-ink/70" role="status">
        {t("common.loading")}
      </p>
    </main>
  );
}
