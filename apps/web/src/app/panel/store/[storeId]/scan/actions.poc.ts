"use server";

import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import { listUserStores } from "@repo/store";
import {
  concludeScan,
  createScan,
  setScanRunId,
} from "@repo/store/scan.poc";
import { decorateUser } from "@repo/user/model";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { scanStore, type ScanMode } from "./scan.poc.workflow";
import { start } from "workflow/api";

const MODES: ScanMode[] = ["real", "mock", "stress", "flaky"];
const MAX_PAGES = 100;

export async function pocStoreScan(
  storeId: string,
  mode: ScanMode = "real",
  pages = 1,
) {
  // Server actions can be called with any arguments: check them.
  if (!MODES.includes(mode)) throw new Error(`Unknown scan mode: ${mode}`);
  if (!Number.isInteger(pages) || pages < 1 || pages > MAX_PAGES)
    throw new Error(`pages must be 1-${MAX_PAGES}`);

  const session = await requireSonarSession();
  const stores = await listUserStores(db, decorateUser(session));

  const store = stores.find((s) => s.storeId === storeId);
  if (!store) notFound();

  // The row exists before the run starts, so the monitor shows the scan right away.
  const scanId = crypto.randomUUID();
  await createScan(db, { scanId, storeId });

  let runId: string;
  try {
    runId = (await start(scanStore, [store, scanId, mode, pages])).runId;
  } catch (error) {
    await concludeScan(db, scanId, "failed");
    throw error;
  }
  await setScanRunId(db, scanId, runId);

  revalidatePath(`/panel/store/${storeId}/scan`);
}
