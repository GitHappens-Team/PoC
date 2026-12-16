import { Secret, type Cipher } from "@repo/crypto";
import type { Db } from "@repo/db";
import { eq } from "@repo/db/pg";
import { store, storeAuthorization, storeCredential } from "@repo/db/schema";
import type { OfflineToken } from "@repo/shopify/connect-store";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/** Refresh this long before expiry, so a scan step never starts with a token about to die. */
const REFRESH_MARGIN_MS = 5 * 60 * 1000;

// Binds each ciphertext to its store and column: copied anywhere else, it won't decrypt.
const context = (storeId: string, column: "access_token" | "refresh_token") =>
  `store-credential:${storeId}:${column}`;

async function saveCredentials(
  tx: Tx,
  cipher: Cipher,
  storeId: string,
  token: OfflineToken,
) {
  const values = {
    accessToken: await cipher.encrypt(
      token.accessToken,
      context(storeId, "access_token"),
    ),
    accessTokenExpiresAt: token.accessTokenExpiresAt,
    refreshToken:
      token.refreshToken === null
        ? null
        : await cipher.encrypt(token.refreshToken, context(storeId, "refresh_token")),
    refreshTokenExpiresAt: token.refreshTokenExpiresAt,
    scopes: token.scopes,
    updatedAt: new Date(),
  };

  await tx
    .insert(storeCredential)
    .values({ store: storeId, ...values })
    .onConflictDoUpdate({ target: storeCredential.store, set: values });
}

/**
 * Records a store connected through OAuth: creates it if it's new, gives `organization` access
 * and saves its token encrypted, all or nothing. Returns the store id.
 * The caller must have checked that the user belongs to `organization`.
 */
export async function connectStore(
  db: Db,
  cipher: Cipher,
  config: { organization: string; shop: string; token: OfflineToken },
): Promise<string> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(store)
      .values({ storeFqdn: config.shop })
      .onConflictDoUpdate({
        target: store.storeFqdn,
        set: { storeFqdn: config.shop },
      })
      .returning({ storeId: store.storeId });
    if (!row) throw new Error("Store upsert returned no row");

    await tx
      .insert(storeAuthorization)
      .values({ organization: config.organization, store: row.storeId })
      .onConflictDoNothing();

    await saveCredentials(tx, cipher, row.storeId, config.token);
    return row.storeId;
  });
}

/**
 * The store's access token, refreshed first when it expires within 5 minutes.
 * The credential row stays locked during the refresh: Shopify replaces the refresh token every
 * time, so two concurrent refreshes would leave one caller holding a revoked token.
 */
export async function getStoreAccessToken(
  db: Db,
  cipher: Cipher,
  storeId: string,
  refresh: (config: { shop: string; refreshToken: string }) => Promise<OfflineToken>,
): Promise<Secret> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ credential: storeCredential, shop: store.storeFqdn })
      .from(storeCredential)
      .innerJoin(store, eq(store.storeId, storeCredential.store))
      .where(eq(storeCredential.store, storeId))
      // Locks the store row too: drizzle schema-qualifies `of`, which Postgres rejects
      .for("update");
    if (!row) throw new Error(`Store ${storeId} has no stored credentials`);

    const { credential, shop } = row;
    const now = Date.now();

    const expiresAt = credential.accessTokenExpiresAt;
    if (!expiresAt || expiresAt.getTime() > now + REFRESH_MARGIN_MS) {
      return cipher.decrypt(credential.accessToken, context(storeId, "access_token"));
    }

    const refreshExpiresAt = credential.refreshTokenExpiresAt;
    if (!credential.refreshToken || (refreshExpiresAt && refreshExpiresAt.getTime() <= now)) {
      throw new Error(`Store ${storeId}'s token expired and can't be refreshed: reconnect the store`);
    }

    const refreshToken = await cipher.decrypt(
      credential.refreshToken,
      context(storeId, "refresh_token"),
    );
    const token = await refresh({ shop, refreshToken: refreshToken.reveal() });
    await saveCredentials(tx, cipher, storeId, token);
    return new Secret(token.accessToken);
  });
}
