import { db } from "@/lib/db";
import { getStoreShopifyClient } from "@/lib/shopify";
import * as testModes from "@repo/scan/test-modes.poc";
import { UserStore } from "@repo/store";
import { getStepMetadata } from "workflow";

// Steps for the PoC's test scan modes: what each mode does is in @repo/scan/test-modes.poc.

export async function mockThemesPage(
  scanId: string,
  after: string | null,
  pages: number,
) {
  "use step";

  return testModes.mockThemesPage(db, scanId, after, pages);
}

export async function stressBurst(
  store: UserStore,
  after: string | null,
  rounds: number,
) {
  "use step";

  return testModes.stressBurst(getStoreShopifyClient(store), after, rounds);
}

export async function flakyThemesPage(
  scanId: string,
  after: string | null,
  pages: number,
) {
  "use step";

  const { attempt } = getStepMetadata();
  return testModes.flakyThemesPage(db, scanId, after, pages, attempt);
}
