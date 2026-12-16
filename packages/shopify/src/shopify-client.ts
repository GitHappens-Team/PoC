import type { shopifyApi } from "@shopify/shopify-api";

/** App-level Shopify config: the same for every store, so one per process is enough. */
export type ShopifyApp = ReturnType<typeof shopifyApi>;

/** A GraphQL client bound to one store. */
export interface ShopifyClient {
  readonly shop: string;
  query<T = unknown>(
    graphqlQuery: string,
    variables?: Record<string, unknown>,
  ): Promise<T>;
}
