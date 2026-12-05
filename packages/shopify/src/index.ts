import "@shopify/shopify-api/adapters/web-api";
import {
  shopifyApi,
  ApiVersion,
  LogSeverity,
  type Session,
} from "@shopify/shopify-api";
import type { ShopifyApp, ShopifyClient } from "./shopify-client";

export type { ShopifyApp, ShopifyClient } from "./shopify-client";

const TOKEN_REFRESH_BUFFER_MS = 5 * 60 * 1000; // 5 min

function isUnauthorizedError(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("response" in error)) {
    return false;
  }
  const response = (
    error as { response?: { code?: number; statusCode?: number } }
  ).response;
  return response?.code === 401 || response?.statusCode === 401;
}

export interface ShopifyAppConfig {
  clientId: string;
  clientSecret: string;
  /** Public URL of this app, e.g. https://sonar.example.com: OAuth redirects come back here. */
  appUrl: string;
  scopes?: string[];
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
    scopes: config.scopes ?? ["read_products"],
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

interface CachedToken {
  session: Session | null;
  pending: Promise<Session> | null;
}

// Shared by every client so that creating one per request stays cheap:
// the client-credentials token is fetched once per app and shop, not once per client.
const tokenCache = new WeakMap<ShopifyApp, Map<string, CachedToken>>();

function tokenEntry(app: ShopifyApp, shop: string): CachedToken {
  let byShop = tokenCache.get(app);
  if (!byShop) {
    byShop = new Map();
    tokenCache.set(app, byShop);
  }
  let entry = byShop.get(shop);
  if (!entry) {
    entry = { session: null, pending: null };
    byShop.set(shop, entry);
  }
  return entry;
}

/** A client for one store. Cheap to create: build one per request. */
export function createShopifyClient(
  app: ShopifyApp,
  shopDomain: string,
): ShopifyClient {
  const normalized = normalizeShopDomain(shopDomain);
  if (!normalized) throw new Error(`Invalid Shopify shop domain: ${shopDomain}`);
  const shop = normalized;

  const cache = tokenEntry(app, shop);

  async function fetchSession(): Promise<Session> {
    try {
      const token = await app.auth.clientCredentials({ shop });
      cache.session = token.session;
      return token.session;
    } finally {
      cache.pending = null;
    }
  }

  function isSessionExpired(session: Session): boolean {
    return !session.expires
      ? false
      : session.expires.getTime() <= Date.now() + TOKEN_REFRESH_BUFFER_MS;
  }

  async function getSession(): Promise<Session> {
    if (cache.session && !isSessionExpired(cache.session)) {
      return cache.session;
    }
    if (!cache.pending) {
      cache.pending = fetchSession();
    }
    return cache.pending;
  }

  async function executeRequest<T = unknown>(
    session: Session,
    graphqlQuery: string,
    variables?: Record<string, unknown>,
  ): Promise<T> {
    const client = new app.clients.Graphql({ session });
    const response = await client.request<T>(
      graphqlQuery,
      variables ? { variables } : undefined,
    );
    if (response.data === undefined) {
      throw new Error("Empty response from Shopify");
    }
    return response.data;
  }

  async function query<T = unknown>(
    graphqlQuery: string,
    variables?: Record<string, unknown>,
  ): Promise<T> {
    const session = await getSession();
    try {
      return await executeRequest<T>(session, graphqlQuery, variables);
    } catch (error) {
      if (isUnauthorizedError(error)) {
        if (cache.session === session) {
          cache.session = null;
        }
        const freshSession = await getSession();
        return await executeRequest<T>(freshSession, graphqlQuery, variables);
      }
      throw error;
    }
  }

  return { shop, query };
}
