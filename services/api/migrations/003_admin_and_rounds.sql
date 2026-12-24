-- Two people editing one question at the same time: the second is told, instead of undoing the first.
ALTER TABLE questions ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;

-- Finished rounds of people who signed in. `entry` is the line in their history, `report` the full
-- report, kept for the newest ones. Both go with the account.
CREATE TABLE IF NOT EXISTS rounds (
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id text NOT NULL,
  at timestamptz NOT NULL,
  entry jsonb NOT NULL,
  report jsonb,
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS rounds_newest_idx ON rounds (user_id, at DESC);
