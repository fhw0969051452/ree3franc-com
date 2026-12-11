CREATE TABLE IF NOT EXISTS public.news_cache (
  key text PRIMARY KEY,
  payload jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.news_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.news_cache FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.news_cache TO service_role;
