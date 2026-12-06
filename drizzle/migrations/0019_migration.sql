ALTER TABLE public.social_channels ADD COLUMN IF NOT EXISTS profile jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.channel_items ADD COLUMN IF NOT EXISTS duration_sec integer;