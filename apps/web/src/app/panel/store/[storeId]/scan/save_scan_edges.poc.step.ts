import { db } from "@/lib/db";
import { scanNode } from "@repo/db/schema";
import { eq } from "@repo/db/pg";
import { saveScanEdges } from "@repo/store/scan.poc";

const SHOPIFY_GID = /^gid:\/\/shopify\/[^\s]+$/;

function findShopifyGids(value: unknown): Set<string> {
  const ids = new Set<string>();

  function visit(current: unknown) {
    if (typeof current === "string") {
      if (SHOPIFY_GID.test(current)) ids.add(current);
      return;
    }
    if (Array.isArray(current)) {
      for (const item of current) visit(item);
      return;
    }
    if (typeof current === "object" && current !== null) {
      for (const item of Object.values(current)) visit(item);
    }
  }

  visit(value);
  return ids;
}

/** Derives edges only where one scanned node explicitly references another scanned node. */
export async function saveScanEdgesForRecord(scanId: string) {
  "use step";

  const nodes = await db
    .select({
      nodeId: scanNode.node_id,
      content: scanNode.content,
    })
    .from(scanNode)
    .where(eq(scanNode.scan, scanId));

  const nodeIds = new Set(nodes.map((node) => node.nodeId));
  const edges = [];

  for (const node of nodes) {
    for (const referencedId of findShopifyGids(node.content)) {
      if (nodeIds.has(referencedId) && referencedId !== node.nodeId) {
        edges.push({
          sourceNodeId: node.nodeId,
          targetNodeId: referencedId,
        });
      }
    }
  }

  await saveScanEdges(db, scanId, edges);
  return edges.length;
}
