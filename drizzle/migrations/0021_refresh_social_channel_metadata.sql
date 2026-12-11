UPDATE public.social_channels AS channel
SET
  name = metadata.name,
  profile = COALESCE(channel.profile, '{}'::jsonb) || jsonb_build_object('handle', metadata.handle)
FROM (
  VALUES
    ('d386e30f-fdb4-4c78-aa2e-dbe4440b10e5', 'Coass cc & Coass cc Londona Squad「団 画', '@Coasscc.CoassccLondonaSquad'),
    ('52b3cd5b-b823-442b-bcf8-617eac438935', '@yinwinwloTOKYOSQUAD', '@yinwiwloPRADOOAQUANDË'),
    ('a27fb59e-f620-4af2-ae47-fc3da009f183', 'yinwinwloTOKYOSQUAD「団 画', '@yinwinwloTOKYOSQUAD'),
    ('55440901-29b6-45e7-88e9-b443ae481eac', '愛S O I H A LL愛j「団 画', '@愛SOIHALL愛愛a愛b愛o愛p'),
    ('397e0899-11a9-4613-97d1-a1e16fc2ec9f', '愛a愛b愛o愛pluxce「団 画', '@愛a愛b愛o愛pluxce'),
    ('e0086776-087c-4359-8cc4-26aded68839e', 'l_愛y愛yl愛a愛b愛o「団 画', '@l_愛y愛yl愛a愛b愛o愛')
) AS metadata(id, name, handle)
WHERE channel.id = metadata.id::uuid
  AND channel.platform = 'youtube';

UPDATE public.channel_items
SET
  title = '「団 画',
  description = '「団 画' || repeat(E'\n', 19) || 'T206DSGVY'
WHERE channel_id = 'a27fb59e-f620-4af2-ae47-fc3da009f183'::uuid
  AND source_video_id = 'MK4KJoZ4c08'
  AND media_url = 'https://www.youtube.com/watch?v=MK4KJoZ4c08';

UPDATE public.channel_items
SET
  title = '「団 画',
  description = '「団 画' || repeat(E'\n', 11) || 'T206DSGVY'
WHERE channel_id = 'a27fb59e-f620-4af2-ae47-fc3da009f183'::uuid
  AND source_video_id = 'AT-OXvZM5RY'
  AND media_url = 'https://www.youtube.com/watch?v=AT-OXvZM5RY';
