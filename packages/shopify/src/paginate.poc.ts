import type { QueryCost, ShopifyClient } from "./shopify-client";

export interface Page<TNode> {
  nodes: TNode[];
  /** Pass it as `after` to get the next page; null when there are no more pages. */
  next: string | null;
  cost: QueryCost | null;
}

interface List<TNode> {
  nodes: TNode[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
}

/**
 * Fetches ONE page of a paginated list. The loop over pages is left to the caller
 * (the scan workflow), so every page is its own step: a retry or a resume restarts from
 * the last page, not from the first one.
 *
 * `path` is where the list sits in the response, field by field. The query must take
 * `$first: Int!` and `$after: String`, and ask for `pageInfo { hasNextPage endCursor }`
 * and `nodes { ... }` on that field, e.g. with path ["product", "metafields"]:
 *
 *   query ($id: ID!, $first: Int!, $after: String) {
 *     product(id: $id) {
 *       metafields(first: $first, after: $after) {
 *         pageInfo { hasNextPage endCursor }
 *         nodes { id namespace key }
 *       }
 *     }
 *   }
 */
export async function fetchPage<TNode>(
  client: ShopifyClient,
  graphqlQuery: string,
  path: string[],
  options: {
    after?: string | null;
    first?: number;
    variables?: Record<string, unknown>;
  } = {},
): Promise<Page<TNode>> {
  const { data, cost } = await client.queryWithCost<unknown>(graphqlQuery, {
    ...options.variables,
    first: options.first ?? 50,
    after: options.after ?? null,
  });

  let page: unknown = data;
  for (const field of path) {
    page = (page as Record<string, unknown> | null | undefined)?.[field];
  }
  if (!page) {
    throw new Error(`Nothing at "${path.join(".")}" in the response`);
  }
  const list = page as List<TNode>;

  return {
    nodes: list.nodes,
    next: list.pageInfo.hasNextPage ? list.pageInfo.endCursor : null,
    cost,
  };
}

/**
 * How long to wait (ms) before running a query like the last one, so it doesn't get
 * throttled. Uses the last query's requested cost as an estimate of the next one.
 * 0 when there's enough budget left or when Shopify didn't report the cost.
 */
export function throttleDelayMs(cost: QueryCost | null): number {
  if (!cost) return 0;
  const { currentlyAvailable, restoreRate } = cost.throttleStatus;
  const missing = cost.requestedQueryCost - currentlyAvailable;
  if (missing <= 0 || restoreRate <= 0) return 0;
  return Math.ceil((missing / restoreRate) * 1000);
}
