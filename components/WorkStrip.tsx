"use client";

import { useT } from "@/lib/i18n/client";

export function WorkStrip({ neighbours, steward, prominent = false }: { neighbours: number; steward: number; prominent?: boolean }) {
  const t = useT();
  return (
    <p className={prominent ? "text-base font-medium text-ink/80" : "text-sm font-medium text-ink/70"}>
      {t("work.strip", { neighbours, steward })}
    </p>
  );
}
