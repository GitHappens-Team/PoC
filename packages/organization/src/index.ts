import { Db, UserRLSClaims, withRls } from "@repo/db";
import { organizationAuthorization } from "@repo/db/schema";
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
