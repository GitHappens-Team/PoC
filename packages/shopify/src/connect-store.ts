import { ShopifyClient } from "./shopify-client";

export async function beginStoreConnection(
  client: ShopifyClient,
  config: { callbackUrl: string; shopFqdn: string; rawRequest: any },
) {
  const response = await client.getShopifyClient().auth.begin({
    callbackPath: config.callbackUrl,
    isOnline: false,
    shop: config.shopFqdn,
    rawRequest: config.rawRequest,
  });

  return response;
}
