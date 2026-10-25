ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_paused boolean NOT NULL DEFAULT false;

ALTER TABLE public.pages
  DROP CONSTRAINT IF EXISTS pages_created_by_fkey,
  ADD CONSTRAINT pages_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.media_library
  DROP CONSTRAINT IF EXISTS media_library_uploaded_by_fkey,
  ADD CONSTRAINT media_library_uploaded_by_fkey
    FOREIGN KEY (uploaded_by) REFERENCES auth.users(id) ON DELETE SET NULL;
