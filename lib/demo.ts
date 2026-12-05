import { stewardSession } from "./auth";
import { secret } from "./cf";
import { BASE_SCOPE, DEMO_CHURCH_ID, type ChurchScope } from "./store";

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

/**
 * Which copy of a church this request reads and writes (round 4, C). In the shared demo, a demo pastor
 * session has its own copy, made on its first write; its plants, renames, goals, notes, joins, causes
 * and voices stay there. Anyone else (an anonymous visitor, a mentor, another session) reads the demo
 * as built. Every route passes this to loadChurch and mutateChurch.
 */
export async function churchScope(request: Request): Promise<ChurchScope> {
  if (!sharedDemo()) return BASE_SCOPE;
  const session = await stewardSession(request);
  return session?.churchId === DEMO_CHURCH_ID ? { demoSession: session.sessionId } : BASE_SCOPE;
}
