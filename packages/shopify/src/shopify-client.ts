import type { shopifyApi } from "@shopify/shopify-api";

/** App-level Shopify config: the same for every store, so one per process is enough. */
export type ShopifyApp = ReturnType<typeof shopifyApi>;

/** What a query cost, as Shopify reports it in `extensions.cost` (calculated query cost). */
export interface QueryCost {
  requestedQueryCost: number;
  actualQueryCost: number | null;
  throttleStatus: {
    maximumAvailable: number;
    currentlyAvailable: number;
    restoreRate: number;
  };
}

/** A GraphQL client bound to one store. */
export interface ShopifyClient {
  readonly shop: string;
  query<T = unknown>(
    graphqlQuery: string,
    variables?: Record<string, unknown>,
  ): Promise<T>;
  /** Like `query`, but also returns the cost info, to decide how long to wait before the next one. */
  queryWithCost<T = unknown>(
    graphqlQuery: string,
    variables?: Record<string, unknown>,
  ): Promise<{ data: T; cost: QueryCost | null }>;
}
