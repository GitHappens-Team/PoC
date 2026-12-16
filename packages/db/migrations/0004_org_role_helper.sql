-- The current user's role in an organization, or NULL if they aren't a member.
-- RLS policies call this instead of querying sonar_organization_authorization directly:
-- a policy on that table that queried the same table would recurse forever.
-- security definer: reads memberships without going through their RLS.
-- search_path = '': prevents search-path hijacking, so every name is fully qualified.
-- drizzle-kit doesn't track functions: this file is its only definition.
CREATE OR REPLACE FUNCTION public.sonar_org_role(org uuid)
RETURNS public.sonar_user_org_role
LANGUAGE sql
STABLE
SECURITY DEFINER SET search_path = ''
AS $$
  SELECT role
  FROM public.sonar_organization_authorization
  WHERE organization = org
    AND "user" = (SELECT auth.uid());
$$;
--> statement-breakpoint

-- Policies run as the querying role, so authenticated must be able to call it; nobody else needs to.
REVOKE EXECUTE ON FUNCTION public.sonar_org_role(uuid) FROM PUBLIC, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.sonar_org_role(uuid) TO authenticated;
