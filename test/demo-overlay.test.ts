import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildDemoChurch, HISTORY_STAMP } from "@/lib/import-history";

/*
 * Round 4, C: a demo pastor session's writes go to its own copy of the demo (row `hills#<session>`).
 * A small in-memory D1 stands in for the binding, and every statement that changes a row is logged,
 * so these tests can say that the demo row itself is never written from a session.
 */

type Row = { id: string; name: string; doc: string; version: number; updated_at: number };
const rows = new Map<string, Row>();
const writes: string[] = [];

function statement(sql: string) {
  let args: unknown[] = [];
  const self = {
    bind(...values: unknown[]) {
      args = values;
      return self;
    },
    async first<T>(): Promise<T | null> {
      if (/^SELECT doc, version FROM churches WHERE id = \?$/.test(sql)) {
        const row = rows.get(String(args[0]));
        return (row ? { doc: row.doc, version: row.version } : null) as T | null;
      }
      throw new Error(`unexpected first: ${sql}`);
    },
    async run() {
      let changes = 0;
      if (sql.startsWith("UPDATE churches SET doc = ?, name = ?, version = version + 1, updated_at = ? WHERE id = ? AND version = ?")) {
        const [doc, name, at, id, version] = args as [string, string, number, string, number];
        const row = rows.get(id);
        if (row && row.version === version) {
          rows.set(id, { ...row, doc, name, version: version + 1, updated_at: at });
          writes.push(id);
          changes = 1;
        }
      } else if (sql.startsWith("UPDATE churches SET doc = ?, name = ?, version = version + 1, updated_at = ? WHERE id = ?")) {
        const [doc, name, at, id] = args as [string, string, number, string];
        const row = rows.get(id);
        if (row) {
          rows.set(id, { ...row, doc, name, version: row.version + 1, updated_at: at });
          writes.push(id);
          changes = 1;
        }
      } else if (sql.startsWith("INSERT OR IGNORE INTO churches (id, name, doc, version, steward_epoch")) {
        const [id, name, doc, created, at] = args as [string, string, string, number, number];
        void created;
        if (!rows.has(id)) {
          rows.set(id, { id, name, doc, version: 1, updated_at: at });
          writes.push(id);
          changes = 1;
        }
      } else if (sql === "DELETE FROM churches WHERE id = ?") {
        if (rows.delete(String(args[0]))) writes.push(`delete ${args[0]}`);
      } else if (sql === "DELETE FROM churches WHERE id LIKE ? AND updated_at < ?") {
        const prefix = String(args[0]).replace(/%$/, "");
        for (const [id, row] of rows) if (id.startsWith(prefix) && row.updated_at < Number(args[1])) rows.delete(id);
      } else throw new Error(`unexpected run: ${sql}`);
      return { meta: { changes } };
    },
  };
  return self;
}

vi.mock("@/lib/cf", () => ({ cf: () => ({ env: { DB: { prepare: statement } } }), secret: () => undefined, background: () => undefined }));

const { BASE_SCOPE, DEMO_CHURCH_ID, loadChurch, mutateChurch, resetDemo, rowId } = await import("@/lib/store");
const { SEED_OPS } = await import("@/lib/seed-ops");

const A: { demoSession: string | null } = { demoSession: "a".repeat(32) };
const B = { demoSession: "b".repeat(32) };

beforeEach(() => {
  rows.clear();
  writes.length = 0;
  const church = buildDemoChurch();
  church.historyStamp = HISTORY_STAMP;
  rows.set(DEMO_CHURCH_ID, { id: DEMO_CHURCH_ID, name: church.name, doc: JSON.stringify(church), version: 0, updated_at: Date.now() });
});

async function rename(scope: typeof A, seedId: string, text: string) {
  return mutateChurch(DEMO_CHURCH_ID, scope, (church) => SEED_OPS.rename(church, { churchId: DEMO_CHURCH_ID, op: "rename", seedId, text }));
}

function growingWithStep(church: NonNullable<Awaited<ReturnType<typeof loadChurch>>>) {
  return church.seeds.find((seed) => seed.stage !== "harvest" && !seed.closed && seed.milestones.some((item) => item.status === "now"))!;
}

