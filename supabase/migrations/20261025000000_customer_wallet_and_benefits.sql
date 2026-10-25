-- Customer account improvements: saved contact details, private order history,
-- gift-card balances and coupon redemptions.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS shipping_address text,
  ADD COLUMN IF NOT EXISTS shipping_city text,
  ADD COLUMN IF NOT EXISTS shipping_postal_code text,
  ADD COLUMN IF NOT EXISTS shipping_country text;

ALTER TABLE public.shop_orders
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS subtotal numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS coupon_discount_cents integer NOT NULL DEFAULT 0 CHECK (coupon_discount_cents >= 0),
  ADD COLUMN IF NOT EXISTS gift_card_discount_cents integer NOT NULL DEFAULT 0 CHECK (gift_card_discount_cents >= 0),
  ADD COLUMN IF NOT EXISTS cancel_token_hash text;

CREATE INDEX IF NOT EXISTS shop_orders_user_created_idx
  ON public.shop_orders (user_id, created_at DESC);

CREATE POLICY "Clients lisent leurs commandes boutique" ON public.shop_orders
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.shop_benefit_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash text NOT NULL UNIQUE,
  kind text NOT NULL CHECK (kind IN ('coupon', 'gift_card')),
  active boolean NOT NULL DEFAULT true,
  discount_type text CHECK (discount_type IN ('percent', 'fixed')),
  discount_value integer CHECK (discount_value IS NULL OR discount_value <= 10000000),
  minimum_order_cents integer NOT NULL DEFAULT 0 CHECK (minimum_order_cents >= 0 AND minimum_order_cents <= 10000000),
  balance_cents integer NOT NULL DEFAULT 0 CHECK (balance_cents >= 0 AND balance_cents <= 10000000),
  max_redemptions integer CHECK (max_redemptions IS NULL OR max_redemptions > 0),
  redemption_count integer NOT NULL DEFAULT 0 CHECK (redemption_count >= 0),
  owner_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT shop_benefit_kind_values CHECK (
    (kind = 'coupon' AND discount_type IS NOT NULL AND discount_value > 0 AND balance_cents = 0)
    OR (kind = 'gift_card' AND discount_type IS NULL AND discount_value IS NULL AND minimum_order_cents = 0)
  ),
  CONSTRAINT shop_coupon_percent_range CHECK (
    kind <> 'coupon' OR discount_type <> 'percent' OR discount_value <= 100
  )
);

CREATE TABLE IF NOT EXISTS public.shop_benefit_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text NOT NULL REFERENCES public.shop_orders(id) ON DELETE CASCADE,
  benefit_id uuid NOT NULL REFERENCES public.shop_benefit_codes(id),
  kind text NOT NULL CHECK (kind IN ('coupon', 'gift_card')),
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  status text NOT NULL CHECK (status IN ('reserved', 'captured', 'released')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, benefit_id)
);

ALTER TABLE public.shop_benefit_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_benefit_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage customer benefit codes" ON public.shop_benefit_codes
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Clients read their gift card balances" ON public.shop_benefit_codes
  FOR SELECT TO authenticated USING (kind = 'gift_card' AND owner_user_id = auth.uid());
