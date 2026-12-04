-- Voices beyond the newest 2000 leave the church doc and are kept here (lib/store.ts capVoices).
-- `json` is the whole Voice as it was in the doc. Same privacy as the doc: steward-only.
CREATE TABLE IF NOT EXISTS voices_archive (
  church_id TEXT NOT NULL,
  id TEXT NOT NULL,
  json TEXT NOT NULL,
  created_at INTEGER,
  PRIMARY KEY (church_id, id)
);
