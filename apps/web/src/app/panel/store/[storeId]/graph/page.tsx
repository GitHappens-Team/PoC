import { notFound } from "next/navigation";
import {
  createScanGraphRepository,
  executeGraphQuery,
} from "@repo/graph";
import { listUserStores } from "@repo/store";
import { decorateUser } from "@repo/user/model";
import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import {
  DependencyGraph,
  type DependencyGraphEdge,
  type DependencyGraphNode,
} from "./dependency-graph";

export default async function StoreDependencyGraph({
  params,
}: PageProps<"/panel/store/[storeId]/graph">) {
  const { storeId } = await params;
  const session = await requireSonarSession(
    `/panel/store/${storeId}/graph`,
  );
  const stores = await listUserStores(db, decorateUser(session));
  const store = stores.find((candidate) => candidate.storeId === storeId);
  if (!store) notFound();

  const repository = createScanGraphRepository(
    db,
    session.internal.claims,
    storeId,
    { storeDomain: store.storeFqdn },
  );
  const result = await executeGraphQuery(
    repository,
    `{
      graph {
        nodes {
          id
          label
          type
          externalId
          storeDomain
        }
        edges {
          sourceId
          targetId
        }
      }
    }`,
  );

  if (result.errors) {
    throw new Error(
      `Graph query failed: ${result.errors.map((error) => error.message).join("; ")}`,
    );
  }

  const graph = result.data?.graph as
    | {
        nodes: DependencyGraphNode[];
        edges: DependencyGraphEdge[];
      }
    | undefined;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-title">Dependency graph</h1>
        <p className="text-sm text-ink-muted">
          Stored Shopify objects from the latest store scan.
        </p>
      </div>
      <DependencyGraph
        nodes={graph?.nodes ?? []}
        edges={graph?.edges ?? []}
      />
    </div>
  );
}
