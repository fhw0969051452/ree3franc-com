-- Les fichiers de la bannière restent privés : plus aucune lecture publique directe.
-- Les visiteurs reçoivent un lien temporaire délivré par la fonction serveur,
-- et seulement pour un média publié par un administrateur.
drop policy if exists "Anyone reads banner media" on storage.objects;

drop policy if exists "Admins read banner media" on storage.objects;
create policy "Admins read banner media"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'banner-media' and public.has_role(auth.uid(), 'admin'::app_role));