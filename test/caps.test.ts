import { describe, expect, it, vi } from "vitest";
import type { Church, Voice } from "@/lib/domain";
import { buildDemoChurch } from "@/lib/import-history";

/* capVoices writes the overflow to D1; record the rows instead. */
const archived: unknown[][] = [];
vi.mock("@/lib/cf", () => ({
  cf: () => ({
    env: {
      DB: {
        prepare: () => ({ bind: (...args: unknown[]) => args }),
        batch: async (rows: unknown[][]) => {
          archived.push(...rows);
          return [];
        },
      },
    },
    ctx: { waitUntil: () => undefined },
  }),
  secret: () => undefined,
  background: () => undefined,
}));

const { capVoices, MAX_VOICES } = await import("@/lib/store");
const { MAX_HELPERS, MAX_SIGNUPS, OpError, SEED_OPS } = await import("@/lib/seed-ops");

const NOW = Date.UTC(2026, 11, 4);

function voices(n: number): Voice[] {
  return Array.from({ length: n }, (_, i) => ({ id: `v-${i}`, text: `voice ${i}`, topicId: "water", createdAt: NOW - i * 1000 }));
}

function church(): Church {
  return buildDemoChurch(NOW);
}

describe("voice cap", () => {
  it("keeps the newest voices in the doc and archives the rest", async () => {
    archived.length = 0;
    const source = church();
    source.voices = voices(MAX_VOICES + 7).reverse();
    await capVoices(source);
    expect(source.voices).toHaveLength(MAX_VOICES);
    expect(source.voices[0].id).toBe("v-0");
    expect(archived).toHaveLength(7);
    expect(archived.map((row) => row[1]).sort()).toEqual(Array.from({ length: 7 }, (_, i) => `v-${MAX_VOICES + i}`).sort());
    expect(archived.every((row) => row[0] === source.id)).toBe(true);
  });

  it("does nothing under the cap", async () => {
    archived.length = 0;
    const source = church();
    source.voices = voices(10);
    await capVoices(source);
    expect(source.voices).toHaveLength(10);
    expect(archived).toHaveLength(0);
  });
});

describe("public op caps", () => {
  it("refuses a helper past the cap with a plain message", () => {
    const source = church();
    const seed = source.seeds[0];
    seed.helpers = Array.from({ length: MAX_HELPERS }, (_, i) => ({ id: `h-${i}`, nickname: "A neighbour", kind: "posted" as const, createdAt: NOW }));
    expect(() => SEED_OPS.join(source, { churchId: source.id, op: "join", seedId: seed.id })).toThrow(OpError);
    try {
      SEED_OPS.join(source, { churchId: source.id, op: "join", seedId: seed.id });
    } catch (error) {
      expect((error as InstanceType<typeof OpError>).status).toBe(409);
      expect((error as Error).message).toMatch(/full|all the helpers/);
    }
    expect(seed.helpers).toHaveLength(MAX_HELPERS);
  });

  it("refuses a task signup past the cap", () => {
    const source = church();
    /* A seed has at most one milestone in progress: take one with none, and give it the test milestone. */
    const seed = source.seeds.find((item) => !item.milestones.some((milestone) => milestone.status === "now"))!;
    seed.milestones.push({ id: "m-test", n: 99, title: "Test", status: "now", tasks: [{ id: "t-test", title: "Test", effort: "easy", goal: 1, unit: "people", done: 0, signups: [] }] });
    const task = seed.milestones.at(-1)!.tasks[0];
    task.signups = Array.from({ length: MAX_SIGNUPS }, (_, i) => ({ id: `in-${i}`, nickname: "A neighbour", at: NOW }));
    expect(() => SEED_OPS.task(source, { churchId: source.id, op: "task", seedId: seed.id, taskId: task.id })).toThrow(OpError);
    expect(task.signups).toHaveLength(MAX_SIGNUPS);
    task.signups.pop();
    SEED_OPS.task(source, { churchId: source.id, op: "task", seedId: seed.id, taskId: task.id, nickname: "Rudo" });
    expect(task.signups).toHaveLength(MAX_SIGNUPS);
  });
});
