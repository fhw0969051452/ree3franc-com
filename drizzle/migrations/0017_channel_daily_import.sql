ALTER TABLE public.social_channels ADD COLUMN audience text NOT NULL DEFAULT 'owned' CHECK (audience IN ('owned','discovery')), ADD COLUMN content_kind text NOT NULL DEFAULT 'video' CHECK (content_kind IN ('video','music','film')), ADD COLUMN import_enabled boolean NOT NULL DEFAULT false, ADD COLUMN last_import_at timestamptz;
ALTER TABLE public.channel_items ADD COLUMN source_video_id text, ADD COLUMN imported_at timestamptz;
CREATE UNIQUE INDEX channel_items_import_identity ON public.channel_items(channel_id, source_video_id);
CREATE TABLE public.channel_import_runs (day date PRIMARY KEY, started_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz, report jsonb);
GRANT ALL ON public.channel_import_runs TO service_role;
ALTER TABLE public.channel_import_runs ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.claim_channel_import() RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN INSERT INTO public.channel_import_runs(day) VALUES ((now() AT TIME ZONE 'UTC')::date) ON CONFLICT DO NOTHING; RETURN FOUND; END; $$;
REVOKE ALL ON FUNCTION public.claim_channel_import() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_channel_import() TO service_role;