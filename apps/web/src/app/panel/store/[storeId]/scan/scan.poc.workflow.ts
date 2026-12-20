import { throttleDelayMs } from "@repo/shopify/paginate.poc";
import { UserStore } from "@repo/store";
import { getWorkflowMetadata, sleep } from "workflow";
import { concludeScanRecord, startScanRecord } from "./scan_record.poc.step";
import { scanThemesPage } from "./scan_themes.poc.step";

/** `scanId` comes from the caller, so a retried first step can't create a second scan. */
export async function scanStore(store: UserStore, scanId: string) {
  "use workflow";

  const { workflowRunId } = getWorkflowMetadata();
  await startScanRecord(scanId, store.storeId, workflowRunId);

  try {
    const themes = await scanThemes(store, scanId);
    console.log(`Scan ${scanId}: saved ${themes} themes`);
  } catch (error) {
    // A step failed for good (retries used up): mark the scan, then let the run fail too.
    await concludeScanRecord(scanId, "failed");
    throw error;
  }

  await concludeScanRecord(scanId, "succeeded");
}

/**
 * Pages through the themes, one step per page: a retry or a resume restarts from the
 * last page. Between pages it sleeps (durably, not inside a step) when Shopify's
 * query budget is too low for the next one.
 */
async function scanThemes(store: UserStore, scanId: string) {
  let saved = 0;
  let after: string | null = null;

  do {
    const page = await scanThemesPage(store, scanId, after);
    saved += page.saved;
    after = page.next;

    const wait = throttleDelayMs(page.cost);
    if (after && wait > 0) await sleep(wait);
  } while (after);

  return saved;
}
