DROP POLICY IF EXISTS "Réglages boutique lisibles par tous" ON public.shop_settings;
CREATE POLICY "Réglages boutique publics limités" ON public.shop_settings FOR SELECT USING (key IN ('banners','appearance','marketplaces'));
ALTER FUNCTION public.move_to_dlq(text,text,bigint,jsonb) SET search_path = public, pgmq;
ALTER FUNCTION public.read_email_batch(text,integer,integer) SET search_path = public, pgmq;
ALTER FUNCTION public.enqueue_email(text,jsonb) SET search_path = public, pgmq;
ALTER FUNCTION public.delete_email(text,bigint) SET search_path = public, pgmq;