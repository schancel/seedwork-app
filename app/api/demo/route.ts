import { secret } from "@/lib/cf";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

/**
 * Demo sign-in codes for the shared Hills demo, shown on the sign-in pages so the team
 * can try every role. Off unless SHOW_DEMO_CREDENTIALS is "1". Passphrases come from secrets.
 */
export async function GET() {
  if (secret("SHOW_DEMO_CREDENTIALS") !== "1") return json({ enabled: false });
  const steward = secret("DEMO_STEWARD_PASSPHRASE");
  const mentor = secret("DEMO_MENTOR_PASSPHRASE");
  return json({
    enabled: true,
    steward: steward ? { churchId: "hills", passphrase: steward } : null,
    mentor: mentor ? { mentorId: secret("DEMO_MENTOR_ID") || "demo-mentor", passphrase: mentor } : null,
  });
}
