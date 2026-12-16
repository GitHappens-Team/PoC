export interface Keyring {
  /** The key new values are encrypted with. */
  readonly activeKeyId: string;
  /** Every key that can still decrypt, the active one included. */
  readonly keys: ReadonlyMap<string, Uint8Array>;
}

const KEY_ID = /^[A-Za-z0-9_-]+$/;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

/**
 * Parses a keyring as stored in env: `"k2:<base64>,k1:<base64>"`.
 * Error messages name the key id at most, never the key itself.
 */
export function parseKeyring(raw: string, activeKeyId: string): Keyring {
  const keys = new Map<string, Uint8Array>();

  const entries = raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  for (const [index, entry] of entries.entries()) {
    const separator = entry.indexOf(":");
    const id = separator === -1 ? "" : entry.slice(0, separator);
    const value = entry.slice(separator + 1);

    if (!KEY_ID.test(id)) {
      throw new Error(
        `Invalid keyring entry #${index + 1}: expected "<id>:<base64 key>", id made of letters, digits, - and _`,
      );
    }
    if (!BASE64.test(value)) {
      throw new Error(`Invalid keyring entry "${id}": key is not base64`);
    }
    if (keys.has(id)) {
      throw new Error(`Duplicate key id in keyring: "${id}"`);
    }
    keys.set(id, new Uint8Array(Buffer.from(value, "base64")));
  }

  if (!keys.has(activeKeyId)) {
    throw new Error(`Active key "${activeKeyId}" is not in the keyring`);
  }

  return { activeKeyId, keys };
}
