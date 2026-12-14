import { Db, withRls } from "@repo/db";
import {
  organizationAuthorization,
  store,
  storeAuthorization,
} from "@repo/db/schema";
import { and, eq } from "@repo/db/pg";
import { OrgRole, roleRank } from "@repo/organization";
import { WithSupabaseUser } from "@repo/user/model";

export type UserStore = {
  storeId: string;
  storeFqdn: string;
  /** The user's highest role among the organizations that have access to the store */
  role: OrgRole;
};

/**
 * The stores the user can access, each with the user's effective role on it: a store can be
 * shared with several of the user's organizations, and the highest role wins.
 */
export async function listUserStores(
  db: Db,
  user: WithSupabaseUser,
): Promise<UserStore[]> {
  const claims = user.getClaims();

  const rows = await withRls(db, claims, (tx) =>
    tx
      .select({
        storeId: store.storeId,
        storeFqdn: store.storeFqdn,
        role: organizationAuthorization.role,
      })
      .from(store)
      .innerJoin(storeAuthorization, eq(storeAuthorization.store, store.storeId))
      .innerJoin(
        organizationAuthorization,
        and(
          eq(organizationAuthorization.organization, storeAuthorization.organization),
          eq(organizationAuthorization.user, claims.sub),
        ),
      ),
  );

  const byStore = new Map<string, UserStore>();
  for (const row of rows) {
    const current = byStore.get(row.storeId);
    if (!current || roleRank[row.role] > roleRank[current.role]) {
      byStore.set(row.storeId, row);
    }
  }

  return [...byStore.values()].sort((a, b) =>
    a.storeFqdn.localeCompare(b.storeFqdn),
  );
}

export { connectStore, getStoreAccessToken } from "./credentials";
