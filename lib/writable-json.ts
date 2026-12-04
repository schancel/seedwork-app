import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Places a JSON file can be written.
 * On Vercel the project directory is read-only, so only /tmp is tried.
 * Locally, data/ is preferred and /tmp is the fallback.
 */
export function jsonWritePaths(filename: string): string[] {
  const tmp = path.join(os.tmpdir(), "seedwork", filename);
  if (process.env.VERCEL) return [tmp];
  return [path.join(process.cwd(), "data", filename), tmp];
}

export function readJson<T>(paths: string[]): T | null {
  for (const file of paths) {
    try {
      if (!fs.existsSync(file)) continue;
      return JSON.parse(fs.readFileSync(file, "utf8")) as T;
    } catch {
      /* try the next location */
    }
  }
  return null;
}

/** Returns true when a copy landed on disk. A false result is still safe: keep the value in memory. */
export function writeJson(paths: string[], value: unknown): boolean {
  const body = JSON.stringify(value);
  for (const file of paths) {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, body);
      return true;
    } catch {
      /* read-only project dir, full /tmp, or a race; try the next path */
    }
  }
  return false;
}
