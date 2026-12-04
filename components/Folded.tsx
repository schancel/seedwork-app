"use client";

import { useT } from "@/lib/i18n/client";
import { useEffect, useId, useRef, useState, type ElementType } from "react";

/**
 * Long text folded to four lines, with "Show all" opening it in place.
 * The button only appears when the text is really cut. Screen readers get the whole text either way.
 */
export function Folded({ text, as: Tag = "p", className = "" }: { text: string; as?: ElementType; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);
  const t = useT();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    /* Cut only when a real line is hidden, not a pixel of rounding at large text sizes. */
    const measure = () => {
      const line = parseFloat(getComputedStyle(element).lineHeight) || 16;
      setCut(element.scrollHeight - element.clientHeight > line / 2);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text]);

  return (
    <>
      <Tag ref={ref} id={id} className={`${className} whitespace-pre-wrap break-words ${open ? "" : "line-clamp-4"}`}>
        {text}
      </Tag>
      {cut || open ? (
        <button type="button" aria-expanded={open} aria-controls={id} className="tap mt-1 text-sm font-semibold text-leaf" onClick={() => setOpen(!open)}>
          {open ? t("common.showLess") : t("common.showAll")}
        </button>
      ) : null}
    </>
  );
}
