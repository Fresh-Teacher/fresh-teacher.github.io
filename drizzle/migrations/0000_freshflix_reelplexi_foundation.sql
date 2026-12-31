CREATE TABLE public.reelplexi_titles (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 provider_id text NOT NULL,
 kind text NOT NULL CHECK (kind IN ('movie','tv')),
 title text NOT NULL,
 year integer,
 minutes integer,
 language text NOT NULL DEFAULT '',
 genres text[] NOT NULL DEFAULT '{}',
 description text NOT NULL DEFAULT '',
 poster_url text NOT NULL DEFAULT '',
 vj text NOT NULL DEFAULT '',
 tmdb_id text,
 visible boolean NOT NULL DEFAULT false,
 synced_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (kind, provider_id)
);
CREATE INDEX reelplexi_titles_browse_idx ON public.reelplexi_titles (visible, kind, year DESC, id DESC);
CREATE INDEX reelplexi_titles_tmdb_idx ON public.reelplexi_titles (tmdb_id, kind) WHERE visible;
CREATE INDEX reelplexi_titles_vj_idx ON public.reelplexi_titles (vj, id) WHERE visible;
GRANT SELECT ON public.reelplexi_titles TO anon, authenticated;
GRANT ALL ON public.reelplexi_titles TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.reelplexi_titles_id_seq TO service_role;
ALTER TABLE public.reelplexi_titles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read published Reelplexi titles" ON public.reelplexi_titles FOR SELECT TO anon, authenticated USING (visible);
CREATE TABLE public.reelplexi_imports (
 kind text PRIMARY KEY CHECK (kind IN ('movie','tv')),
 next_page integer NOT NULL DEFAULT 1,
 status text NOT NULL DEFAULT 'awaiting_signing' CHECK (status IN ('awaiting_signing','ready','running','paused','completed','error')),
 imported integer NOT NULL DEFAULT 0,
 locked_until timestamptz,
 attempts integer NOT NULL DEFAULT 0,
 last_error text NOT NULL DEFAULT '',
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.reelplexi_imports TO service_role;
ALTER TABLE public.reelplexi_imports ENABLE ROW LEVEL SECURITY;
INSERT INTO public.reelplexi_imports (kind) VALUES ('movie'), ('tv');