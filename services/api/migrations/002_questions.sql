-- One row for each question of every kind of round. `body` holds what only that kind has
-- (tests, hints, checks...), in the shape of the app's features/<kind>/types.ts.
CREATE TABLE IF NOT EXISTS questions (
  kind text NOT NULL CHECK (kind ~ '^[a-z][a-z-]{0,29}$'),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  title text NOT NULL CHECK (title <> ''),
  about text NOT NULL,
  level text NOT NULL CHECK (level IN ('Easy', 'Medium', 'Hard')),
  minutes integer NOT NULL CHECK (minutes > 0),
  grouping text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'hidden')),
  body jsonb NOT NULL CHECK (jsonb_typeof(body) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, slug)
);
