"use client";

import { useI18n } from "@/lib/i18n/client";
import { verseReference, VERSES, type VerseId } from "@/lib/scripture";

/**
 * One short verse, quiet: small, italic, muted, centred. At most one per screen, and placed
 * below the screen's main action so it never pushes that action down at 375px.
 * The verse is KJV English on every language (never machine-translated); only the reference
 * follows the reader's language. See lib/scripture.ts.
 */
export function Scripture({ id, className = "mt-10" }: { id: VerseId; className?: string }) {
  const { locale, t } = useI18n();
  const verse = VERSES[id];
  return (
    <figure className={`${className} mx-auto max-w-md px-2 text-center text-sm leading-snug text-ink/60`} data-scripture={id}>
      <blockquote lang="en" className="italic">
        “{verse.kjv}”
      </blockquote>
      {/* In sn and nd the KJV text stays English on purpose (never machine-translated scripture); the caption says so. */}
      <figcaption className="mt-1">
        {verseReference(id, locale)}
        {locale === "en" ? null : ` ${t("scripture.inEnglish")}`}
      </figcaption>
    </figure>
  );
}
