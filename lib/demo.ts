import { secret } from "./cf";
import { DEMO_CHURCH_ID } from "./store";

/**
 * The shared demo: its sign-in codes are printed on the sign-in pages (SHOW_DEMO_CREDENTIALS=1),
 * so many people use one session at once. Anything that would lock the others out, or publish
 * in the church's name, is refused for it.
 */
export function sharedDemo(): boolean {
  return secret("SHOW_DEMO_CREDENTIALS") === "1";
}

export function isSharedDemoChurch(churchId: string): boolean {
  return sharedDemo() && churchId === DEMO_CHURCH_ID;
}

export function isSharedDemoMentor(mentorId: string): boolean {
  return sharedDemo() && mentorId === (secret("DEMO_MENTOR_ID") || "demo-mentor");
}

export const DEMO_LOCKED = "Not in the shared demo: everyone uses these codes at once.";
