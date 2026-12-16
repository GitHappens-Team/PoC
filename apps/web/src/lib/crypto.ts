import "server-only";

import { createCipher, parseKeyring, type Cipher } from "@repo/crypto";
import { env } from "./env";

let cipher: Cipher | null = null;

/** The app's cipher for data encrypted at rest (e.g. Shopify tokens), built from the env keyring. */
export function getCipher(): Cipher {
  cipher ??= createCipher(
    parseKeyring(env.ENCRYPTION_KEYS(), env.ENCRYPTION_ACTIVE_KEY_ID()),
  );
  return cipher;
}
