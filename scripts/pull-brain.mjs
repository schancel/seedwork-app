#!/usr/bin/env node
/**
 * Pull markdown from github.com/tylerkstevens/seedwork-brain into /brain.
 * If the repo is empty, unreachable, or not yet merged, copy /brain-seed.
 * Then bundle every markdown file under /brain into lib/generated/brain.json,
 * because the Worker has no filesystem at runtime.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const dest = path.join(root, "brain");
const seed = path.join(root, "brain-seed");
const repo = "https://github.com/tylerkstevens/seedwork-brain.git";
const folders = ["playbook", "tactics", "issues", "civics", "prompts", "lessons", "causes"];

function markdownCount(dir) {
  if (!fs.existsSync(dir)) return 0;
  let n = 0;
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.name.endsWith(".md")) n += 1;
    }
  };
  walk(dir);
  return n;
}

function copyTree(from, to) {
  fs.rmSync(to, { recursive: true, force: true });
  fs.mkdirSync(to, { recursive: true });
  for (const folder of folders) {
    const src = path.join(from, folder);
    if (fs.existsSync(src)) {
      fs.cpSync(src, path.join(to, folder), { recursive: true });
    } else {
      fs.mkdirSync(path.join(to, folder), { recursive: true });
    }
  }
  const readme = path.join(from, "README.md");
  if (fs.existsSync(readme)) fs.copyFileSync(readme, path.join(to, "README.md"));
}

function useSeed(reason) {
  console.log(`[pull-brain] using seed copy (${reason})`);
  if (!fs.existsSync(seed)) {
    console.warn("[pull-brain] brain-seed is missing; leaving brain as-is");
    fs.mkdirSync(dest, { recursive: true });
    return;
  }
  copyTree(seed, dest);
  fs.writeFileSync(path.join(dest, ".pull-source"), `seed: ${reason}\n`);
}

function pull() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "seedwork-brain-"));
  try {
    execSync(`git clone --depth 1 ${repo} ${tmp}`, {
      stdio: "pipe",
      timeout: 25000,
    });
    const count = folders.reduce((n, folder) => n + markdownCount(path.join(tmp, folder)), 0);
    if (count < 3) {
      useSeed(`remote has ${count} markdown files`);
    } else {
      console.log(`[pull-brain] copied ${count} files from ${repo}`);
      copyTree(tmp, dest);
      fs.writeFileSync(path.join(dest, ".pull-source"), `github: ${repo}\n`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message.split("\n")[0] : "clone failed";
    useSeed(message);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/** Every .md under /brain, keyed by its path relative to /brain (e.g. "playbook/examples/foo.md"). */
function bundle() {
  const files = {};
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.name.endsWith(".md")) files[path.relative(dest, p).split(path.sep).join("/")] = fs.readFileSync(p, "utf8");
    }
  };
  for (const folder of folders) walk(path.join(dest, folder));
  const out = path.join(root, "lib", "generated", "brain.json");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify({ files }, null, 1)}\n`);
  console.log(`[pull-brain] bundled ${Object.keys(files).length} files into lib/generated/brain.json`);
}

// `--bundle-only` skips the clone and bundles whatever /brain already holds.
if (!process.argv.includes("--bundle-only")) try {
  pull();
} catch (error) {
  const message = error instanceof Error ? error.message.split("\n")[0] : "pull failed";
  console.warn(`[pull-brain] build continues without a refresh (${message})`);
}
bundle();
