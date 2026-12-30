-- TransitMitra Database Schema (SQLite / PostgreSQL compatible)

CREATE TABLE IF NOT EXISTS stops (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT,
  mode TEXT NOT NULL CHECK (mode IN ('metro', 'bus', 'rail')),
  metro_line TEXT,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  accessible BOOLEAN DEFAULT FALSE,
  parking BOOLEAN DEFAULT FALSE,
  hours TEXT,
  connections TEXT
);

CREATE TABLE IF NOT EXISTS community_reports (
  id TEXT PRIMARY KEY,
  station_id TEXT NOT NULL REFERENCES stops(id),
  station_name TEXT NOT NULL,
  issue_type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('Needs Attention', 'Out of Service', 'Suggestion')),
  note TEXT NOT NULL,
  votes INTEGER NOT NULL DEFAULT 0,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_routes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  origin_id TEXT NOT NULL REFERENCES stops(id),
  dest_id TEXT NOT NULL REFERENCES stops(id),
  created_at TEXT NOT NULL
);
