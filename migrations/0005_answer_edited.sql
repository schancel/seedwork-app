-- When a mentor changes an answer after sending it, the time of the latest change.
-- The pastor and the mentor see "edited" beside a changed answer (round 2 low).
ALTER TABLE questions ADD COLUMN edited_at INTEGER;
