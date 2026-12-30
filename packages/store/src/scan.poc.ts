import { withRls, type Db } from "@repo/db";
import { scan, scanEdge, scanNode } from "@repo/db/schema";
import { count, desc, eq } from "@repo/db/pg";
import type { WithSupabaseUser } from "@repo/user/model";

export type ScanStatus = (typeof scan.$inferSelect)["status"];

export interface ScanNodeInput {
  node_id: string;
  kind: string;
  content: unknown;
}

export interface ScanEdgeInput {
  sourceNodeId: string;
  targetNodeId: string;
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

export async function saveScanEdges(
  db: Db,
  scanId: string,
  edges: ScanEdgeInput[],
) {
  if (edges.length === 0) return;
  await db
    .insert(scanEdge)
    .values(
      edges.map((edge) => ({
        scan: scanId,
        sourceNodeId: edge.sourceNodeId,
        targetNodeId: edge.targetNodeId,
      })),
    )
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

/** The store's latest scans the user can see (RLS), newest first, with how many nodes each saved. */
export async function listStoreScans(
  db: Db,
  user: WithSupabaseUser,
  storeId: string,
  limit = 10,
) {
  return withRls(db, user.getClaims(), (tx) =>
    tx
      .select({
        scanId: scan.scan_id,
        status: scan.status,
        startedAt: scan.started_at,
        concludedAt: scan.concluded_at,
        nodes: count(scanNode.node_id),
      })
      .from(scan)
      .leftJoin(scanNode, eq(scanNode.scan, scan.scan_id))
      .where(eq(scan.store, storeId))
      .groupBy(scan.scan_id)
      .orderBy(desc(scan.started_at))
      .limit(limit),
  );
}

export type StoreScan = Awaited<ReturnType<typeof listStoreScans>>[number];
