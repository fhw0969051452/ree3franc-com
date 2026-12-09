CREATE TABLE public.theme_news_articles (
  link text PRIMARY KEY,
  theme_id text NOT NULL,
  article jsonb NOT NULL,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.theme_news_articles TO anon, authenticated;
GRANT ALL ON public.theme_news_articles TO service_role;
ALTER TABLE public.theme_news_articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can read theme news" ON public.theme_news_articles FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX theme_news_articles_theme_idx ON public.theme_news_articles (theme_id, published_at DESC);