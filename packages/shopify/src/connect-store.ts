import type { ShopifyApp } from "./shopify-client";

/**
 * Starts the OAuth install flow for `shop`. The returned Response is a 302 to the store's
 * authorize page and carries the signed state cookie: return it from a route handler as is.
 */
export async function beginStoreConnection(
  app: ShopifyApp,
  config: { shop: string; callbackPath: string; request: Request },
): Promise<Response> {
  return (await app.auth.begin({
    shop: config.shop,
    callbackPath: config.callbackPath,
    isOnline: false,
    rawRequest: config.request,
  })) as Response;
}
