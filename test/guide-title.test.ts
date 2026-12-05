import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildDemoChurch } from "@/lib/import-history";
import { guidePlaces, guideTitleProblem } from "@/lib/mentor";

/*
 * Round 2, H2: the shared-guide title was pre-filled with the question, beside a line promising the
 * question stays out. The guard is on the server: whatever the form sends, a title that quotes the
 * question or names a place is refused with 400, and nothing is shared.
 */

const QUESTION = "The councillor promised the sewer would be fixed by Friday in Budiriro. What should we do next?";
const shared: { id: string; title: string; body?: string }[] = [];
const CLEAN_ANSWER = "Write down the date he promised and ask again on Monday.";
let answer = CLEAN_ANSWER;

vi.mock("@/lib/cf", () => ({ cf: () => ({ env: {} }), secret: () => undefined, background: () => undefined }));
vi.mock("@/lib/auth", () => ({ mentorOf: async () => ({ id: "m-1", name: "Ruth" }) }));
vi.mock("@/lib/store", () => ({ loadChurch: async () => buildDemoChurch(Date.UTC(2026, 11, 4)) }));
vi.mock("@/lib/demo", () => ({ churchScope: async () => ({ demoSession: null }) }));
vi.mock("@/lib/mentor-store", () => ({
  mentorQuestion: async () => ({
    id: "q-1",
    churchId: "hills",
    seedId: "s-1",
    mentorId: "m-1",
    body: QUESTION,
    context: { seed: "Sewer", harvestGoal: "", milestone: "", notes: [] },
    status: "answered",
    answer,
    keep: true,
    shared: false,
    createdAt: 1,
    answeredAt: 2,
    editedAt: null,
  }),
  shareLesson: async (id: string, lesson: { title: string; body: string }) => {
    shared.push({ id, title: lesson.title, ...(lesson.body === CLEAN_ANSWER ? {} : { body: lesson.body }) });
  },
  answerQuestion: async () => undefined,
  keepAnswer: async () => undefined,
  withdrawLesson: async () => undefined,
}));

const { POST } = await import("@/app/api/mentor/questions/[id]/route");

function share(title: string) {
  const request = new Request("http://localhost/api/mentor/questions/q-1", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op: "share", title }),
  });
  return POST(request, { params: Promise.resolve({ id: "q-1" }) });
}

describe("shared-guide title (route)", () => {
  beforeEach(() => {
    shared.length = 0;
    answer = CLEAN_ANSWER;
  });

  it("round 4, H2: refuses an answer body that blames or names a party, even under a clean title", async () => {
    for (const body of ["The council officials stole the ambulance money. Call the newspaper and name the ZANU-PF councillor.", "It is corrupt from top to bottom."]) {
      answer = body;
      const response = await share("Night transfers without a car");
      expect(response.status, body).toBe(400);
      expect(((await response.json()) as { code: string }).code, body).toBe("publicBlame");
    }
    expect(shared).toEqual([]);
  });

  it("refuses a title that repeats four or more words of the question", async () => {
    const response = await share("Promised the sewer would be fixed");
    expect(response.status).toBe(400);
    expect(((await response.json()) as { code: string }).code).toBe("titleQuotes");
    expect(shared).toEqual([]);
  });

  it("refuses the whole question pasted in as the title (what the form used to pre-fill)", async () => {
    const response = await share(QUESTION.slice(0, 80));
    expect(response.status).toBe(400);
    expect(shared).toEqual([]);
  });

  it("refuses a title naming a known place", async () => {
    const response = await share("Chasing a late repair in Mabvuku");
    expect(response.status).toBe(400);
    expect(((await response.json()) as { code: string }).code).toBe("titlePlace");
    expect(shared).toEqual([]);
  });

  it("refuses blame and party names through the one public-text gate (round 3, A)", async () => {
    for (const title of ["When officials steal the money", "Dealing with ZANU-PF", "Corrupt clerks"]) {
      const response = await share(title);
      expect(response.status, title).toBe(400);
      expect(((await response.json()) as { code: string }).code, title).toBe("publicBlame");
    }
    expect(shared).toEqual([]);
  });

  it("shares a title in the mentor's own words", async () => {
    const response = await share("Hold an official to a promised date");
    expect(response.status).toBe(200);
    expect(shared).toEqual([{ id: "q-1", title: "Hold an official to a promised date" }]);
  });
});

describe("guideTitleProblem", () => {
  const places = guidePlaces(buildDemoChurch(Date.UTC(2026, 11, 4)));

  it("allows three words in a row from the question, not four", () => {
    expect(guideTitleProblem("The sewer would", QUESTION, places)).toBeNull();
    expect(guideTitleProblem("the SEWER would, be", QUESTION, places)).toBe("titleQuotes");
  });

  it("knows the demo church's places and the suburbs the app knows, as whole words", () => {
    for (const place of ["Budiriro", "Glen View", "Highfield", "Harare"]) expect(guideTitleProblem(`Water in ${place}`, "", places)).toBe("titlePlace");
    expect(guideTitleProblem("Waterfalls of paperwork", "", ["Water"])).toBeNull();
  });
});
