-- Mirror every Supabase Auth user into public.sonar_user.
-- Inserts are handled by the trigger below; deletions by the
-- ON DELETE CASCADE foreign key on sonar_user.id.
-- drizzle-kit doesn't track functions or triggers: this file is their only definition.

-- security definer: Supabase Auth inserts as supabase_auth_admin, which can't write to public.
-- search_path = '': prevents search-path hijacking, so every name below is fully qualified.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.sonar_user (id) VALUES (NEW.id);
  RETURN NEW;
END;
$$;
--> statement-breakpoint

-- Only the trigger may call this function, not API clients.
REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
--> statement-breakpoint

-- Backfill users that signed up before this migration.
INSERT INTO public.sonar_user (id)
SELECT id FROM auth.users
ON CONFLICT (id) DO NOTHING;
