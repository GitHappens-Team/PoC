"use server";

import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import { listUserStores } from "@repo/store";
import { decorateUser } from "@repo/user/model";
import { notFound } from "next/navigation";
import { scanStore } from "./scan.poc.workflow";
import { start } from "workflow/api";

export async function pocStoreScan(storeId: string) {
  const session = await requireSonarSession();
  const stores = await listUserStores(db, decorateUser(session));

  const store = stores.find((s) => s.storeId === storeId);
  if (!store) notFound();

  await start(scanStore, [store, crypto.randomUUID()]);
}
