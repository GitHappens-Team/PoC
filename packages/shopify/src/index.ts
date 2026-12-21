import "@shopify/shopify-api/adapters/web-api";
import {
  shopifyApi,
  ApiVersion,
  LogSeverity,
  Session,
} from "@shopify/shopify-api";
import type { QueryCost, ShopifyApp, ShopifyClient } from "./shopify-client";

export type { QueryCost, ShopifyApp, ShopifyClient } from "./shopify-client";
export { fetchShopInfo, type ShopInfo } from "./shop";

export interface ShopifyAppConfig {
  clientId: string;
  clientSecret: string;
  /** Public URL of this app, e.g. https://sonar.example.com: OAuth redirects come back here. */
  appUrl: string;
  scopes: string[];
}

export function createShopifyApp(config: ShopifyAppConfig): ShopifyApp {
  const clientId = config.clientId.trim();
  const clientSecret = config.clientSecret.trim();
  if (!clientId) throw new Error("Missing required config: clientId");
  if (!clientSecret) throw new Error("Missing required config: clientSecret");

  const appUrl = new URL(config.appUrl.trim());

  return shopifyApi({
    apiKey: clientId,
    apiSecretKey: clientSecret,
    scopes: config.scopes,
    hostName: appUrl.host,
    hostScheme: appUrl.protocol === "http:" ? "http" : "https",
    apiVersion: ApiVersion.October26,
    isEmbeddedApp: false,
    logger: { level: LogSeverity.Warning },
  });
}

const SHOP_HANDLE = /^[a-z0-9][a-z0-9-]*$/;

/**
 * Turns what a merchant types ("my-store", "my-store.myshopify.com",
 * "https://admin.shopify.com/store/my-store/…") into "my-store.myshopify.com".
 * Returns null when it isn't a Shopify store.
 */
export function normalizeShopDomain(input: string): string | null {
  const value = input.trim().toLowerCase();
  if (!value) return null;

  let url: URL;
  try {
    url = new URL(/^[a-z]+:\/\//.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }

  let handle: string | undefined;
  if (url.hostname === "admin.shopify.com") {
    handle = url.pathname.match(/^\/store\/([^/]+)/)?.[1];
  } else if (url.hostname.endsWith(".myshopify.com")) {
    handle = url.hostname.slice(0, -".myshopify.com".length);
  } else if (!url.hostname.includes(".")) {
    handle = url.hostname;
  }

  return handle && SHOP_HANDLE.test(handle) ? `${handle}.myshopify.com` : null;
}

export interface ShopifyClientConfig {
  shop: string;
  /**
   * Called before every query, so a long-running scan always gets a valid token
   * (the stored token is refreshed when it's about to expire).
   */
  accessToken: () => Promise<string>;
}

/** A client for one store. Cheap to create: build one per request. */
export function createShopifyClient(
  app: ShopifyApp,
  config: ShopifyClientConfig,
): ShopifyClient {
  const normalized = normalizeShopDomain(config.shop);
  if (!normalized)
    throw new Error(`Invalid Shopify shop domain: ${config.shop}`);
  const shop = normalized;

  async function queryWithCost<T = unknown>(
    graphqlQuery: string,
    variables?: Record<string, unknown>,
  ): Promise<{ data: T; cost: QueryCost | null }> {
    const session = new Session({
      id: app.session.getOfflineId(shop),
      shop,
      state: "",
      isOnline: false,
      accessToken: await config.accessToken(),
    });
    const client = new app.clients.Graphql({ session });
    const response = await client.request<T>(
      graphqlQuery,
      variables ? { variables } : undefined,
    );
    if (response.data === undefined) {
      throw new Error("Empty response from Shopify");
    }
    const cost = (response.extensions?.cost as QueryCost | undefined) ?? null;
    return { data: response.data, cost };
  }

  async function query<T = unknown>(
    graphqlQuery: string,
    variables?: Record<string, unknown>,
  ): Promise<T> {
    return (await queryWithCost<T>(graphqlQuery, variables)).data;
  }

  return { shop, query, queryWithCost };
}
