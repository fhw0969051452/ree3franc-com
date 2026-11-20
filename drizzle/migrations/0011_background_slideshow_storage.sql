CREATE OR REPLACE FUNCTION public.is_published_background_file(_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.site_appearance a
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.value->'uploads', '[]'::jsonb)) u
    WHERE a.id = 'background_scenes'
      AND (u->>'path' = _name OR u->>'posterPath' = _name)
  )
$$;

GRANT EXECUTE ON FUNCTION public.is_published_background_file(text) TO anon, authenticated;

CREATE POLICY "Admins upload background slideshow"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'background-slideshow' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update background slideshow"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'background-slideshow' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins delete background slideshow"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'background-slideshow' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins read background slideshow"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'background-slideshow' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Visitors read published background slideshow"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'background-slideshow' AND public.is_published_background_file(name));