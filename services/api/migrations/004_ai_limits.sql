-- How many AI calls the app may make in one day. One row, changed from the admin.
-- calls_per_day empty: the app's own setting (AI_CALLS_PER_DAY). calls_per_person empty: no limit for one person.
CREATE TABLE IF NOT EXISTS ai_limits (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  calls_per_day integer CHECK (calls_per_day >= 0),
  calls_per_person integer CHECK (calls_per_person >= 0),
  app_calls_per_day integer,
  version integer NOT NULL DEFAULT 1
);

INSERT INTO ai_limits (id) VALUES (1) ON CONFLICT DO NOTHING;

-- The count of each day (UTC): `all`, `user:<id>`, or `address:<hash>` for someone who isn't signed in.
CREATE TABLE IF NOT EXISTS ai_use (
  day date NOT NULL,
  who text NOT NULL,
  calls integer NOT NULL,
  PRIMARY KEY (day, who)
);
