import { xchacha20poly1305 as xchacha } from "@noble/ciphers/chacha.js";
import { managedNonce } from "@noble/ciphers/utils.js";

/**
 * An authenticated cipher (AEAD). This is the only part of the package that knows which
 * library does the encryption: to change library or algorithm, write another backend and
 * pass it to `createCipher` (see cipher.ts). Async so that WebCrypto-based backends fit too.
 */
export interface CipherBackend {
  /** Written into every envelope, so old data stays readable after the default changes. No dots. */
  readonly id: string;
  readonly keyLength: number;
  /** Returns everything needed to decrypt except the key (nonce, ciphertext and tag). */
  seal(
    key: Uint8Array,
    plaintext: Uint8Array,
    aad: Uint8Array,
  ): Promise<Uint8Array>;
  /** Throws if the key, the aad or the data don't match what was sealed. */
  open(key: Uint8Array, sealed: Uint8Array, aad: Uint8Array): Promise<Uint8Array>;
}

/** XChaCha20-Poly1305 from @noble/ciphers: random 24-byte nonce, prepended to the output. */
export const xchacha20poly1305: CipherBackend = {
  id: "xchacha20poly1305",
  keyLength: 32,
  async seal(key, plaintext, aad) {
    return managedNonce(xchacha)(key, aad).encrypt(plaintext);
  },
  async open(key, sealed, aad) {
    return managedNonce(xchacha)(key, aad).decrypt(sealed);
  },
};
