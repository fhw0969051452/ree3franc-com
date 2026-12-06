CREATE OR REPLACE FUNCTION public.is_published_comment_image(_name text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.channel_comments c WHERE c.attachment_kind = 'image' AND c.attachment_url = 'storage:' || _name)
$$;
REVOKE EXECUTE ON FUNCTION public.is_published_comment_image(text) FROM public;
GRANT EXECUTE ON FUNCTION public.is_published_comment_image(text) TO anon, authenticated, service_role;
DROP POLICY IF EXISTS "Read own or published comment images" ON storage.objects;
CREATE POLICY "Members read own comment images" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'comment-media' AND owner_id = (SELECT auth.uid()::text));
CREATE POLICY "Anyone reads images attached to comments" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'comment-media' AND public.is_published_comment_image(name));