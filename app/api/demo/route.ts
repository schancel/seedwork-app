import { secret } from "@/lib/cf";
import { isSharedDemoChurch } from "@/lib/demo";
import { json } from "@/lib/http";
import { activeLinks } from "@/lib/mentor-store";
import { DEMO_CHURCH_ID } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Demo sign-in codes, shown on the sign-in pages so the team can try every role. Only for the
 * shared demo church (Hills): off unless SHOW_DEMO_CREDENTIALS is "1", never for any other church
 * (`?church=` names the church the page is about, when it knows), and the mentor codes only while
 * the demo mentor is linked to no church but the demo one. Passphrases come from secrets.
 */
export async function GET(request: Request) {
  const asked = new URL(request.url).searchParams.get("church");
  if (!isSharedDemoChurch(DEMO_CHURCH_ID) || (asked && asked !== DEMO_CHURCH_ID)) return json({ enabled: false });
  const steward = secret("DEMO_STEWARD_PASSPHRASE");
  const mentorPass = secret("DEMO_MENTOR_PASSPHRASE");
  const mentorId = secret("DEMO_MENTOR_ID") || "demo-mentor";
  const links = mentorPass ? await activeLinks(mentorId).catch(() => null) : null;
  const mentorOnlyDemo = links !== null && links.every((link) => link.churchId === DEMO_CHURCH_ID);
  return json({
    enabled: true,
    church: DEMO_CHURCH_ID,
    steward: steward ? { churchId: DEMO_CHURCH_ID, passphrase: steward } : null,
    mentor: mentorPass && mentorOnlyDemo ? { mentorId, passphrase: mentorPass } : null,
  });
}
