import { beforeEach, describe, expect, it, vi } from "vitest";

// The Shopify library keeps a reference to fetch when it loads: stub it before any import
const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  globalThis.fetch = fetchMock;
  return { fetchMock };
});

import { completeStoreConnection, StoreConnectionError } from "./connect-store";
import {
  createShopifyApp,
  createShopifyClient,
  fetchShopInfo,
  normalizeShopDomain,
} from "./index";

const app = createShopifyApp({
  clientId: "client-id",
  clientSecret: "client-secret",
  appUrl: "http://localhost:3000",
  scopes: ["read_products"],
});

function shopResponse() {
  return new Response(
    JSON.stringify({
      data: { shop: { name: "Test Store", plan: { displayName: "Basic" } } },
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

beforeEach(() => {
  fetchMock.mockReset();
});

describe("normalizeShopDomain", () => {
  it.each([
    ["my-store", "my-store.myshopify.com"],
    ["  My-Store.myshopify.com ", "my-store.myshopify.com"],
    ["https://my-store.myshopify.com/admin", "my-store.myshopify.com"],
    ["admin.shopify.com/store/my-store", "my-store.myshopify.com"],
    ["https://admin.shopify.com/store/my-store/products", "my-store.myshopify.com"],
  ])("turns %j into %j", (input, expected) => {
    expect(normalizeShopDomain(input)).toBe(expected);
  });

  it.each([
    "",
    "example.com",
    "https://admin.shopify.com/settings",
    "my store",
    "-store.myshopify.com",
  ])("rejects %j", (input) => {
    expect(normalizeShopDomain(input)).toBeNull();
  });
});

describe("createShopifyClient", () => {
  it("rejects a domain that isn't a Shopify store", () => {
    expect(() =>
      createShopifyClient(app, {
        shop: "example.com",
        accessToken: async () => "token",
      }),
    ).toThrow("Invalid Shopify shop domain");
  });

  it("asks for the token before every query and sends it to the store", async () => {
    fetchMock.mockImplementation(async () => shopResponse());
    const accessToken = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce("token-1")
      .mockResolvedValueOnce("token-2");
    const client = createShopifyClient(app, { shop: "my-store", accessToken });

    await fetchShopInfo(client);
    await fetchShopInfo(client);

    expect(accessToken).toHaveBeenCalledTimes(2);
    const sent = fetchMock.mock.calls.map(([url, init]) => ({
      url: String(url),
      token: new Headers(init?.headers).get("X-Shopify-Access-Token"),
    }));
    expect(sent[0]?.url).toContain("https://my-store.myshopify.com/admin/api/");
    expect(sent.map((s) => s.token)).toEqual(["token-1", "token-2"]);
  });

  it("fails when Shopify refuses the token", async () => {
    fetchMock.mockImplementation(
      async () => new Response("Unauthorized", { status: 401 }),
    );
    const client = createShopifyClient(app, {
      shop: "my-store",
      accessToken: async () => "revoked",
    });

    await expect(fetchShopInfo(client)).rejects.toThrow();
  });
});

describe("fetchShopInfo", () => {
  it("returns the shop's name and plan", async () => {
    fetchMock.mockImplementation(async () => shopResponse());
    const client = createShopifyClient(app, {
      shop: "my-store",
      accessToken: async () => "token",
    });

    await expect(fetchShopInfo(client)).resolves.toEqual({
      name: "Test Store",
      planName: "Basic",
    });
  });
});

describe("completeStoreConnection", () => {
  it("reports an expired connection when the state cookie is gone", async () => {
    const request = new Request(
      "http://localhost:3000/auth-store/callback?shop=my-store.myshopify.com&code=abc&hmac=def&state=ghi&timestamp=1",
    );

    const error = await completeStoreConnection(app, { request }).catch(
      (e: unknown) => e,
    );

    expect(error).toBeInstanceOf(StoreConnectionError);
    expect((error as StoreConnectionError).reason).toBe("expired");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
