import { shopifyApi } from "@shopify/shopify-api";

export interface ShopifyClient {
  query<T = unknown>(
    graphqlQuery: string,
    variables?: Record<string, unknown>,
  ): Promise<T>;
  getShopifyClient(): ReturnType<typeof shopifyApi>;
}
