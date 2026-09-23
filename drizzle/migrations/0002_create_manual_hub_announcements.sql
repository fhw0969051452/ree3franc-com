CREATE TABLE public.manual_hub_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  hub_type text NOT NULL CHECK (hub_type IN ('train', 'ferry', 'both')),
  place text NOT NULL,
  message text NOT NULL,
  language text NOT NULL DEFAULT 'fr-FR',
  voice_id text NOT NULL DEFAULT 'auto',
  ambience text NOT NULL DEFAULT 'positive',
  scheduled_date date,
  start_time time without time zone,
  end_time time without time zone,
  is_enabled boolean NOT NULL DEFAULT true,
  priority integer NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.manual_hub_announcements TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.manual_hub_announcements TO authenticated;
GRANT ALL ON public.manual_hub_announcements TO service_role;

ALTER TABLE public.manual_hub_announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read enabled manual hub announcements"
ON public.manual_hub_announcements
FOR SELECT
TO public
USING (is_enabled = true);

CREATE POLICY "Admins can read all manual hub announcements"
ON public.manual_hub_announcements
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can insert manual hub announcements"
ON public.manual_hub_announcements
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can update manual hub announcements"
ON public.manual_hub_announcements
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can delete manual hub announcements"
ON public.manual_hub_announcements
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE INDEX manual_hub_announcements_schedule_idx
ON public.manual_hub_announcements (hub_type, is_enabled, scheduled_date, start_time, end_time, priority DESC);

CREATE TRIGGER manual_hub_announcements_touch
BEFORE UPDATE ON public.manual_hub_announcements
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();