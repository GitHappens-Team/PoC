import { db } from "@/lib/db";
import { getStoreShopifyClient } from "@/lib/shopify";
import * as definitions from "@repo/scan/metafield-definitions.poc";
import type { MetafieldOwnerType } from "@repo/scan/metafield-owner-types.poc";
import { UserStore } from "@repo/store";

/** One page of one owner type's metafield definitions as its own step. */
export async function scanMetafieldDefinitionsPage(
  store: UserStore,
  scanId: string,
  ownerType: MetafieldOwnerType,
  after: string | null,
) {
  "use step";

  return definitions.scanMetafieldDefinitionsPage(
    db,
    getStoreShopifyClient(store),
    scanId,
    ownerType,
    after,
  );
}
