DROP POLICY IF EXISTS "Public read comment images" ON storage.objects;
CREATE POLICY "Read own or published comment images" ON storage.objects
FOR SELECT TO anon, authenticated
USING (
  bucket_id = 'comment-media' AND (
    owner_id = (select auth.uid()::text)
    OR EXISTS (
      SELECT 1 FROM public.channel_comments c
      WHERE c.attachment_kind = 'image' AND c.attachment_url = 'storage:' || storage.objects.name
    )
  )
);