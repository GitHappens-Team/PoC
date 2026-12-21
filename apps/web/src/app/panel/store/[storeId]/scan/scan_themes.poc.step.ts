import { db } from "@/lib/db";
import { getStoreShopifyClient } from "@/lib/shopify";
import * as themes from "@repo/scan/themes.poc";
import { UserStore } from "@repo/store";

/** One page of themes as its own step: a retry or a resume restarts from this page. */
export async function scanThemesPage(
  store: UserStore,
  scanId: string,
  after: string | null,
) {
  "use step";

  return themes.scanThemesPage(db, getStoreShopifyClient(store), scanId, after);
}
