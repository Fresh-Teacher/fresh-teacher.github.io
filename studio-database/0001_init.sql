-- Fresh TV Studio database. Separate from the website: nothing here changes his existing catalogue.
CREATE TABLE managers (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL DEFAULT '', role TEXT NOT NULL DEFAULT 'manager', status TEXT NOT NULL DEFAULT 'active',
  password_hash TEXT NOT NULL, password_salt TEXT NOT NULL, password_iterations INTEGER NOT NULL, failed_attempts INTEGER NOT NULL DEFAULT 0, locked_until INTEGER,
  last_login_at INTEGER, created_by TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE manager_sessions (token_hash TEXT PRIMARY KEY, manager_id TEXT NOT NULL REFERENCES managers(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL, user_agent TEXT NOT NULL DEFAULT '');
CREATE INDEX manager_sessions_manager ON manager_sessions(manager_id);
CREATE TABLE invites (token_hash TEXT PRIMARY KEY, email TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', role TEXT NOT NULL, created_by TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, used_at INTEGER);
CREATE TABLE vjs (id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, aliases TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'active', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE titles (id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'Movie', genre TEXT NOT NULL DEFAULT 'Action', synopsis TEXT NOT NULL DEFAULT '',
  year INTEGER NOT NULL DEFAULT 2026, minutes INTEGER NOT NULL DEFAULT 90, rating TEXT NOT NULL DEFAULT '13+', language TEXT NOT NULL DEFAULT 'Luganda', vj_id TEXT REFERENCES vjs(id),
  poster_url TEXT NOT NULL DEFAULT '', video_uid TEXT NOT NULL DEFAULT '', source_file TEXT NOT NULL DEFAULT '', file_bytes INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft', featured INTEGER NOT NULL DEFAULT 0, rights_confirmed INTEGER NOT NULL DEFAULT 0, match_key TEXT NOT NULL DEFAULT '', published_at INTEGER, created_by TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE INDEX titles_status ON titles(status, published_at DESC);
CREATE TABLE catalog_items (provider_id TEXT PRIMARY KEY, title TEXT NOT NULL, year INTEGER, minutes INTEGER, language TEXT NOT NULL DEFAULT '', genres TEXT NOT NULL DEFAULT '[]', description TEXT NOT NULL DEFAULT '',
  poster_url TEXT NOT NULL DEFAULT '', vj TEXT NOT NULL DEFAULT '', tmdb_id TEXT, match_key TEXT NOT NULL DEFAULT '', hidden INTEGER NOT NULL DEFAULT 0, first_seen_at INTEGER NOT NULL, synced_at INTEGER NOT NULL);
CREATE INDEX catalog_items_key ON catalog_items(match_key);
CREATE INDEX catalog_items_year ON catalog_items(year DESC);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE audit_logs (id TEXT PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL);
CREATE INDEX audit_logs_time ON audit_logs(created_at DESC);
CREATE TABLE events (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, day TEXT NOT NULL, type TEXT NOT NULL, path TEXT NOT NULL DEFAULT '', movie TEXT NOT NULL DEFAULT '', target TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '', device TEXT NOT NULL DEFAULT '', referrer TEXT NOT NULL DEFAULT '', visitor TEXT NOT NULL DEFAULT '');
CREATE INDEX events_day_type ON events(day, type);
CREATE INDEX events_at ON events(at);
CREATE TABLE rate_limits (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, reset_at INTEGER NOT NULL);
-- The VJ names already used on his website.
INSERT INTO vjs(id,slug,name,created_at,updated_at) VALUES
('8ca541cd-ad69-5ca2-9583-6bfa8d1e9b55','vj-junior','VJ Junior',0,0),
('cdb06df4-6ac7-52d0-a0fa-346e4fabc4bd','vj-emmy','VJ Emmy',0,0),
('8fc30e7a-12b4-5a44-b28d-99038d158ea4','vj-muba','VJ Muba',0,0),
('c8e059ad-bba9-5bdb-9161-5845355baeec','vj-ice-p','VJ Ice P',0,0),
('f9e37ac1-f494-5919-aa96-ef3f272512e9','vj-ulio','VJ Ulio',0,0),
('14ecd70a-ca67-5dd6-9dab-65df94231348','vj-kevo','VJ Kevo',0,0),
('84da2f92-8bee-5d76-9121-1e571aa655c9','vj-jingo','VJ Jingo',0,0),
('793dbaea-12bb-595a-8419-54dca8979414','vj-soul','VJ Soul',0,0),
('3c82684d-9e45-566a-9db0-58323a8e4703','vj-uncle-t','VJ Uncle T',0,0),
('3596a804-f8f4-5130-bd88-78003c67d1dc','vj-kriss-sweet','VJ Kriss Sweet',0,0),
('0ee54446-d5c6-5433-b877-4e663379a2a7','vj-kevin','VJ Kevin',0,0),
('aa9e7195-88d7-55da-9119-d5f386be0e72','vj-ice','VJ Ice',0,0),
('c296c30a-1c1f-51d0-aff0-f6e9b52e1ab9','vj-martin-k','VJ Martin K',0,0),
('74190a7b-4ef2-5ade-9249-481c16793516','vj-isma-k','VJ Isma K',0,0),
('923cc8e7-c9c4-5eae-b1c9-3692ae47a554','vj-lance','VJ Lance',0,0),
('9fc00ab6-ce32-5396-94e1-f58022d52b53','vj-jovan','VJ Jovan',0,0),
('17a77735-ea8f-577e-8277-0c15afe7cf31','vj-nelly','VJ Nelly',0,0),
('67a6d597-25e3-58cb-85c8-0775caf6d7f7','vj-mark','VJ Mark',0,0),
('b3b331ed-7e10-5514-bd77-2d85ba094e65','vj-aaron','VJ Aaron',0,0),
('74315ddc-b933-5ac0-9fed-0ab43999c60e','vj-junor','VJ Junor',0,0),
('950b1371-2dac-541b-b847-7f5af2c7346e','vj-tom','VJ Tom',0,0),
('260c00c9-f96a-5df4-9312-df74d7f7c595','vj-junoir','VJ Junoir',0,0),
('16a60376-282f-5322-b80b-b0ab9770354f','vj-mosco','VJ Mosco',0,0),
('39028dbc-26ac-5c5f-88ab-9ab8e22cbaa8','vj-shao-khan','VJ Shao Khan',0,0),
('6ed1454a-ef47-59b4-86ec-ba4622e3d7b5','vj-emma','VJ Emma',0,0),
('0a3f28e3-fa5f-5821-9eb4-88d5a2774d6b','vj-ivo','VJ Ivo',0,0),
('ad306fcd-10d6-54ad-97e1-12145677230f','vj-jimmy','VJ Jimmy',0,0),
('e8823688-42fb-523b-8d4b-1f214ece5e2e','vj-hd','VJ Hd',0,0),
('e63c6a1d-273d-56ad-995e-1aef7f03f540','vj-emm','VJ Emm',0,0),
('d684c130-1938-5e0c-a934-24a1c5e5257a','vj-heavy-q','VJ Heavy Q',0,0),
('736b89a5-7083-542c-ae1b-085982bb6c43','vj-j-emmy','VJ J Emmy',0,0),
('8a508cce-fcd4-5dc3-b1e7-370263c39be5','vj-j-ice-p','VJ J Ice P',0,0),
('cb7b328f-5ca2-5cfd-a420-99ab59e9edf6','vj-j-kriss-sweet','VJ J Kriss Sweet',0,0),
('c9fd90f5-a2dc-52fb-8a9e-b5611fddcf6c','vj-j-ulio','VJ J Ulio',0,0),
('fafbb0c7-fb8c-58db-96fc-0d5147dd0610','vj-j-uncle-t','VJ J Uncle T',0,0),
('610146e9-e3c6-5251-930d-d671b7257168','vj-juior','VJ Juior',0,0),
('4d3e45fa-c0a8-5d6b-9d24-4026728fe608','vj-juniior','VJ Juniior',0,0),
('ffe95bf3-c7f8-569f-a3bf-8c7842e8fa2b','vj-junio0r','VJ Junio0R',0,0),
('171e9ebf-0721-5b44-aec8-531620994cf6','vj-kelvin','VJ Kelvin',0,0),
('626fc529-7478-51e6-a349-1b05796f267b','vj-kimuli','VJ Kimuli',0,0),
('15d63924-70b3-5b8b-b91b-83f025359030','vj-kriss-sweat','VJ Kriss Sweat',0,0),
('d880d490-d6b0-51d5-a930-270dab05c4b6','vj-martin','VJ Martin',0,0),
('4cea7285-5083-504c-bd31-13eecff3f66a','vj-sammy','VJ Sammy',0,0),
('aebf0c62-41d8-54a4-a42b-5653eceea74a','vj-shao','VJ Shao',0,0),
('763fab4c-faed-56c2-a5b4-b1e3b1dedace','vj-son','VJ Son',0,0),
('a3be8094-4f5e-5f14-8086-af03347862f6','vj-uiio','VJ Uiio',0,0),
('c9e66d0d-2dbf-53f4-a56d-a5677b6cf9d6','vj-uio','VJ Uio',0,0),
('a2a2d991-3662-5166-8af9-7ccf17041624','vj-vj-junior','VJ Vj Junior',0,0);
