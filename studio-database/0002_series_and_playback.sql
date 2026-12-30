-- Reelplexi series and episodes, and how each API title plays ("hls" or "file", learned the first time it is opened).
ALTER TABLE catalog_items ADD COLUMN stream_type TEXT NOT NULL DEFAULT '';
-- 1 when his own catalogue already has this film by the same VJ.
ALTER TABLE catalog_items ADD COLUMN on_site INTEGER NOT NULL DEFAULT 0;
CREATE TABLE catalog_series (provider_id TEXT PRIMARY KEY, title TEXT NOT NULL, year INTEGER, genres TEXT NOT NULL DEFAULT '[]', description TEXT NOT NULL DEFAULT '',
  poster_url TEXT NOT NULL DEFAULT '', vj TEXT NOT NULL DEFAULT '', seasons INTEGER, tmdb_id TEXT, match_key TEXT NOT NULL DEFAULT '', on_site INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0, stream_type TEXT NOT NULL DEFAULT '', episodes_at INTEGER NOT NULL DEFAULT 0, first_seen_at INTEGER NOT NULL, synced_at INTEGER NOT NULL);
CREATE INDEX catalog_series_year ON catalog_series(year DESC);
CREATE TABLE catalog_episodes (series_id TEXT NOT NULL, season INTEGER NOT NULL, episode INTEGER NOT NULL, title TEXT NOT NULL DEFAULT '', PRIMARY KEY (series_id, season, episode));
