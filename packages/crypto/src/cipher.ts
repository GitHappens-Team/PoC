import { xchacha20poly1305, type CipherBackend } from "./backend";
import type { Keyring } from "./keyring";
import { Secret } from "./secret";

/**
 * Envelope layout: `v1.<backend id>.<key id>.<base64url(sealed)>`.
 * Backend and key travel with the data, so both can change without breaking old values.
 */
const FORMAT = "v1";

export interface Cipher {
  /**
   * Encrypts with the active key and backend. `context` says what the value is and where it
   * lives (e.g. `store-credential:<storeId>:access_token`): decrypting needs the same context,
   * so a value copied to another row or column can't be decrypted there.
   */
  encrypt(plaintext: string, context: string): Promise<string>;
  decrypt(envelope: string, context: string): Promise<Secret>;
  /** True when the envelope wasn't written with the active key and backend: re-encrypt it. */
  needsRotation(envelope: string): boolean;
}

/** Thrown when a value can't be decrypted. The message never contains the value. */
export class DecryptionError extends Error {
  override name = "DecryptionError";
}

export interface CipherOptions {
  /** The first one encrypts, all of them can decrypt. Default: XChaCha20-Poly1305 only. */
  backends?: CipherBackend[];
}

interface ParsedEnvelope {
  backendId: string;
  keyId: string;
  sealed: Uint8Array;
}

function parseEnvelope(envelope: string): ParsedEnvelope {
  const parts = envelope.split(".");
  const [format, backendId, keyId, payload] = parts;
  if (parts.length !== 4 || format !== FORMAT || !backendId || !keyId || !payload) {
    throw new DecryptionError("Malformed envelope");
  }
  return {
    backendId,
    keyId,
    sealed: new Uint8Array(Buffer.from(payload, "base64url")),
  };
}

function requireContext(context: string) {
  if (!context) throw new Error("An encryption context is required");
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function createCipher(
  keyring: Keyring,
  options: CipherOptions = {},
): Cipher {
  const backends = options.backends ?? [xchacha20poly1305];
  const writer = backends[0];
  if (!writer) throw new Error("At least one cipher backend is required");

  const backendById = new Map(backends.map((backend) => [backend.id, backend]));

  for (const [keyId, key] of keyring.keys) {
    for (const backend of backends) {
      if (key.length !== backend.keyLength) {
        throw new Error(
          `Key "${keyId}" is ${key.length} bytes, ${backend.id} needs ${backend.keyLength}`,
        );
      }
    }
  }

  const activeKey = keyring.keys.get(keyring.activeKeyId);
  if (!activeKey) {
    throw new Error(`Active key "${keyring.activeKeyId}" is not in the keyring`);
  }

  return {
    async encrypt(plaintext, context) {
      requireContext(context);
      const sealed = await writer.seal(
        activeKey,
        encoder.encode(plaintext),
        encoder.encode(context),
      );
      const payload = Buffer.from(sealed).toString("base64url");
      return `${FORMAT}.${writer.id}.${keyring.activeKeyId}.${payload}`;
    },

    async decrypt(envelope, context) {
      requireContext(context);
      const { backendId, keyId, sealed } = parseEnvelope(envelope);

      const backend = backendById.get(backendId);
      if (!backend) {
        throw new DecryptionError(`Unknown cipher backend "${backendId}"`);
      }
      const key = keyring.keys.get(keyId);
      if (!key) {
        throw new DecryptionError(
          `Key "${keyId}" is not in the keyring: was it removed too early?`,
        );
      }

      let plaintext: Uint8Array;
      try {
        plaintext = await backend.open(key, sealed, encoder.encode(context));
      } catch {
        throw new DecryptionError(
          "Decryption failed: wrong key, wrong context or tampered data",
        );
      }
      return new Secret(decoder.decode(plaintext));
    },

    needsRotation(envelope) {
      const { backendId, keyId } = parseEnvelope(envelope);
      return backendId !== writer.id || keyId !== keyring.activeKeyId;
    },
  };
}
