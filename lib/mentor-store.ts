import { cf } from "./cf";
import { randomBytes, sha256Hex } from "./crypto";
import { newId } from "./ids";
import type { QuestionContext } from "./mentor";
import type { PublicLesson } from "./public-text";

/** D1 access for mentor links, questions and shared lessons (migrations/0003_mentors.sql). */

function db(): D1Database {
  return cf().env.DB;
}

/** An invite code works for this long after the steward makes it. */
export const INVITE_DAYS = 7;

function inviteCutoff(now = Date.now()): number {
  return now - INVITE_DAYS * 86400000;
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Twelve characters, about 60 bits, shown as XXXX-XXXX-XXXX. */
export function newInviteCode(): string {
  const bytes = randomBytes(12);
  const chars = [...bytes].map((byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
  return `${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8)}`;
}

export function normaliseCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

async function codeHash(code: string): Promise<string> {
  return sha256Hex(`seedwork-invite:${normaliseCode(code)}`);
}

export type StewardLink = { id: string; status: "invited" | "active"; mentorId: string | null; mentorName: string | null; shareDetail: boolean; createdAt: number };

export async function stewardLinks(churchId: string): Promise<StewardLink[]> {
  /* Expired invites can never be used; drop them so they are not listed. */
  await db().prepare("DELETE FROM mentor_links WHERE church_id = ? AND status = 'invited' AND created_at < ?").bind(churchId, inviteCutoff()).run();
  const { results } = await db()
    .prepare(
      `SELECT l.id, l.status, l.mentor_id, m.name AS mentor_name, l.share_detail, l.created_at
       FROM mentor_links l LEFT JOIN mentors m ON m.id = l.mentor_id
       WHERE l.church_id = ? ORDER BY l.created_at`,
    )
    .bind(churchId)
    .all<{ id: string; status: "invited" | "active"; mentor_id: string | null; mentor_name: string | null; share_detail: number; created_at: number }>();
  return results.map((row) => ({
    id: row.id,
    status: row.status,
    mentorId: row.status === "active" ? row.mentor_id : null,
    mentorName: row.status === "active" ? row.mentor_name : null,
    shareDetail: row.share_detail === 1,
    createdAt: row.created_at,
  }));
}

/** A new one-time code. Only its hash is stored; the code is shown to the steward once. */
export async function createInvite(churchId: string): Promise<string> {
  const code = newInviteCode();
  await db()
    .prepare("INSERT INTO mentor_links (id, mentor_id, church_id, status, share_detail, invite_code_hash, created_at) VALUES (?, NULL, ?, 'invited', 0, ?, ?)")
    .bind(newId("link"), churchId, await codeHash(code), Date.now())
    .run();
  return code;
}

/** Use a code. The church id when it worked (also when already linked), null for an unknown, used or expired code. */
export async function redeemInvite(mentorId: string, code: string): Promise<string | null> {
  const hash = await codeHash(code);
  const row = await db()
    .prepare("SELECT id, church_id FROM mentor_links WHERE invite_code_hash = ? AND status = 'invited' AND created_at >= ?")
    .bind(hash, inviteCutoff())
    .first<{ id: string; church_id: string }>();
  if (!row) return null;
  const existing = await activeLink(mentorId, row.church_id);
  if (existing) {
    await db().prepare("DELETE FROM mentor_links WHERE id = ?").bind(row.id).run();
    return row.church_id;
  }
  const result = await db()
    .prepare("UPDATE mentor_links SET mentor_id = ?, status = 'active', invite_code_hash = NULL WHERE id = ? AND status = 'invited'")
    .bind(mentorId, row.id)
    .run();
  return (result.meta.changes ?? 0) === 1 ? row.church_id : null;
}

export async function removeLink(churchId: string, linkId: string): Promise<boolean> {
  const result = await db().prepare("DELETE FROM mentor_links WHERE id = ? AND church_id = ?").bind(linkId, churchId).run();
  return (result.meta.changes ?? 0) === 1;
}

export async function setShareDetail(churchId: string, linkId: string, share: boolean): Promise<boolean> {
  const result = await db()
    .prepare("UPDATE mentor_links SET share_detail = ? WHERE id = ? AND church_id = ? AND status = 'active'")
    .bind(share ? 1 : 0, linkId, churchId)
    .run();
  return (result.meta.changes ?? 0) === 1;
}

export type ActiveLink = { churchId: string; shareDetail: boolean };

export async function activeLinks(mentorId: string): Promise<ActiveLink[]> {
  const { results } = await db()
    .prepare("SELECT church_id, share_detail FROM mentor_links WHERE mentor_id = ? AND status = 'active' ORDER BY created_at")
    .bind(mentorId)
    .all<{ church_id: string; share_detail: number }>();
  return results.map((row) => ({ churchId: row.church_id, shareDetail: row.share_detail === 1 }));
}

export async function activeLink(mentorId: string, churchId: string): Promise<ActiveLink | null> {
  const row = await db()
    .prepare("SELECT church_id, share_detail FROM mentor_links WHERE mentor_id = ? AND church_id = ? AND status = 'active'")
    .bind(mentorId, churchId)
    .first<{ church_id: string; share_detail: number }>();
  return row ? { churchId: row.church_id, shareDetail: row.share_detail === 1 } : null;
}

/* Questions */

type QuestionRow = {
  id: string;
  church_id: string;
  seed_id: string;
  mentor_id: string;
  body: string;
  context_json: string;
  status: "open" | "answered";
  answer: string | null;
  keep: number;
  created_at: number;
  answered_at: number | null;
  shared?: number;
  edited_at?: number | null;
};

export type Question = {
  id: string;
  churchId: string;
  seedId: string;
  mentorId: string;
  body: string;
  context: QuestionContext;
  status: "open" | "answered";
  answer: string | null;
  keep: boolean;
  shared: boolean;
  createdAt: number;
  answeredAt: number | null;
  /** Set when the mentor changed the answer after sending it. */
  editedAt: number | null;
};

function toQuestion(row: QuestionRow): Question {
  let context: QuestionContext;
  try {
    context = JSON.parse(row.context_json) as QuestionContext;
  } catch {
    context = { seed: "", harvestGoal: "", milestone: "", notes: [] };
  }
  return {
    id: row.id,
    churchId: row.church_id,
    seedId: row.seed_id,
    mentorId: row.mentor_id,
    body: row.body,
    context,
    status: row.status,
    answer: row.answer,
    keep: row.keep === 1,
    shared: row.shared === 1,
    createdAt: row.created_at,
    answeredAt: row.answered_at,
    editedAt: row.edited_at ?? null,
  };
}

const QUESTION_COLUMNS = `q.id, q.church_id, q.seed_id, q.mentor_id, q.body, q.context_json, q.status, q.answer, q.keep, q.created_at, q.answered_at, q.edited_at,
  (SELECT 1 FROM shared_lessons s WHERE s.question_id = q.id) AS shared`;

export async function createQuestion(input: { churchId: string; seedId: string; mentorId: string; body: string; context: QuestionContext }): Promise<string> {
  const id = newId("q");
  await db()
    .prepare("INSERT INTO questions (id, church_id, seed_id, mentor_id, body, context_json, status, keep, created_at) VALUES (?, ?, ?, ?, ?, ?, 'open', 0, ?)")
    .bind(id, input.churchId, input.seedId, input.mentorId, input.body, JSON.stringify(input.context), Date.now())
    .run();
  return id;
}

export async function seedQuestions(churchId: string, seedId: string): Promise<Question[]> {
  const { results } = await db()
    .prepare(`SELECT ${QUESTION_COLUMNS} FROM questions q WHERE q.church_id = ? AND q.seed_id = ? ORDER BY q.created_at DESC`)
    .bind(churchId, seedId)
    .all<QuestionRow>();
  return results.map(toQuestion);
}

/** Questions to this mentor from churches still linked. A removed link hides them. */
export async function mentorQuestions(mentorId: string): Promise<Question[]> {
  const { results } = await db()
    .prepare(
      `SELECT ${QUESTION_COLUMNS} FROM questions q
       JOIN mentor_links l ON l.mentor_id = q.mentor_id AND l.church_id = q.church_id AND l.status = 'active'
       WHERE q.mentor_id = ? ORDER BY q.status = 'open' DESC, q.created_at DESC`,
    )
    .bind(mentorId)
    .all<QuestionRow>();
  return results.map(toQuestion);
}

export async function mentorQuestion(mentorId: string, questionId: string): Promise<Question | null> {
  const row = await db()
    .prepare(
      `SELECT ${QUESTION_COLUMNS} FROM questions q
       JOIN mentor_links l ON l.mentor_id = q.mentor_id AND l.church_id = q.church_id AND l.status = 'active'
       WHERE q.mentor_id = ? AND q.id = ?`,
    )
    .bind(mentorId, questionId)
    .first<QuestionRow>();
  return row ? toQuestion(row) : null;
}

export async function answerQuestion(mentorId: string, questionId: string, answer: string): Promise<void> {
  await db()
    /* SET reads the row as it was: a changed answer to an answered question is marked edited. */
    .prepare(
      "UPDATE questions SET edited_at = CASE WHEN status = 'answered' AND answer IS NOT ?1 THEN ?2 ELSE edited_at END, answer = ?1, status = 'answered', answered_at = ?2 WHERE id = ?3 AND mentor_id = ?4",
    )
    .bind(answer, Date.now(), questionId, mentorId)
    .run();
}

export async function keepAnswer(mentorId: string, questionId: string, keep: boolean): Promise<void> {
  await db().prepare("UPDATE questions SET keep = ? WHERE id = ? AND mentor_id = ? AND status = 'answered'").bind(keep ? 1 : 0, questionId, mentorId).run();
}

/** Publish a lesson to the shared guide. It takes only a screened lesson (lib/public-text publicLesson). */
export async function shareLesson(questionId: string, lesson: PublicLesson): Promise<void> {
  await db()
    .prepare("INSERT INTO shared_lessons (id, question_id, title, body, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(question_id) DO UPDATE SET title = excluded.title, body = excluded.body")
    .bind(newId("lesson"), questionId, lesson.title, lesson.body, Date.now())
    .run();
}

/** Kept answers: a mentor's own, or a church's for its steward. */
export async function keptLessons(scope: { mentorId: string } | { churchId: string }): Promise<Question[]> {
  const mentor = "mentorId" in scope;
  const { results } = await db()
    .prepare(
      mentor
        ? `SELECT ${QUESTION_COLUMNS} FROM questions q
           JOIN mentor_links l ON l.mentor_id = q.mentor_id AND l.church_id = q.church_id AND l.status = 'active'
           WHERE q.mentor_id = ? AND q.keep = 1 ORDER BY q.answered_at DESC`
        : `SELECT ${QUESTION_COLUMNS} FROM questions q WHERE q.church_id = ? AND q.keep = 1 ORDER BY q.answered_at DESC`,
    )
    .bind(mentor ? scope.mentorId : scope.churchId)
    .all<QuestionRow>();
  return results.map(toQuestion);
}

export type SharedLesson = { id: string; title: string; body: string; createdAt: number };

export async function sharedLessons(): Promise<SharedLesson[]> {
  const { results } = await db()
    .prepare("SELECT id, title, body, created_at FROM shared_lessons ORDER BY created_at DESC LIMIT 200")
    .all<{ id: string; title: string; body: string; created_at: number }>();
  return results.map((row) => ({ id: row.id, title: row.title, body: row.body, createdAt: row.created_at }));
}

/** Answers a mentor gave this church since `since`, newest first: the pastor's home card. */
export async function recentAnswers(churchId: string, since: number): Promise<Question[]> {
  const { results } = await db()
    .prepare(`SELECT ${QUESTION_COLUMNS} FROM questions q WHERE q.church_id = ? AND q.status = 'answered' AND q.answered_at >= ? ORDER BY q.answered_at DESC LIMIT 5`)
    .bind(churchId, since)
    .all<QuestionRow>();
  return results.map(toQuestion);
}

/** Take an answer back out of the shared guide. Only the mentor who wrote it can. */
export async function withdrawLesson(mentorId: string, questionId: string): Promise<void> {
  await db()
    .prepare("DELETE FROM shared_lessons WHERE question_id = (SELECT id FROM questions WHERE id = ? AND mentor_id = ?)")
    .bind(questionId, mentorId)
    .run();
}
