import type { Db } from "@repo/db";
import { scan, scanNode } from "@repo/db/schema";
import { eq } from "@repo/db/pg";

export type ScanStatus = (typeof scan.$inferSelect)["status"];

export interface ScanNodeInput {
  node_id: string;
  kind: string;
  content: unknown;
}

// Called from workflow steps, which can retry: every write here is safe to repeat.

export async function createScan(
  db: Db,
  input: { scanId: string; storeId: string },
) {
  await db
    .insert(scan)
    .values({ scan_id: input.scanId, store: input.storeId })
    .onConflictDoNothing();
}

export async function setScanRunId(db: Db, scanId: string, runId: string) {
  await db.update(scan).set({ run_id: runId }).where(eq(scan.scan_id, scanId));
}

export async function saveScanNodes(
  db: Db,
  scanId: string,
  nodes: ScanNodeInput[],
) {
  if (nodes.length === 0) return;
  await db
    .insert(scanNode)
    .values(nodes.map((node) => ({ ...node, scan: scanId })))
    .onConflictDoNothing();
}

export async function concludeScan(
  db: Db,
  scanId: string,
  status: Exclude<ScanStatus, "running">,
) {
  await db
    .update(scan)
    .set({ status, concluded_at: new Date() })
    .where(eq(scan.scan_id, scanId));
}

