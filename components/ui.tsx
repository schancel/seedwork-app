import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Logo } from "./Logo";
import { STEPS } from "@/lib/types";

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
  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:m-2 focus:inline-block focus:rounded-xl focus:bg-paper focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4">
        <Link href="/" className="rounded-2xl" aria-label="Seedwork home">
          <Logo />
        </Link>
        <div>
          <div className="font-serif text-xl leading-none">Seedwork</div>
          <div className="text-sm text-ink/70">One church. Real change.</div>
        </div>
      </header>
      <main id="main" className={`mx-auto px-4 pb-20 ${wide ? "max-w-5xl" : "max-w-xl"}`}>
        {children}
      </main>
    </div>
  );
}

export function Stepper({ current }: { current: number }) {
  return (
    <ol className="flex gap-2 overflow-x-auto pb-1" aria-label="The six movements">
      {STEPS.map((step, index) => {
        const on = index === current;
        return (
          <li
            key={step}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${on ? "bg-moss text-paper" : "bg-paper text-ink/70 border border-line"}`}
            aria-current={on ? "step" : undefined}
          >
            {index + 1}. {step}
          </li>
        );
      })}
    </ol>
  );
}

export function PhotoNote({ caption, src }: { caption?: string; src?: string }) {
  if (src) {
    return (
      // Congregant photos are local or from a media host; next/image would need remote patterns.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={caption || "Photo shared with the church"} className="max-h-64 w-full rounded-2xl object-cover" />
    );
  }
  if (!caption) return null;
  return (
    <div className="rounded-2xl bg-gradient-to-br from-[#f3e4c4] to-[#d7e6d4] p-4" role="img" aria-label={caption}>
      <div className="text-xs font-semibold uppercase tracking-wide text-moss">Photo shared</div>
      <div className="mt-1 font-serif text-lg leading-snug">{caption}</div>
    </div>
  );
}

export function Loading({ label = "Opening Seedwork" }: { label?: string }) {
  return (
    <Shell>
      <div className="flex items-center gap-3 py-16 text-ink/70">
        <Logo size={36} />
        <p>{label}…</p>
      </div>
    </Shell>
  );
}

export function PastorBar({ current }: { current: "home" | "map" | "campaigns" }) {
  const items = [
    ["home", "/pastor", "Listen"],
    ["map", "/pastor/map", "Map"],
    ["campaigns", "/pastor/campaigns", "Responses"],
  ] as const;
  return (
    <nav
      className="fixed bottom-3 left-1/2 z-10 flex w-[min(36rem,calc(100%-1.5rem))] -translate-x-1/2 gap-2 rounded-full border border-line bg-paper/95 p-1 shadow-card backdrop-blur md:static md:mx-auto md:mt-8 md:w-full md:max-w-xl md:translate-x-0"
      aria-label="Pastor"
    >
      {items.map(([id, href, label]) => (
        <Link
          key={id}
          href={href}
          className={`min-h-11 flex-1 rounded-full px-3 py-2 text-center text-sm font-semibold ${current === id ? "bg-moss text-paper" : "text-ink"}`}
          aria-current={current === id ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
