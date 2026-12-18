import type { ShopifyClient } from "./shopify-client";

export interface ShopifyCount {
  count: number;
  precision: "EXACT" | "AT_LEAST";
}

type GrantedScope = { handle: string; description: string };

/** Raw payload returned by SHOP_OVERVIEW_QUERY. */
type ShopQuery = {
  shop: {
    name: string;
    description: string | null;
    createdAt: string;
    updatedAt: string;
    plan: {
      publicDisplayName: string;
      shopifyPlus: boolean;
      partnerDevelopment: boolean;
    };
    url: string;
    myshopifyDomain: string;
    primaryDomain: { host: string; url: string; sslEnabled: boolean };
    shopAddress: { formatted: string[] };
    currencyCode: string;
    ianaTimezone: string;
    timezoneAbbreviation: string;
    unitSystem: string;
    weightUnit: string;
    taxesIncluded: boolean;
    taxShipping: boolean;
    setupRequired: boolean;
  };
  productCounts: ShopifyCount;
  activeProductCounts: ShopifyCount;
  draftProductCounts: ShopifyCount;
  archivedProductCounts: ShopifyCount;
  collectionCount: ShopifyCount;
  currentAppInstallation: { accessScopes: GrantedScope[] };
};

/** Normalized overview returned to web callers. */
export type ShopInfo = Omit<ShopQuery["shop"], "shopAddress" | "plan"> & {
  address: string | null;
  plan: {
    name: string;
    isPlus: boolean;
    partnerDevelopment: boolean;
  };
  productCounts: {
    total: ShopifyCount;
    active: ShopifyCount;
    draft: ShopifyCount;
    archived: ShopifyCount;
  };
  collectionCount: ShopifyCount;
  grantedScopes: GrantedScope[];
};

// Shopify caps these counts at 10,000; precision indicates when a result is a lower bound.
const SHOP_OVERVIEW_QUERY = `#graphql
  query ShopOverview {
    shop {
      name
      description
      createdAt
      updatedAt
      plan {
        publicDisplayName
        shopifyPlus
        partnerDevelopment
      }
      url
      myshopifyDomain
      primaryDomain { host url sslEnabled }
      shopAddress { formatted }
      currencyCode
      ianaTimezone
      timezoneAbbreviation
      unitSystem
      weightUnit
      taxesIncluded
      taxShipping
      setupRequired
    }
    productCounts: productsCount(limit: 10000) { count precision }
    activeProductCounts: productsCount(query: "status:ACTIVE", limit: 10000) { count precision }
    draftProductCounts: productsCount(query: "status:DRAFT", limit: 10000) { count precision }
    archivedProductCounts: productsCount(query: "status:ARCHIVED", limit: 10000) { count precision }
    collectionCount: collectionsCount(limit: 10000) { count precision }
    currentAppInstallation { accessScopes { handle description } }
  }`;

/** Reads the shop profile, catalog counts, and granted app permissions in one request. */
export async function fetchShopInfo(client: ShopifyClient): Promise<ShopInfo> {
  const {
    shop,
    productCounts,
    activeProductCounts,
    draftProductCounts,
    archivedProductCounts,
    collectionCount,
    currentAppInstallation,
  } = await client.query<ShopQuery>(SHOP_OVERVIEW_QUERY);
  // Flatten Shopify's address and plan objects for simpler callers.
  const { shopAddress, plan, ...details } = shop;
  const address = shopAddress.formatted.filter(Boolean).join(", ");

  return {
    ...details,
    address: address || null,
    plan: {
      name: plan.publicDisplayName,
      isPlus: plan.shopifyPlus,
      partnerDevelopment: plan.partnerDevelopment,
    },
    productCounts: {
      total: productCounts,
      active: activeProductCounts,
      draft: draftProductCounts,
      archived: archivedProductCounts,
    },
    collectionCount,
    grantedScopes: currentAppInstallation.accessScopes,
  };
}
