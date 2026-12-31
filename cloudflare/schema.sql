-- New databases only. Never attach a production database to previews.
CREATE TABLE IF NOT EXISTS qike_records (
  id TEXT PRIMARY KEY, tag TEXT NOT NULL, expires INTEGER
);
CREATE INDEX IF NOT EXISTS qike_expiry ON qike_records(expires) WHERE expires IS NOT NULL;
CREATE TABLE IF NOT EXISTS qike_parts (
  id TEXT NOT NULL REFERENCES qike_records(id) ON DELETE CASCADE,
  part INTEGER NOT NULL, content TEXT NOT NULL, PRIMARY KEY (id,part)
);
CREATE TABLE IF NOT EXISTS qike_limits (
  client TEXT PRIMARY KEY, minute INTEGER NOT NULL, n INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS qike_minutes ON qike_limits(minute);
