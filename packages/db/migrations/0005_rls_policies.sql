ALTER TABLE "sonar_organization" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sonar_organization_authorization" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sonar_user" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sonar_store" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sonar_store_authorization" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "sonar_organization_select_member" ON "sonar_organization" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.sonar_org_role("sonar_organization"."organization_id") is not null);--> statement-breakpoint
CREATE POLICY "sonar_organization_update_admin" ON "sonar_organization" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (public.sonar_org_role("sonar_organization"."organization_id") = 'Admin') WITH CHECK (public.sonar_org_role("sonar_organization"."organization_id") = 'Admin');--> statement-breakpoint
CREATE POLICY "sonar_organization_delete_admin" ON "sonar_organization" AS PERMISSIVE FOR DELETE TO "authenticated" USING (public.sonar_org_role("sonar_organization"."organization_id") = 'Admin');--> statement-breakpoint
CREATE POLICY "sonar_organization_authorization_select_member" ON "sonar_organization_authorization" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.sonar_org_role("sonar_organization_authorization"."organization") is not null);--> statement-breakpoint
CREATE POLICY "sonar_organization_authorization_insert_admin" ON "sonar_organization_authorization" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (public.sonar_org_role("sonar_organization_authorization"."organization") = 'Admin');--> statement-breakpoint
CREATE POLICY "sonar_organization_authorization_update_admin" ON "sonar_organization_authorization" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (public.sonar_org_role("sonar_organization_authorization"."organization") = 'Admin') WITH CHECK (public.sonar_org_role("sonar_organization_authorization"."organization") = 'Admin');--> statement-breakpoint
CREATE POLICY "sonar_organization_authorization_delete_admin" ON "sonar_organization_authorization" AS PERMISSIVE FOR DELETE TO "authenticated" USING (public.sonar_org_role("sonar_organization_authorization"."organization") = 'Admin');--> statement-breakpoint
CREATE POLICY "sonar_user_select_self" ON "sonar_user" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("sonar_user"."id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "sonar_store_select_member" ON "sonar_store" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (
        select 1 from public.sonar_store_authorization sa
        where sa.store = "sonar_store"."storeId"
          and public.sonar_org_role(sa.organization) is not null
      ));--> statement-breakpoint
CREATE POLICY "sonar_store_authorization_select_member" ON "sonar_store_authorization" AS PERMISSIVE FOR SELECT TO "authenticated" USING (public.sonar_org_role("sonar_store_authorization"."organization") is not null);