#!/usr/bin/env node
/**
 * Create a mentor account, or reset its passphrase. There is no public sign-up.
 *
 *   npm run mentor:create -- <id> "<name>"            # local D1 (default)
 *   npm run mentor:create -- <id> "<name>" --remote   # the deployed D1
 *   npm run mentor:create -- <id> "<name>" --print    # print the SQL only
 *
 * Prompts for the passphrase (or reads MENTOR_PASSPHRASE). The hash format matches
 * lib/auth.ts hashMentorPassphrase: pbkdf2-sha256$<iterations>$<base64 salt>$<base64 hash>.
 * Running it again for the same id changes the name and passphrase and signs the mentor out.
 */
import { pbkdf2Sync, randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline";

const ITERATIONS = 100_000;
const ID = /^[a-z0-9][a-z0-9-]{0,62}$/;

const args = process.argv.slice(2);
const flags = new Set(args.filter((arg) => arg.startsWith("--")));
const [id, name] = args.filter((arg) => !arg.startsWith("--"));

if (!id || !ID.test(id) || !name?.trim()) {
  console.error('Usage: npm run mentor:create -- <id> "<name>" [--remote | --print]');
  console.error("The id is lower case letters, digits and dashes, like jane-moyo.");
  process.exit(1);
}

function ask(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (text) => {
      if (text.includes(question)) rl.output.write(text);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

let passphrase = process.env.MENTOR_PASSPHRASE ?? "";
if (!passphrase) {
  passphrase = await ask("Passphrase for the mentor (8 or more characters): ");
  const again = await ask("Again: ");
  if (passphrase !== again) {
    console.error("The two passphrases differ.");
    process.exit(1);
  }
}
if (passphrase.length < 8) {
  console.error("Use at least 8 characters.");
  process.exit(1);
}

const salt = randomBytes(16);
const hash = pbkdf2Sync(Buffer.from(passphrase.normalize("NFKC"), "utf8"), salt, ITERATIONS, 32, "sha256");
const stored = `pbkdf2-sha256$${ITERATIONS}$${salt.toString("base64")}$${hash.toString("base64")}`;
const quote = (text) => `'${text.replace(/'/g, "''")}'`;
const sql =
  `INSERT INTO mentors (id, name, pass_hash, epoch, created_at) VALUES (${quote(id)}, ${quote(name.trim())}, ${quote(stored)}, 0, ${Date.now()}) ` +
  `ON CONFLICT(id) DO UPDATE SET name = excluded.name, pass_hash = excluded.pass_hash, epoch = mentors.epoch + 1;`;

if (flags.has("--print")) {
  console.log(sql);
  process.exit(0);
}

const target = flags.has("--remote") ? "--remote" : "--local";
const result = spawnSync("npx", ["wrangler", "d1", "execute", "seedwork", target, "--command", sql], { stdio: "inherit" });
if (result.status !== 0) process.exit(result.status ?? 1);
console.log(`Mentor ${id} is ready (${target.slice(2)}). They sign in at /mentor with the id and passphrase.`);
