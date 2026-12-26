-- Who changed what in the admin. `target` is a question's id, a person's id (never their name, which goes with
-- their account), or empty. Written in the same statement as the change, so neither is there without the other.
CREATE TABLE IF NOT EXISTS admin_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  staff_id text NOT NULL,
  staff text NOT NULL,
  action text NOT NULL,
  kind text,
  target text,
  details jsonb
);

-- True from the first time people could see a question. Rounds and reports may refer to it, so it can be hidden but not deleted.
ALTER TABLE questions ADD COLUMN IF NOT EXISTS released boolean NOT NULL DEFAULT false;

UPDATE questions SET released = true WHERE status <> 'draft' AND NOT released;
