-- Mentors: a separate sign-in for an experienced pastor who walks with a steward.
-- Accounts are made by `npm run mentor:create`; there is no public sign-up.
CREATE TABLE IF NOT EXISTS mentors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  -- `pbkdf2-sha256$<iterations>$<base64 salt>$<base64 hash>` (lib/auth.ts).
  pass_hash TEXT NOT NULL,
  -- Bumped on a passphrase reset; sessions carrying an older epoch are refused.
  epoch INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER
);

-- A steward invites; the mentor redeems the one-time code. Removing the row ends the link.
-- While invited, mentor_id is NULL and invite_code_hash is the SHA-256 of the code.
CREATE TABLE IF NOT EXISTS mentor_links (
  id TEXT PRIMARY KEY,
  mentor_id TEXT,
  church_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('invited', 'active')),
  -- 1 lets the mentor open this church's seed list (never voices or helpers).
  share_detail INTEGER NOT NULL DEFAULT 0,
  invite_code_hash TEXT,
  created_at INTEGER
);

CREATE UNIQUE INDEX IF NOT EXISTS mentor_links_code ON mentor_links (invite_code_hash) WHERE invite_code_hash IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS mentor_links_pair ON mentor_links (mentor_id, church_id) WHERE mentor_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS mentor_links_church ON mentor_links (church_id);

-- A steward's question to a mentor about one seed. context_json is the seed summary
-- built when asked (lib/mentor.ts questionContext); neighbours' words only if ticked.
CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  church_id TEXT NOT NULL,
  seed_id TEXT NOT NULL,
  mentor_id TEXT NOT NULL,
  body TEXT NOT NULL,
  context_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'answered')),
  answer TEXT,
  -- 1 when the mentor marked the answer worth keeping.
  keep INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER,
  answered_at INTEGER
);

CREATE INDEX IF NOT EXISTS questions_church_seed ON questions (church_id, seed_id);
CREATE INDEX IF NOT EXISTS questions_mentor ON questions (mentor_id, status);

-- Answers a mentor chose to add to the guide every companion reads (lib/brain.ts loadLessons).
CREATE TABLE IF NOT EXISTS shared_lessons (
  id TEXT PRIMARY KEY,
  question_id TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at INTEGER
);
