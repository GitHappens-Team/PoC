import * as pg from "drizzle-orm/pg-core";
import { authenticatedRole } from "drizzle-orm/supabase";
import { user } from "./user";
import { isOrgAdmin, isOrgMember } from "./rls";

// No insert policy: creating an organization together with its first Admin
// membership happens in trusted server code (plain `db`, which bypasses RLS).
export const organization = pg.pgTable(
  "sonar_organization",
  {
    organization_id: pg.uuid().primaryKey().defaultRandom(),
    name: pg.text().notNull(),
  },
  (table) => [
    pg.pgPolicy("sonar_organization_select_member", {
      for: "select",
      to: authenticatedRole,
      using: isOrgMember(table.organization_id),
    }),
    pg.pgPolicy("sonar_organization_update_admin", {
      for: "update",
      to: authenticatedRole,
      using: isOrgAdmin(table.organization_id),
      withCheck: isOrgAdmin(table.organization_id),
    }),
    pg.pgPolicy("sonar_organization_delete_admin", {
      for: "delete",
      to: authenticatedRole,
      using: isOrgAdmin(table.organization_id),
    }),
  ],
);

export const userRoleInOrganization = pg.pgEnum("sonar_user_org_role", [
  "Admin",
  "Manager",
  "Base",
]);

export const organizationAuthorization = pg.pgTable(
  "sonar_organization_authorization",
  {
    organization: pg
      .uuid()
      .notNull()
      .references(() => organization.organization_id, { onDelete: "cascade" }),
    user: pg
      .uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: userRoleInOrganization().notNull().default("Base"),
  },
  (table) => [
    pg.primaryKey({ columns: [table.user, table.organization] }),
    // Members see who else is in their organizations; only Admins manage memberships.
    pg.pgPolicy("sonar_organization_authorization_select_member", {
      for: "select",
      to: authenticatedRole,
      using: isOrgMember(table.organization),
    }),
    pg.pgPolicy("sonar_organization_authorization_insert_admin", {
      for: "insert",
      to: authenticatedRole,
      withCheck: isOrgAdmin(table.organization),
    }),
    pg.pgPolicy("sonar_organization_authorization_update_admin", {
      for: "update",
      to: authenticatedRole,
      using: isOrgAdmin(table.organization),
      withCheck: isOrgAdmin(table.organization),
    }),
    pg.pgPolicy("sonar_organization_authorization_delete_admin", {
      for: "delete",
      to: authenticatedRole,
      using: isOrgAdmin(table.organization),
    }),
  ],
);
