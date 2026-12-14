import {
  BotActivityDetected,
  CookieNotFound,
  HttpResponseError,
  InvalidHmacError,
  InvalidOAuthError,
  type Session,
} from "@shopify/shopify-api";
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

/** A store's offline token, as plain data: the caller decides how to store it. */
export interface OfflineToken {
  accessToken: string;
  /** null when the token doesn't expire. */
  accessTokenExpiresAt: Date | null;
  refreshToken: string | null;
  refreshTokenExpiresAt: Date | null;
  scopes: string;
}

function tokenFromSession(session: Session): OfflineToken {
  if (!session.accessToken) throw new Error("Shopify returned no access token");
  return {
    accessToken: session.accessToken,
    accessTokenExpiresAt: session.expires ?? null,
    refreshToken: session.refreshToken ?? null,
    refreshTokenExpiresAt: session.refreshTokenExpires ?? null,
    scopes: session.scope ?? "",
  };
}

/**
 * Finishes the OAuth install flow: validates the redirect Shopify sends the merchant back to
 * (HMAC, state cookie) and exchanges the code for an expiring offline token (1 h) plus its
 * refresh token. `headers` clears the state cookie: send them back with the response.
 */
export async function completeStoreConnection(
  app: ShopifyApp,
  config: { request: Request },
): Promise<{ headers: Headers; shop: string; token: OfflineToken }> {
  try {
    const { headers, session } = await app.auth.callback<Headers>({
      rawRequest: config.request,
      expiring: true,
    });
    return { headers, shop: session.shop, token: tokenFromSession(session) };
  } catch (error) {
    const reason = connectionErrorReason(error);
    if (!reason) throw error;
    throw new StoreConnectionError(reason, { cause: error });
  }
}

/**
 * Why a connection failed, in terms the merchant can act on:
 * - expired: the state cookie is gone (took too long, or finished in another browser)
 * - invalid: the redirect didn't pass verification (HMAC, state, bot check)
 * - rejected: Shopify refused to exchange the code for a token
 */
export type StoreConnectionErrorReason = "expired" | "invalid" | "rejected";

export class StoreConnectionError extends Error {
  override name = "StoreConnectionError";

  constructor(
    readonly reason: StoreConnectionErrorReason,
    options?: ErrorOptions,
  ) {
    super(`Store connection failed: ${reason}`, options);
  }
}

function connectionErrorReason(
  error: unknown,
): StoreConnectionErrorReason | null {
  if (error instanceof CookieNotFound) return "expired";
  if (
    error instanceof InvalidOAuthError ||
    error instanceof InvalidHmacError ||
    error instanceof BotActivityDetected
  )
    return "invalid";
  if (error instanceof HttpResponseError) return "rejected";
  return null;
}

/**
 * Trades a refresh token for a new token pair. Shopify replaces the refresh token too:
 * store the whole result, the old refresh token stops working once the new one is used.
 */
export async function refreshOfflineToken(
  app: ShopifyApp,
  config: { shop: string; refreshToken: string },
): Promise<OfflineToken> {
  const { session } = await app.auth.refreshToken(config);
  return tokenFromSession(session);
}
