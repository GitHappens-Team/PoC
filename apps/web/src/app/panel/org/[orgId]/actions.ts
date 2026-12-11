"use server";

import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import * as org from "@repo/organization";
import { decorateUser } from "@repo/user/model";

export async function requireOrgMembership(orgId: string): Promise<boolean> {
  const user = decorateUser(await requireSonarSession());

  return await org.requireOrgMembership(db, user, orgId);
}
