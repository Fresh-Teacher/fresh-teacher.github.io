create extension if not exists pg_trgm with schema extensions;

create table public.catalog_import_batches (
  section text not null,
  batch_key text not null,
  source_rows integer not null default 0,
  inserted_rows integer not null default 0,
  finished_at timestamptz not null default now(),
  primary key (section, batch_key)
);

create table public.catalog_summaries (
  section text not null,
  key text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (section, key)
);

create table public.jobs (
  id bigint primary key,
  title text not null default '',
  organization text,
  duty_station text,
  published_at timestamptz,
  closing_date text,
  open_status text,
  source text not null default 'jobline',
  source_id text,
  categories text[] not null default '{}',
  data jsonb not null
);
create index jobs_recent_idx on public.jobs (published_at desc nulls last, id desc);
create index jobs_source_recent_idx on public.jobs (source, published_at desc nulls last, id desc);
create index jobs_categories_idx on public.jobs using gin (categories);
create index jobs_search_idx on public.jobs using gin ((title || ' ' || coalesce(organization, '') || ' ' || coalesce(duty_station, '')) extensions.gin_trgm_ops);

create table public.job_employers (
  name text primary key,
  job_count integer not null default 0
);
create index job_employers_count_idx on public.job_employers (job_count desc, name);

create table public.shop_items (
  id text primary key,
  slug text,
  title text not null default '',
  author text,
  price integer,
  currency text,
  price_status text,
  stock_status text,
  class_ids text[] not null default '{}',
  departments text[] not null default '{}',
  category_id text,
  subject text,
  thumbnail text,
  sellers text[] not null default '{}',
  legacy boolean not null default false,
  data jsonb not null
);
create index shop_items_slug_idx on public.shop_items (slug);
create index shop_items_title_idx on public.shop_items (title, id);
create index shop_items_class_ids_idx on public.shop_items using gin (class_ids);
create index shop_items_departments_idx on public.shop_items using gin (departments);
create index shop_items_sellers_idx on public.shop_items using gin (sellers);
create index shop_items_search_idx on public.shop_items using gin ((title || ' ' || coalesce(author, '')) extensions.gin_trgm_ops);

create table public.games (
  slug text primary key,
  title text not null default '',
  category text,
  thumbnail text,
  provider text,
  tags text[] not null default '{}',
  data jsonb not null
);
create index games_category_idx on public.games (category, title, slug);
create index games_tags_idx on public.games using gin (tags);
create index games_search_idx on public.games using gin (title extensions.gin_trgm_ops);

create table public.music_artists (
  id text primary key,
  source text not null default 'catalog',
  name text not null default '',
  slug text,
  track_count integer not null default 0,
  image_url text,
  data jsonb not null
);
create index music_artists_name_idx on public.music_artists (name, id);
create index music_artists_popular_idx on public.music_artists (track_count desc, id);
create index music_artists_search_idx on public.music_artists using gin (name extensions.gin_trgm_ops);

create table public.music_tracks (
  artist_id text not null,
  sort_index integer not null,
  song_id text,
  title text not null default '',
  audio_url text,
  cover text,
  data jsonb not null,
  primary key (artist_id, sort_index)
);
create index music_tracks_search_idx on public.music_tracks using gin (title extensions.gin_trgm_ops);

create table public.music_collections (
  source text not null,
  id text not null,
  title text not null default '',
  track_count integer not null default 0,
  tracks jsonb not null,
  primary key (source, id)
);

create table public.library_documents (
  source_set text not null,
  source_file text not null,
  sort_index integer not null,
  title text not null default '',
  description text,
  price text,
  pdf_url text,
  class_name text,
  resource_type text,
  subject text,
  paths text[] not null default '{}',
  data jsonb not null,
  primary key (source_set, source_file, sort_index)
);
create index library_documents_class_idx on public.library_documents (class_name, resource_type, subject);
create index library_documents_paths_idx on public.library_documents using gin (paths);
create index library_documents_search_idx on public.library_documents using gin (title extensions.gin_trgm_ops);

create table public.library_legacy_pages (
  path text primary key,
  title text,
  description text,
  mode text,
  item_count integer,
  family text,
  data jsonb not null
);

create table public.library_legacy_fragments (
  id text primary key,
  html text not null
);

create table public.freshflix_titles (
  collection text not null,
  sort_index integer not null,
  title text not null default '',
  year integer,
  vj text,
  href text,
  slug text,
  thumbnail text,
  genres text[] not null default '{}',
  tmdb_id bigint,
  data jsonb not null,
  primary key (collection, sort_index)
);
create index freshflix_titles_year_idx on public.freshflix_titles (collection, year desc nulls last, sort_index);
create index freshflix_titles_vj_idx on public.freshflix_titles (vj);
create index freshflix_titles_genres_idx on public.freshflix_titles using gin (genres);
create index freshflix_titles_search_idx on public.freshflix_titles using gin (title extensions.gin_trgm_ops);

grant all on public.catalog_import_batches, public.catalog_summaries, public.jobs, public.job_employers,
  public.shop_items, public.games, public.music_artists, public.music_tracks, public.music_collections,
  public.library_documents, public.library_legacy_pages, public.library_legacy_fragments, public.freshflix_titles
  to service_role;

alter table public.catalog_import_batches enable row level security;
alter table public.catalog_summaries enable row level security;
alter table public.jobs enable row level security;
alter table public.job_employers enable row level security;
alter table public.shop_items enable row level security;
alter table public.games enable row level security;
alter table public.music_artists enable row level security;
alter table public.music_tracks enable row level security;
alter table public.music_collections enable row level security;
alter table public.library_documents enable row level security;
alter table public.library_legacy_pages enable row level security;
alter table public.library_legacy_fragments enable row level security;
alter table public.freshflix_titles enable row level security;