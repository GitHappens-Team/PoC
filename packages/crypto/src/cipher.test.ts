import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createCipher,
  DecryptionError,
  parseKeyring,
  xchacha20poly1305,
  type CipherBackend,
} from "./index";

const k1 = randomBytes(32).toString("base64");
const k2 = randomBytes(32).toString("base64");
const CONTEXT = "store-credential:store-a:access_token";

describe("createCipher", () => {
  const cipher = createCipher(parseKeyring(`k1:${k1}`, "k1"));

  it("decrypts what it encrypted", async () => {
    const envelope = await cipher.encrypt("shpat_secret", CONTEXT);
    const secret = await cipher.decrypt(envelope, CONTEXT);
    expect(secret.reveal()).toBe("shpat_secret");
  });

  it("writes backend and key id in the envelope, never the plaintext", async () => {
    const envelope = await cipher.encrypt("shpat_secret", CONTEXT);
    expect(envelope.startsWith("v1.xchacha20poly1305.k1.")).toBe(true);
    expect(envelope).not.toContain("shpat_secret");
  });

  it("uses a fresh nonce for every encryption", async () => {
    const a = await cipher.encrypt("same", CONTEXT);
    const b = await cipher.encrypt("same", CONTEXT);
    expect(a).not.toBe(b);
  });

  it("rejects tampered data", async () => {
    const envelope = await cipher.encrypt("shpat_secret", CONTEXT);
    const last = envelope.at(-2) === "A" ? "B" : "A";
    const tampered = envelope.slice(0, -2) + last + envelope.at(-1);
    await expect(cipher.decrypt(tampered, CONTEXT)).rejects.toThrow(
      DecryptionError,
    );
  });

  it("rejects a value moved to another context", async () => {
    const envelope = await cipher.encrypt("shpat_secret", CONTEXT);
    await expect(
      cipher.decrypt(envelope, "store-credential:store-b:access_token"),
    ).rejects.toThrow(DecryptionError);
  });

  it("rejects malformed envelopes without echoing them", async () => {
    await expect(cipher.decrypt("not-an-envelope", CONTEXT)).rejects.toThrow(
      "Malformed envelope",
    );
  });

  it("requires a context", async () => {
    await expect(cipher.encrypt("x", "")).rejects.toThrow();
  });

  it("rejects keys of the wrong length", () => {
    const short = randomBytes(16).toString("base64");
    expect(() => createCipher(parseKeyring(`k1:${short}`, "k1"))).toThrow(
      "needs 32",
    );
  });
});

describe("key rotation", () => {
  it("decrypts old values with the old key and flags them for rotation", async () => {
    const before = createCipher(parseKeyring(`k1:${k1}`, "k1"));
    const after = createCipher(parseKeyring(`k2:${k2},k1:${k1}`, "k2"));

    const old = await before.encrypt("shpat_secret", CONTEXT);
    expect(after.needsRotation(old)).toBe(true);

    const secret = await after.decrypt(old, CONTEXT);
    const rotated = await after.encrypt(secret.reveal(), CONTEXT);
    expect(after.needsRotation(rotated)).toBe(false);
    expect((await after.decrypt(rotated, CONTEXT)).reveal()).toBe("shpat_secret");
  });

  it("fails clearly once the old key is removed", async () => {
    const before = createCipher(parseKeyring(`k1:${k1}`, "k1"));
    const after = createCipher(parseKeyring(`k2:${k2}`, "k2"));
    const old = await before.encrypt("shpat_secret", CONTEXT);
    await expect(after.decrypt(old, CONTEXT)).rejects.toThrow('Key "k1"');
  });
});

describe("swapping the backend", () => {
  // Stands in for a future backend (another library or algorithm).
  const other: CipherBackend = { ...xchacha20poly1305, id: "other" };
  const keyring = parseKeyring(`k1:${k1}`, "k1");

  it("keeps old values readable and flags them for rotation", async () => {
    const before = createCipher(keyring);
    const after = createCipher(keyring, {
      backends: [other, xchacha20poly1305],
    });

    const old = await before.encrypt("shpat_secret", CONTEXT);
    expect(after.needsRotation(old)).toBe(true);
    expect((await after.decrypt(old, CONTEXT)).reveal()).toBe("shpat_secret");

    const fresh = await after.encrypt("shpat_secret", CONTEXT);
    expect(fresh.startsWith("v1.other.k1.")).toBe(true);
  });

  it("can't read values of a backend it doesn't know", async () => {
    const after = createCipher(keyring, { backends: [other] });
    const fromDefault = await createCipher(keyring).encrypt("x", CONTEXT);
    await expect(after.decrypt(fromDefault, CONTEXT)).rejects.toThrow(
      "Unknown cipher backend",
    );
  });
});
