"use client";

import { Button, Shell } from "@/components/ui";
import { useT } from "@/lib/i18n/client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  const t = useT();
  return (
    <Shell>
      <h1 className="font-serif text-3xl">{t("error.title")}</h1>
      <p className="mt-2 text-ink/80">{t("error.line")}</p>
      <Button className="mt-6" onClick={() => reset()}>
        {t("common.tryAgain")}
      </Button>
    </Shell>
  );
}
