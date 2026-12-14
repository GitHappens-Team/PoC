import type { ShopifyClient } from "./shopify-client";

export interface ShopInfo {
  name: string;
  planName: string;
}

const SHOP_INFO_QUERY = `#graphql
  query ShopInfo {
    shop {
      name
      plan { displayName }
    }
  }`;

/** The store's own name and Shopify plan. */
export async function fetchShopInfo(client: ShopifyClient): Promise<ShopInfo> {
  const { shop } = await client.query<{
    shop: { name: string; plan: { displayName: string } };
  }>(SHOP_INFO_QUERY);
  return { name: shop.name, planName: shop.plan.displayName };
}
