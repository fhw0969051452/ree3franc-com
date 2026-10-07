CREATE TABLE public.site_appearance (
  id text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_appearance TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_appearance TO authenticated;
GRANT ALL ON public.site_appearance TO service_role;
ALTER TABLE public.site_appearance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads appearance" ON public.site_appearance FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins manage appearance" ON public.site_appearance FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone reads banner media" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'banner-media');
CREATE POLICY "Admins upload banner media" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'banner-media' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update banner media" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'banner-media' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete banner media" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'banner-media' AND public.has_role(auth.uid(), 'admin'));