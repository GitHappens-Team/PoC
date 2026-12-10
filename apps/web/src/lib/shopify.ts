import "server-only";
import {
  createShopifyApp,
  createShopifyClient,
  type ShopifyApp,
  type ShopifyClient,
} from "@repo/shopify";
import { env } from "./env";

/** Where Shopify sends the merchant back after they approve the install. */
export const STORE_CALLBACK_PATH = "/auth-store/callback";

let app: ShopifyApp | null = null;

/** The app-level config (keys, scopes, URL): the same for every store. */
export function getShopifyApp(): ShopifyApp {
  app ??= createShopifyApp({
    clientId: env.SHOPIFY_CLIENT_ID(),
    clientSecret: env.SHOPIFY_CLIENT_SECRET(),
    appUrl: env.SHOPIFY_APP_URL(),
    scopes: env.SHOPIFY_APP_SCOPES(),
  });
  return app;
}

/** A fresh client for `shopDomain`; tokens are cached per shop, so this is cheap. */
export function getShopifyClient(shopDomain: string): ShopifyClient {
  return createShopifyClient(getShopifyApp(), shopDomain);
}
