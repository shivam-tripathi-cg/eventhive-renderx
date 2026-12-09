CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_id uuid := auth.uid();
BEGIN
  IF caller_id IS NULL THEN
    RETURN false;
  END IF;

  IF _user_id IS DISTINCT FROM caller_id AND NOT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = caller_id AND role = 'admin'
  ) THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  );
END;
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_verified(_uid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  caller_id uuid := auth.uid();
BEGIN
  IF caller_id IS NULL OR _uid IS DISTINCT FROM caller_id THEN
    RETURN false;
  END IF;

  RETURN public.has_role(_uid, 'admin') OR EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN auth.users u ON u.id = p.id
    WHERE p.id = _uid AND u.email_confirmed_at IS NOT NULL
  );
END;
$$;
REVOKE ALL ON FUNCTION public.is_verified(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_verified(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.claim_admin(_passcode text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin');
END;
$$;
REVOKE ALL ON FUNCTION public.claim_admin(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.change_admin_passcode(_current text, _new text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN false;
END;
$$;
REVOKE ALL ON FUNCTION public.change_admin_passcode(text, text) FROM PUBLIC, anon, authenticated;

UPDATE public.admin_settings
SET passcode_hash = extensions.crypt(encode(extensions.gen_random_bytes(32), 'hex'), extensions.gen_salt('bf'))
WHERE id = 1;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.book_event(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.book_event(text, text) TO authenticated;
REVOKE ALL ON FUNCTION public.verify_pass(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_pass(text) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_list_users() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;