describe("the shared demo keeps each session's writes to itself", () => {
  it("a session's rename never writes the demo row; anonymous visitors and session B still see the original", async () => {
    const base = (await loadChurch(DEMO_CHURCH_ID, BASE_SCOPE))!;
    const seed = growingWithStep(base);
    const original = seed.milestones.find((item) => item.status === "now")!.title;
    await rename(A, seed.id, "Session A's own name");
    expect(writes).toEqual([rowId(DEMO_CHURCH_ID, A)]);
    expect(writes).not.toContain(DEMO_CHURCH_ID);
    const title = async (scope: typeof A) => growingWithStep((await loadChurch(DEMO_CHURCH_ID, scope))!).milestones.find((item) => item.status === "now")!.title;
    expect(await title(A)).toBe("Session A's own name");
    expect(await title(BASE_SCOPE)).toBe(original);
    expect(await title(B)).toBe(original);
  });

  it("every seed op from a demo session writes only that session's row", async () => {
    const base = (await loadChurch(DEMO_CHURCH_ID, BASE_SCOPE))!;
    const seed = growingWithStep(base);
    await mutateChurch(DEMO_CHURCH_ID, A, (church) => SEED_OPS.plant(church, { topicId: "roads", name: "Kuwadzana 2 road washed out", winLine: "The Kuwadzana 2 road is graded." }));
    await mutateChurch(DEMO_CHURCH_ID, A, (church) => SEED_OPS.goal(church, { seedId: seed.id, winLine: "The pipe is replaced and stays dry." }));
    await mutateChurch(DEMO_CHURCH_ID, A, (church) => SEED_OPS.join(church, { seedId: seed.id, nickname: "Rudo" }));
    await mutateChurch(DEMO_CHURCH_ID, B, (church) => SEED_OPS.join(church, { seedId: seed.id, nickname: "Tendai" }));
    expect(new Set(writes)).toEqual(new Set([rowId(DEMO_CHURCH_ID, A), rowId(DEMO_CHURCH_ID, B)]));
    const anon = (await loadChurch(DEMO_CHURCH_ID, BASE_SCOPE))!;
    expect(anon.seeds.some((item) => item.name === "Kuwadzana 2 road washed out")).toBe(false);
    expect(anon.seeds.find((item) => item.id === seed.id)!.helpers.map((helper) => helper.nickname)).not.toContain("Rudo");
    const b = (await loadChurch(DEMO_CHURCH_ID, B))!;
    expect(b.seeds.find((item) => item.id === seed.id)!.helpers.map((helper) => helper.nickname)).toEqual(expect.arrayContaining(["Tendai"]));
    expect(b.seeds.find((item) => item.id === seed.id)!.helpers.map((helper) => helper.nickname)).not.toContain("Rudo");
  });

  it("only the demo church has session copies; any other church is always its own row", () => {
    expect(rowId("other-church", A)).toBe("other-church");
    expect(rowId(DEMO_CHURCH_ID, BASE_SCOPE)).toBe(DEMO_CHURCH_ID);
    expect(rowId(DEMO_CHURCH_ID, { demoSession: "not hex!" })).toBe(DEMO_CHURCH_ID);
  });

  it("Reset demo drops the session's copy, so the session sees the demo as built again", async () => {
    const base = (await loadChurch(DEMO_CHURCH_ID, BASE_SCOPE))!;
    const seed = growingWithStep(base);
    await rename(A, seed.id, "Session A's own name");
    expect(rows.has(rowId(DEMO_CHURCH_ID, A))).toBe(true);
    await resetDemo(A);
    expect(rows.has(rowId(DEMO_CHURCH_ID, A))).toBe(false);
    expect(growingWithStep((await loadChurch(DEMO_CHURCH_ID, A))!).milestones.find((item) => item.status === "now")!.title).not.toBe("Session A's own name");
  });

  it("every route that reads or writes a church names its scope (tsc enforces the argument; this lists the routes)", async () => {
    const { readdirSync, readFileSync, statSync } = await import("node:fs");
    const { join } = await import("node:path");
    const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : name === "route.ts" ? [join(dir, name)] : []));
    const routes = walk("app/api").filter((path) => /loadChurch\(|mutateChurch\(/.test(readFileSync(path, "utf8")));
    expect(routes.length).toBeGreaterThan(10);
    /* The church key, the passphrase and sign-in belong to the church row itself, never a session's copy. */
    const BASE_ONLY = new Set(["app/api/auth/login/route.ts", "app/api/steward/key/route.ts", "app/api/steward/passphrase/route.ts"]);
    for (const path of routes) {
      const text = readFileSync(path, "utf8");
      if (BASE_ONLY.has(path)) expect(text, path).toMatch(/BASE_SCOPE/);
      else expect(text, path).toMatch(/churchScope\(request\)/);
    }
  });
});
