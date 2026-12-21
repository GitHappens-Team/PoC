import "server-only";
import {
  createShopifyApp,
  createShopifyClient,
  type ShopifyApp,
  type ShopifyClient,
} from "@repo/shopify";
import { refreshOfflineToken } from "@repo/shopify/connect-store";
import { getStoreAccessToken as readStoreAccessToken } from "@repo/store";
import { getCipher } from "./crypto";
import { db } from "./db";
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

/** The stored token of a connected store, refreshed with Shopify when it's about to expire. */
export function getStoreAccessToken(storeId: string) {
  return readStoreAccessToken(db, getCipher(), storeId, (config) =>
    refreshOfflineToken(getShopifyApp(), config),
  );
}

/** A client for a connected store, authenticated with its stored token. Cheap to create. */
export function getStoreShopifyClient(store: {
  storeId: string;
  storeFqdn: string;
}): ShopifyClient {
  return createShopifyClient(getShopifyApp(), {
    shop: store.storeFqdn,
    accessToken: async () =>
      (await getStoreAccessToken(store.storeId)).reveal(),
  });
}
