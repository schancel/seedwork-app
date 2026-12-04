"use client";

import { useEffect, useRef } from "react";

/**
 * After an in-page state change (a receipt shown, a form opened, a step saved), move focus to
 * the new heading and bring it into view, so a screen reader announces it and a phone at 360 px
 * with large text does not open scrolled past it (round 2, M5 and M8).
 *
 * `key` names the state; whenever it changes to a truthy value the returned ref's element is
 * focused and scrolled to the top of the screen. Nothing happens on the first render, so a page
 * load keeps the browser's own focus. Give the element tabIndex={-1} when it is not a control.
 */
export function useArrivalFocus<E extends HTMLElement = HTMLHeadingElement>(key: unknown) {
  const ref = useRef<E>(null);
  const previous = useRef<unknown>(key);
  useEffect(() => {
    if (Object.is(previous.current, key)) return;
    previous.current = key;
    if (!key) return;
    const element = ref.current;
    if (!element) return;
    element.focus({ preventScroll: true });
    element.scrollIntoView({ block: "start" });
  }, [key]);
  return ref;
}