CREATE POLICY "Admins manage benefit redemptions" ON public.shop_benefit_redemptions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.claim_shop_gift_card(p_code_hash text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  card public.shop_benefit_codes%ROWTYPE;
  claimant uuid := auth.uid();
BEGIN
  IF claimant IS NULL THEN RAISE EXCEPTION 'authentication_required'; END IF;
  SELECT * INTO card FROM public.shop_benefit_codes
    WHERE code_hash = p_code_hash AND kind = 'gift_card' FOR UPDATE;
  IF NOT FOUND OR NOT card.active OR (card.expires_at IS NOT NULL AND card.expires_at <= now()) THEN
    RAISE EXCEPTION 'gift_card_invalid';
  END IF;
  IF card.owner_user_id IS NOT NULL AND card.owner_user_id <> claimant THEN
    RAISE EXCEPTION 'gift_card_already_claimed';
  END IF;
  UPDATE public.shop_benefit_codes SET owner_user_id = claimant WHERE id = card.id;
  RETURN jsonb_build_object('id', card.id, 'balance_cents', card.balance_cents);
END;
$$;

CREATE OR REPLACE FUNCTION public.prepare_shop_checkout(
  p_order jsonb,
  p_user_id uuid,
  p_coupon_hash text DEFAULT NULL,
  p_gift_card_id uuid DEFAULT NULL,
  p_gift_card_hash text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  coupon public.shop_benefit_codes%ROWTYPE;
  gift_card public.shop_benefit_codes%ROWTYPE;
  subtotal_cents integer := greatest(0, (round(coalesce((p_order->>'subtotal')::numeric, 0) * 100))::integer);
  coupon_cents integer := 0;
  gift_cents integer := 0;
  due_cents integer;
  order_id text := p_order->>'id';
  payment_method text := p_order->>'payment';
  valid_coupon boolean := false;
BEGIN
  IF order_id IS NULL OR jsonb_typeof(p_order->'lines') <> 'array' OR jsonb_array_length(p_order->'lines') = 0 THEN
    RAISE EXCEPTION 'invalid_order';
  END IF;

  IF nullif(p_coupon_hash, '') IS NOT NULL THEN
    SELECT * INTO coupon FROM public.shop_benefit_codes
      WHERE code_hash = p_coupon_hash AND kind = 'coupon' FOR UPDATE;
    IF NOT FOUND OR NOT coupon.active OR (coupon.expires_at IS NOT NULL AND coupon.expires_at <= now())
      OR (coupon.max_redemptions IS NOT NULL AND coupon.redemption_count >= coupon.max_redemptions)
      OR subtotal_cents < coupon.minimum_order_cents THEN
      RAISE EXCEPTION 'coupon_invalid';
    END IF;
    coupon_cents := CASE coupon.discount_type
      WHEN 'percent' THEN floor(subtotal_cents * coupon.discount_value / 100.0)::integer
      ELSE coupon.discount_value
    END;
    coupon_cents := least(subtotal_cents, greatest(0, coupon_cents));
    valid_coupon := coupon_cents > 0;
    IF valid_coupon THEN
      UPDATE public.shop_benefit_codes SET redemption_count = redemption_count + 1 WHERE id = coupon.id;
    END IF;
  END IF;

  due_cents := greatest(0, subtotal_cents - coupon_cents);
  IF p_gift_card_id IS NOT NULL OR nullif(p_gift_card_hash, '') IS NOT NULL THEN
    SELECT * INTO gift_card FROM public.shop_benefit_codes
      WHERE kind = 'gift_card' AND active
        AND (expires_at IS NULL OR expires_at > now())
        AND ((p_gift_card_id IS NOT NULL AND id = p_gift_card_id AND p_user_id IS NOT NULL AND owner_user_id = p_user_id)
          OR (p_gift_card_hash IS NOT NULL AND code_hash = p_gift_card_hash AND (owner_user_id IS NULL OR owner_user_id = p_user_id)))
      FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'gift_card_invalid'; END IF;
    gift_cents := least(due_cents, gift_card.balance_cents);
    IF gift_cents > 0 THEN
      UPDATE public.shop_benefit_codes SET balance_cents = balance_cents - gift_cents WHERE id = gift_card.id;
    END IF;
  END IF;

  due_cents := greatest(0, due_cents - gift_cents);
  INSERT INTO public.shop_orders
    (id, user_id, status, payment, total, subtotal, currency, customer, lines, note, coupon_discount_cents, gift_card_discount_cents, cancel_token_hash)
  VALUES
    (order_id, p_user_id, CASE WHEN due_cents = 0 THEN 'paid' ELSE 'pending_payment' END,
     payment_method, due_cents / 100.0, subtotal_cents / 100.0, 'EUR',
     p_order->'customer', p_order->'lines', nullif(p_order->>'note', ''),
     coupon_cents, gift_cents, p_order->>'cancel_token_hash');

  IF valid_coupon THEN
    INSERT INTO public.shop_benefit_redemptions (order_id, benefit_id, kind, amount_cents, status)
      VALUES (order_id, coupon.id, 'coupon', coupon_cents, CASE WHEN due_cents = 0 THEN 'captured' ELSE 'reserved' END);
  END IF;
  IF gift_cents > 0 THEN
    INSERT INTO public.shop_benefit_redemptions (order_id, benefit_id, kind, amount_cents, status)
      VALUES (order_id, gift_card.id, 'gift_card', gift_cents, CASE WHEN due_cents = 0 THEN 'captured' ELSE 'reserved' END);
  END IF;

  RETURN jsonb_build_object(
    'order_id', order_id,
    'subtotal_cents', subtotal_cents,
    'coupon_discount_cents', coupon_cents,
    'gift_card_discount_cents', gift_cents,
    'total_cents', due_cents
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.release_shop_order_benefits()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'paid' AND OLD.status IS DISTINCT FROM NEW.status THEN
    UPDATE public.shop_benefit_redemptions SET status = 'captured'
      WHERE order_id = NEW.id AND status = 'reserved';
  ELSIF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM NEW.status THEN
    UPDATE public.shop_benefit_codes code
      SET balance_cents = code.balance_cents + redemption.amount_cents
      FROM public.shop_benefit_redemptions redemption
      WHERE redemption.order_id = NEW.id AND redemption.kind = 'gift_card'
        AND redemption.status = 'reserved' AND code.id = redemption.benefit_id;
    UPDATE public.shop_benefit_codes code
      SET redemption_count = greatest(0, code.redemption_count - 1)
      FROM public.shop_benefit_redemptions redemption
      WHERE redemption.order_id = NEW.id AND redemption.kind = 'coupon'
        AND redemption.status = 'reserved' AND code.id = redemption.benefit_id;
    UPDATE public.shop_benefit_redemptions SET status = 'released'
      WHERE order_id = NEW.id AND status = 'reserved';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS shop_order_benefits_status ON public.shop_orders;
CREATE TRIGGER shop_order_benefits_status
  AFTER UPDATE OF status ON public.shop_orders
  FOR EACH ROW EXECUTE FUNCTION public.release_shop_order_benefits();

REVOKE ALL ON FUNCTION public.claim_shop_gift_card(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_shop_gift_card(text) TO authenticated;
REVOKE ALL ON FUNCTION public.prepare_shop_checkout(jsonb, uuid, text, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prepare_shop_checkout(jsonb, uuid, text, uuid, text) TO service_role;
REVOKE ALL ON FUNCTION public.release_shop_order_benefits() FROM PUBLIC, anon, authenticated;
