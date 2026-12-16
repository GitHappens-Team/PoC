import { Db, UserRLSClaims, withRls } from "@repo/db";
import { organization, organizationAuthorization } from "@repo/db/schema";
import { eq } from "@repo/db/pg";
import { WithSupabaseUser } from "@repo/user/model";

export async function requireOrgMembership(
  db: Db,
  user: WithSupabaseUser,
  orgId: string,
) {
  const authorized = await withRls(db, user.getClaims(), async (tx) => {
    const authRow = await tx
      .select()
      .from(organizationAuthorization)
      .where(eq(organizationAuthorization.organization, orgId));

    return !!authRow[0];
  });

  return authorized;
}

export type UserOrganization = {
  organizationId: string;
  name: string;
  role: OrgRole;
};

/** The organizations the user is a member of, with their role in each */
export async function listUserOrganizations(
  db: Db,
  user: WithSupabaseUser,
): Promise<UserOrganization[]> {
  const claims = user.getClaims();

  const rows = await withRls(db, claims, (tx) =>
    tx
      .select({
        organizationId: organization.organization_id,
        name: organization.name,
        role: organizationAuthorization.role,
      })
      .from(organizationAuthorization)
      .innerJoin(
        organization,
        eq(organization.organization_id, organizationAuthorization.organization),
      )
      .where(eq(organizationAuthorization.user, claims.sub)),
  );

  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

export type OrgRole = "Admin" | "Manager" | "Base";

/** Higher means more privileges, to compare the roles a user has across organizations */
export const roleRank: Record<OrgRole, number> = {
  Admin: 2,
  Manager: 1,
  Base: 0,
};
