-- One row per church. `doc` is the whole Church JSON (lib/domain.ts).
-- Writes use optimistic concurrency on `version` (lib/store.ts mutateChurch).
CREATE TABLE IF NOT EXISTS churches (
  id TEXT PRIMARY KEY,
  name TEXT,
  doc TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  -- PBKDF2-SHA256 steward passphrase hash and its random salt (lib/auth.ts).
  steward_hash TEXT,
  steward_salt TEXT,
  -- Bumped on passphrase change; sessions carrying an older epoch are refused.
  steward_epoch INTEGER NOT NULL DEFAULT 0,
  -- Nostr publishing is off until the steward turns it on.
  nostr_enabled INTEGER NOT NULL DEFAULT 0,
  -- AES-GCM encrypted church Nostr secret key (lib/nostr.ts).
  nostr_key_enc TEXT,
  created_at INTEGER,
  updated_at INTEGER
);

-- Voice photos in R2 (bucket seedwork-photos). Written by the photo pipeline.
CREATE TABLE IF NOT EXISTS photos (
  key TEXT PRIMARY KEY,
  church_id TEXT,
  voice_id TEXT,
  sha256 TEXT,
  created_at INTEGER
);

CREATE INDEX IF NOT EXISTS photos_church_sha256 ON photos (church_id, sha256);
