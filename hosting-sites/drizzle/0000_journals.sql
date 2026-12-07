CREATE TABLE IF NOT EXISTS demo_journals (
  user_id TEXT PRIMARY KEY NOT NULL,
  revision INTEGER NOT NULL,
  document TEXT NOT NULL
);
