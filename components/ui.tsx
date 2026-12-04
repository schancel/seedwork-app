"use client";

import { useT } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Logo } from "./Logo";

const SHORT: MessageKey[] = ["steps.hurt", "steps.map", "steps.gap", "steps.choose", "steps.act", "steps.record"];

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "quiet" | "clay" | "ghost" }) {
  const styles = {
    primary: "bg-moss text-paper hover:bg-leaf",
    quiet: "bg-paper text-ink border border-line hover:border-moss",
    clay: "bg-clay text-paper hover:opacity-95",
    ghost: "bg-transparent text-moss underline-offset-4 hover:underline px-0",
  }[variant];
  return (
    <button
      type={type}
      {...props}
      className={`inline-flex min-h-12 items-center justify-center rounded-2xl px-4 py-3 text-base font-semibold disabled:opacity-50 ${styles} ${className}`}
    />
  );
}

export function Card({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`rounded-3xl border border-line bg-paper p-4 shadow-card sm:p-5 ${className}`}>
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">{label}</span>
      {hint ? <span className="mb-2 block text-sm text-ink/70">{hint}</span> : null}
      {children}
    </label>
  );
}

export const fieldClass =
  "w-full rounded-2xl border border-line bg-white px-3 py-3 text-base text-ink placeholder:text-ink/40";

export function Banner({ children, tone = "info", className = "" }: { children: ReactNode; tone?: "info" | "good"; className?: string }) {
  const toneClass = tone === "good" ? "border-moss/30 bg-[#e7f3ea]" : "border-gold/50 bg-[#f8f1df]";
  return <div className={`rounded-2xl border px-4 py-3 text-sm leading-relaxed ${toneClass} ${className}`}>{children}</div>;
}

export function Shell({
  children,
  wide = false,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  const t = useT();
  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:m-2 focus:inline-block focus:rounded-xl focus:bg-paper focus:px-3 focus:py-2">
        {t("common.skipToContent")}
      </a>
      <header className="mx-auto flex max-w-xl items-center gap-3 px-5 py-4">
        <Link href="/" className="rounded-2xl" aria-label={t("common.homeAria")}>
          <Logo size={36} />
        </Link>
        <div className="font-serif text-xl leading-none">Seedwork</div>
      </header>
      <main id="main" className={`mx-auto px-4 pb-20 ${wide ? "max-w-5xl" : "max-w-xl"}`}>
        {children}
      </main>
    </div>
  );
}

export function StepDots({ current }: { current: number }) {
  const t = useT();
  return (
    <div className="min-w-0 flex-1">
      <ol className="flex gap-1.5" aria-label={t("steps.aria")}>
        {SHORT.map((label, index) => (
          <li
            key={label}
            aria-current={index === current ? "step" : undefined}
            className={`h-2 flex-1 rounded-full ${index === current ? "bg-moss" : index < current ? "bg-moss/40" : "bg-line"}`}
          >
            <span className="sr-only">{t(label)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-1 text-center text-xs font-semibold text-moss">{t(SHORT[current])}</p>
    </div>
  );
}

export function Flow({
  step,
  back,
  children,
}: {
  step: number;
  back?: string;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:m-2 focus:inline-block focus:rounded-xl focus:bg-paper focus:px-3 focus:py-2">
        {t("common.skipToContent")}
      </a>
      <header className="mx-auto flex max-w-md items-center gap-3 px-5 pt-4">
        {back ? (
          <Link href={back} className="min-h-11 shrink-0 text-sm font-semibold text-moss">
            {t("common.back")}
          </Link>
        ) : (
          <Link href="/" aria-label={t("common.homeAria")} className="shrink-0">
            <Logo size={32} />
          </Link>
        )}
        <StepDots current={step} />
      </header>
      <main id="main" className="mx-auto flex min-h-[calc(100dvh-4.5rem)] max-w-md flex-col px-5 pb-8 pt-8">
        {children}
      </main>
    </div>
  );
}

export function PhotoNote({ caption, src }: { caption?: string; src?: string }) {
  const t = useT();
  if (src) {
    return (
      // Congregant photos are local or from a media host; next/image would need remote patterns.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={caption || t("common.photoAlt")} className="max-h-64 w-full rounded-2xl object-cover" />
    );
  }
  if (!caption) return null;
  return (
    <div className="rounded-2xl bg-gradient-to-br from-[#f3e4c4] to-[#d7e6d4] p-4" role="img" aria-label={caption}>
      <div className="text-xs font-semibold uppercase tracking-wide text-moss">{t("common.photoShared")}</div>
      <div className="mt-1 font-serif text-lg leading-snug">{caption}</div>
    </div>
  );
}

export function Loading({ label }: { label?: string }) {
  const t = useT();
  return (
    <Shell>
      <div className="flex items-center gap-3 py-16 text-ink/70">
        <Logo size={36} />
        <p>{label ?? t("common.opening")}…</p>
      </div>
    </Shell>
  );
}

