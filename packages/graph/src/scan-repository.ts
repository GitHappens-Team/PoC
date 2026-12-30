import type { Db } from "@repo/db";
import { desc, eq } from "@repo/db/pg";
import { scan, scanEdge, scanNode } from "@repo/db/schema";
import { withRls, type UserRLSClaims } from "@repo/db";
import type { GraphRepository } from "./types";

export type ScanGraphRepositoryOptions = {
  storeDomain?: string;
};

type ScanNodeRow = {
  nodeId: string;
  kind: string;
  content: unknown;
};

type ScanEdgeRow = {
  sourceNodeId: string;
  targetNodeId: string;
};

function labelFor(kind: string, content: unknown, nodeId: string) {
  if (typeof content === "object" && content !== null) {
    const record = content as Record<string, unknown>;
    for (const key of ["name", "title", "displayName", "handle", "topic"]) {
      if (typeof record[key] === "string" && record[key]) {
        return record[key];
      }
    }
  }
  return `${kind}: ${nodeId}`;
}

export function createScanGraphRepository(
  db: Db,
  claims: UserRLSClaims,
  storeId: string,
  options: ScanGraphRepositoryOptions = {},
): GraphRepository {
  return {
    async listNodes() {
      return withRls(db, claims, async (tx) => {
        const [latest] = await tx
          .select({ scanId: scan.scan_id })
          .from(scan)
          .where(eq(scan.store, storeId))
          .orderBy(desc(scan.started_at))
          .limit(1);

        if (!latest) return [];

        const rows = await tx
          .select({
            nodeId: scanNode.node_id,
            kind: scanNode.kind,
            content: scanNode.content,
          })
          .from(scanNode)
          .where(eq(scanNode.scan, latest.scanId));
        const edges = await tx
          .select({
            sourceNodeId: scanEdge.sourceNodeId,
            targetNodeId: scanEdge.targetNodeId,
          })
          .from(scanEdge)
          .where(eq(scanEdge.scan, latest.scanId));

        const dependenciesByNode = new Map<string, string[]>();
        for (const edge of edges as ScanEdgeRow[]) {
          const current = dependenciesByNode.get(edge.sourceNodeId) ?? [];
          current.push(edge.targetNodeId);
          dependenciesByNode.set(edge.sourceNodeId, current);
        }

        return (rows as ScanNodeRow[]).map((row) => ({
          id: row.nodeId,
          label: labelFor(row.kind, row.content, row.nodeId),
          type: row.kind,
          metadata: row.content,
          source: "shopify",
          externalId: row.nodeId,
          storeDomain: options.storeDomain,
          dependencies: dependenciesByNode.get(row.nodeId) ?? [],
        }));
      });
    },
  };
}
