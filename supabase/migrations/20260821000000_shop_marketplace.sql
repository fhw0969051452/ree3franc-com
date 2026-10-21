-- Boutique : produits, réglages (bannières/apparence), commandes, médias.
-- Lecture publique du catalogue ; TOUTE écriture et la lecture des commandes sont réservées au rôle admin.

CREATE TABLE IF NOT EXISTS public.shop_products (
  id text PRIMARY KEY,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.shop_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.shop_orders (
  id text PRIMARY KEY,
  status text NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment','paid','shipped','cancelled')),
  payment text NOT NULL,
  total numeric(10,2) NOT NULL CHECK (total >= 0),
  currency text NOT NULL DEFAULT 'EUR',
  customer jsonb NOT NULL,
  lines jsonb NOT NULL,
  note text,
  provider_ref text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.shop_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Catalogue lisible par tous" ON public.shop_products FOR SELECT USING (true);
CREATE POLICY "Admins gèrent les produits" ON public.shop_products FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Réglages boutique lisibles par tous" ON public.shop_settings FOR SELECT USING (true);
CREATE POLICY "Admins gèrent les réglages" ON public.shop_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Commandes : aucune policy publique. Création/paiement via l'edge function (service role) ; lecture/maj admin uniquement.
CREATE POLICY "Admins lisent les commandes" ON public.shop_orders FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins modifient les commandes" ON public.shop_orders FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins suppriment les commandes" ON public.shop_orders FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Médias de la boutique : lecture publique, écriture admin.
INSERT INTO storage.buckets (id, name, public) VALUES ('shop-media', 'shop-media', true) ON CONFLICT (id) DO NOTHING;
CREATE POLICY "Médias boutique lisibles" ON storage.objects FOR SELECT USING (bucket_id = 'shop-media');
CREATE POLICY "Admins ajoutent des médias boutique" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'shop-media' AND public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins modifient des médias boutique" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'shop-media' AND public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins suppriment des médias boutique" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'shop-media' AND public.has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.shop_touch_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
CREATE TRIGGER shop_products_touch BEFORE UPDATE ON public.shop_products FOR EACH ROW EXECUTE FUNCTION public.shop_touch_updated_at();
CREATE TRIGGER shop_settings_touch BEFORE UPDATE ON public.shop_settings FOR EACH ROW EXECUTE FUNCTION public.shop_touch_updated_at();
CREATE TRIGGER shop_orders_touch BEFORE UPDATE ON public.shop_orders FOR EACH ROW EXECUTE FUNCTION public.shop_touch_updated_at();

-- Pour vous désigner administrateur (remplacez l'e-mail, à exécuter une seule fois dans l'éditeur SQL) :
--   INSERT INTO public.user_roles (user_id, role) SELECT id, 'admin' FROM auth.users WHERE email = 'VOTRE@EMAIL' ON CONFLICT DO NOTHING;
