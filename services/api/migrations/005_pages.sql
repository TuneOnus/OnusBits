-- The words of a page of the website, changed from the admin. One row for each page: only `home` for now.
CREATE TABLE IF NOT EXISTS pages (
  name text PRIMARY KEY,
  body jsonb NOT NULL,
  version integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);
