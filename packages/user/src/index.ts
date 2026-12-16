import { Db, UserRLSClaims, withRls } from "@repo/db";
import { organizationAuthorization } from "@repo/db/schema";
import { eq } from "@repo/db/pg";

export async function requireOrgMembership(
  db: Db,
  userClaims: UserRLSClaims,
  orgId: string,
) {
  const authorized = await withRls(db, userClaims, async (tx) => {
    const authRow = await tx
      .select()
      .from(organizationAuthorization)
      .where(eq(organizationAuthorization.organization, orgId));

    return !!authRow[0];
  });

  return authorized;
}
