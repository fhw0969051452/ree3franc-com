DROP POLICY "Admins manage benefit redemptions" ON public.shop_benefit_redemptions;
CREATE POLICY "Admins read benefit redemptions" ON public.shop_benefit_redemptions FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
REVOKE INSERT, UPDATE, DELETE ON public.shop_benefit_redemptions FROM authenticated, anon;