CREATE TABLE public.social_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  platform text NOT NULL DEFAULT 'youtube',
  url text NOT NULL,
  avatar_url text,
  description text,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.social_channels TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.social_channels TO authenticated;
GRANT ALL ON public.social_channels TO service_role;
ALTER TABLE public.social_channels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read channels" ON public.social_channels FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins insert channels" ON public.social_channels FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update channels" ON public.social_channels FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete channels" ON public.social_channels FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.channel_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid REFERENCES public.social_channels(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'video',
  title text NOT NULL,
  description text,
  poster_url text,
  media_url text NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX channel_items_channel_idx ON public.channel_items (channel_id, published_at DESC);
CREATE INDEX channel_items_published_idx ON public.channel_items (published_at DESC);
GRANT SELECT ON public.channel_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.channel_items TO authenticated;
GRANT ALL ON public.channel_items TO service_role;
ALTER TABLE public.channel_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read items" ON public.channel_items FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins insert items" ON public.channel_items FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update items" ON public.channel_items FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete items" ON public.channel_items FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.channel_reactions (
  item_id uuid NOT NULL REFERENCES public.channel_items(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  value smallint NOT NULL CHECK (value IN (-1, 1)),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (item_id, user_id)
);
CREATE INDEX channel_reactions_user_idx ON public.channel_reactions (user_id);
GRANT SELECT ON public.channel_reactions TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.channel_reactions TO authenticated;
GRANT ALL ON public.channel_reactions TO service_role;
ALTER TABLE public.channel_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read reactions" ON public.channel_reactions FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Own insert reactions" ON public.channel_reactions FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own update reactions" ON public.channel_reactions FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own delete reactions" ON public.channel_reactions FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.channel_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.channel_items(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  author_name text,
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 2000),
  attachment_url text,
  attachment_kind text CHECK (attachment_kind IN ('image', 'gif')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX channel_comments_item_idx ON public.channel_comments (item_id, created_at DESC);
CREATE INDEX channel_comments_user_idx ON public.channel_comments (user_id);
GRANT SELECT ON public.channel_comments TO anon, authenticated;
GRANT INSERT, DELETE ON public.channel_comments TO authenticated;
GRANT ALL ON public.channel_comments TO service_role;
ALTER TABLE public.channel_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read comments" ON public.channel_comments FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Own insert comments" ON public.channel_comments FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own or admin delete comments" ON public.channel_comments FOR DELETE TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));

INSERT INTO storage.objects (bucket_id, name) SELECT 'x','x' WHERE false;
CREATE POLICY "Public read comment images" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'comment-media');
CREATE POLICY "Members upload own comment images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'comment-media' AND (storage.foldername(name))[1] = (select auth.uid())::text);