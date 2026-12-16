import { sql, type AnyColumn } from "drizzle-orm";

/**
 * The current user's role in `org`, or NULL if they aren't a member.
 * Wraps public.sonar_org_role(), defined in migrations/0004_org_role_helper.sql.
 */
export const orgRole = (org: AnyColumn) => sql`public.sonar_org_role(${org})`;

export const isOrgMember = (org: AnyColumn) => sql`${orgRole(org)} is not null`;

export const isOrgAdmin = (org: AnyColumn) => sql`${orgRole(org)} = 'Admin'`;
