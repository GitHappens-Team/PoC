"use server";

import { redirect } from "next/navigation";
import { and, eq } from "@repo/db/pg";
import {
  organizationAuthorization,
  store,
  storeAuthorization,
  storeRemovalLog,
} from "@repo/db/schema";
import { listUserStores } from "@repo/store";
import { decorateUser } from "@repo/user/model";
import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";

export type RemoveStoreState = { error?: string };
const UUID = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

/** Removes a store only when the user administers every organization linked to it. */
export async function removeStore(
  _previous: RemoveStoreState,
  formData: FormData,
): Promise<RemoveStoreState> {
  const session = await requireSonarSession();
  const storeId = formData.get("storeId");
  if (typeof storeId !== "string" || !UUID.test(storeId)) {
    return { error: "The store could not be found." };
  }

  const actor = session.internal.user.id;
  const removed = await db.transaction(async (tx) => {
    const authorizations = await tx
      .select({
        organization: storeAuthorization.organization,
        storeFqdn: store.storeFqdn,
        role: organizationAuthorization.role,
      })
      .from(storeAuthorization)
      .innerJoin(store, eq(store.storeId, storeAuthorization.store))
      .leftJoin(
        organizationAuthorization,
        and(
          eq(organizationAuthorization.organization, storeAuthorization.organization),
          eq(organizationAuthorization.user, actor),
        ),
      )
      .where(eq(storeAuthorization.store, storeId));

    // A store shared across organizations is deleted globally.
    if (
      authorizations.length === 0 ||
      authorizations.some(({ role }) => role !== "Admin")
    ) {
      return false;
    }

    const [deleted] = await tx
      .delete(store)
      .where(eq(store.storeId, storeId))
      .returning({ storeId: store.storeId });
    if (!deleted) return false;

    await tx.insert(storeRemovalLog).values(
      authorizations.map(({ organization, storeFqdn }) => ({
        storeId,
        storeFqdn,
        organization,
        actor,
      })),
    );
    return true;
  });

  if (!removed) {
    return {
      error:
        "You must be an Admin of every organization linked to this store to remove it.",
    };
  }

  // /panel is a GET-only route handler; redirect directly to its destination.
  const [first] = await listUserStores(db, decorateUser(session));
  redirect(first ? `/panel/store/${first.storeId}` : "/panel/store/new");
}
