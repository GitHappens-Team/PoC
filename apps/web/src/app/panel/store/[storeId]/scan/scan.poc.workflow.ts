import { METAFIELD_OWNER_TYPES } from "@repo/scan/metafield-owner-types.poc";
import type { ScanPage } from "@repo/scan/page.poc";
import { throttleDelayMs } from "@repo/shopify/paginate.poc";
import { UserStore } from "@repo/store";
import { sleep } from "workflow";
import { concludeScanRecord } from "./scan_record.poc.step";
import {
  flakyThemesPage,
  mockThemesPage,
  stressBurst,
} from "./scan_test_modes.poc.step";
import { scanMetafieldDefinitionsPage } from "./scan_metafield_definitions.poc.step";
import { scanThemesPage } from "./scan_themes.poc.step";
import { saveScanEdgesForRecord } from "./save_scan_edges.poc.step";

/**
 * - real: the store's themes and metafield definitions
 * - mock: `pages` pages of fake themes, to test many steps and resume
 * - stress: `pages` bursts of expensive real queries at once, to get throttled
 * - flaky: `pages` pages of fake themes that fail and recover, to test step retries
 */
export type ScanMode = "real" | "mock" | "stress" | "flaky";

/** The caller creates the scan row (status "running") before starting the run. */
export async function scanStore(
  store: UserStore,
  scanId: string,
  mode: ScanMode = "real",
  pages = 1,
) {
  "use workflow";

  try {
    const themes = await paginate((after) => {
      if (mode === "mock") return mockThemesPage(scanId, after, pages);
      if (mode === "stress") return stressBurst(store, after, pages);
      if (mode === "flaky") return flakyThemesPage(scanId, after, pages);
      return scanThemesPage(store, scanId, after);
    });
    console.log(`Scan ${scanId} (${mode}): saved ${themes} themes`);

    // Test modes only exercise the workflow: they stop at themes.
    if (mode === "real") {
      let definitions = 0;
      for (const ownerType of METAFIELD_OWNER_TYPES) {
        definitions += await paginate((after) =>
          scanMetafieldDefinitionsPage(store, scanId, ownerType, after),
        );
      }
      console.log(
        `Scan ${scanId} (${mode}): saved ${definitions} metafield definitions`,
      );
    }

    const edges = await saveScanEdgesForRecord(scanId);
    console.log(`Scan ${scanId} (${mode}): saved ${edges} dependencies`);
  } catch (error) {
    // A step failed for good (retries used up): mark the scan, then let the run fail too.
    await concludeScanRecord(scanId, "failed");
    throw error;
  }

  await concludeScanRecord(scanId, "succeeded");
}

/**
 * Loops over pages, one step per page: a retry or a resume restarts from the last page.
 * Between pages it sleeps (durably, not inside a step) when Shopify's query budget is
 * too low for the next one.
 */
async function paginate(
  fetchPage: (after: string | null) => Promise<ScanPage>,
) {
  let saved = 0;
  let after: string | null = null;

  do {
    const page = await fetchPage(after);
    saved += page.saved;
    after = page.next;

    const wait = throttleDelayMs(page.cost);
    if (after && wait > 0) {
      console.log(`Waiting ${wait} ms for Shopify's query budget`);
      await sleep(wait);
    }
  } while (after);

  return saved;
}
