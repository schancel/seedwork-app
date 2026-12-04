import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { goalClause } from "@/lib/format";

/*
 * Round 2, root cause 4 (M5, M8, the Garden summary at 15px): text must grow with the reader's
 * text size, so no component may fix a font size in pixels. Use the Tailwind scale or rem.
 */

const FIXED_PX_FONT = [/text-\[\d+(\.\d+)?px\]/, /font-?size\s*:\s*['"`]?\d+(\.\d+)?px/i, /fontSize\s*:\s*\d/, /\bfont\s*=\s*['"`][^'"`]*\d+px/];

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    return /\.(tsx?|css)$/.test(entry.name) ? [full] : [];
  });
}

describe("text sizes", () => {
  it("no component, page or stylesheet fixes a font size in px", () => {
    const offenders: string[] = [];
    for (const file of ["app", "components"].flatMap((root) => sources(path.join(process.cwd(), root)))) {
      fs.readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, index) => {
          if (FIXED_PX_FONT.some((pattern) => pattern.test(line))) offenders.push(`${path.relative(process.cwd(), file)}:${index + 1}: ${line.trim()}`);
        });
    }
    expect(offenders).toEqual([]);
  });
});

describe("harvest goal clause", () => {
  it("reads after “harvest when” without a capital, and keeps names", () => {
    expect(goalClause("No learner is sent home for fees.")).toBe("no learner is sent home for fees");
    expect(goalClause("The pump runs.")).toBe("the pump runs");
    expect(goalClause("Budiriro has water every morning")).toBe("Budiriro has water every morning");
    expect(goalClause("Glen View clinic has its medicines")).toBe("Glen View clinic has its medicines");
    expect(goalClause("ZESA restores the line")).toBe("ZESA restores the line");
    expect(goalClause("Harare City Council mends the road")).toBe("Harare City Council mends the road");
    expect(goalClause("Clean water")).toBe("clean water");
  });
});
