DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM auth.users
    WHERE id = 'dedbc753-d4f8-454b-95ea-852630959d9f'::uuid
      AND lower(email) = lower('19902909a@gmail.com')
  ) THEN
    RAISE EXCEPTION 'Expected account 19902909a@gmail.com was not found with the supplied user ID';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES ('dedbc753-d4f8-454b-95ea-852630959d9f'::uuid, 'admin'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;
END
$$;
