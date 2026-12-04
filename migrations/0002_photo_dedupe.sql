-- One stored photo per church per image hash. The voice route treats a
-- UNIQUE violation here as a duplicate upload and removes the R2 objects it wrote.
DROP INDEX IF EXISTS photos_church_sha256;
CREATE UNIQUE INDEX IF NOT EXISTS photos_church_sha256_unique ON photos (church_id, sha256);
