-- What staff changed of the course in the admin. Kept apart from the course file's pages, so that loading the file
-- again never overwrites it. `draft` is saved and not yet published, `live` is shown instead of the file's page.
-- `added` is a lesson that is not in the file. `position` is its place among the lessons of its stage.
CREATE TABLE IF NOT EXISTS course_edits (
  id text PRIMARY KEY,
  stage integer NOT NULL,
  added boolean NOT NULL DEFAULT false,
  draft jsonb,
  live jsonb,
  hidden boolean NOT NULL DEFAULT false,
  position integer,
  version integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);
