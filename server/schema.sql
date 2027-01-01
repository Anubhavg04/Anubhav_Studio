CREATE TABLE IF NOT EXISTS studio_visitors (
  scope text NOT NULL, visitor text NOT NULL,
  seen timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(scope,visitor)
);
CREATE INDEX IF NOT EXISTS studio_active ON studio_visitors(scope,seen);
CREATE TABLE IF NOT EXISTS studio_notes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  scope text NOT NULL,
  name text NOT NULL CHECK(char_length(name) BETWEEN 1 AND 40),
  message text NOT NULL CHECK(char_length(message) BETWEEN 3 AND 300),
  approved boolean NOT NULL DEFAULT false,
  created timestamptz NOT NULL DEFAULT now(),
  UNIQUE(scope,name,message)
);
-- Upgrade existing installations without changing the status of any note.
ALTER TABLE studio_notes ADD COLUMN IF NOT EXISTS rejected boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS studio_public ON studio_notes(scope,approved,created DESC);
CREATE TABLE IF NOT EXISTS studio_limits(
  bucket text PRIMARY KEY, hits integer NOT NULL, expires timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS studio_expiry ON studio_limits(expires);
