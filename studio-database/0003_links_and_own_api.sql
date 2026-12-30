-- Movies added by link (nothing uploaded), series with episodes, and changes to titles already on the website.
ALTER TABLE titles ADD COLUMN video_url TEXT NOT NULL DEFAULT '';
ALTER TABLE titles ADD COLUMN download_url TEXT NOT NULL DEFAULT '';
CREATE TABLE title_episodes (title_id TEXT NOT NULL REFERENCES titles(id) ON DELETE CASCADE, season INTEGER NOT NULL, episode INTEGER NOT NULL, video_url TEXT NOT NULL, download_url TEXT NOT NULL DEFAULT '', PRIMARY KEY (title_id, season, episode));
-- His own list stays in its files. A row here only says how a title is shown: hidden, another cover, another link, more episodes.
CREATE TABLE site_changes (item_key TEXT PRIMARY KEY, title TEXT NOT NULL DEFAULT '', hidden INTEGER NOT NULL DEFAULT 0, poster_url TEXT NOT NULL DEFAULT '', video_url TEXT NOT NULL DEFAULT '', episodes TEXT NOT NULL DEFAULT '[]', updated_by TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL);
