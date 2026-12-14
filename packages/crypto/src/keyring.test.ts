import { randomBytes } from "node:crypto";
import { inspect } from "node:util";
import { describe, expect, it } from "vitest";
import { parseKeyring, Secret } from "./index";

const key = randomBytes(32).toString("base64");

describe("parseKeyring", () => {
  it("parses ids and keys, ignoring spaces and empty entries", () => {
    const keyring = parseKeyring(` k2:${key} , k1:${key},`, "k2");
    expect(keyring.activeKeyId).toBe("k2");
    expect([...keyring.keys.keys()]).toEqual(["k2", "k1"]);
    expect(keyring.keys.get("k1")).toHaveLength(32);
  });

  it("requires the active key to be in the keyring", () => {
    expect(() => parseKeyring(`k1:${key}`, "k2")).toThrow('"k2"');
  });

  it("rejects entries without an id", () => {
    expect(() => parseKeyring(key, "k1")).toThrow("entry #1");
  });

  it("rejects keys that aren't base64 without printing them", () => {
    expect(() => parseKeyring("k1:not base64!", "k1")).toThrow(
      'Invalid keyring entry "k1": key is not base64',
    );
  });

  it("rejects duplicate ids", () => {
    expect(() => parseKeyring(`k1:${key},k1:${key}`, "k1")).toThrow(
      "Duplicate",
    );
  });
});

describe("Secret", () => {
  const secret = new Secret("shpat_secret");

  it("reveals the value only when asked", () => {
    expect(secret.reveal()).toBe("shpat_secret");
  });

  it("is redacted when printed or serialized", () => {
    expect(String(secret)).toBe("[REDACTED]");
    expect(`${secret}`).toBe("[REDACTED]");
    expect(JSON.stringify({ token: secret })).toBe('{"token":"[REDACTED]"}');
    expect(inspect({ token: secret })).not.toContain("shpat_secret");
  });
});
