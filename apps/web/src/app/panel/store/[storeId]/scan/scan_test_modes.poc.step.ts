import { db } from "@/lib/db";
import { getStoreShopifyClient } from "@/lib/shopify";
import type { QueryCost } from "@repo/shopify";
import { UserStore } from "@repo/store";
import { saveScanNodes } from "@repo/store/scan.poc";
import { getStepMetadata, RetryableError } from "workflow";
import type { ShopifyTheme } from "./scan_themes.poc.step";

// Test-only page sources for the PoC. All use the page number as the cursor ("0", "1", ...).

const MOCK_THEMES_PER_PAGE = 50;
const MOCK_PAGE_MS = 1000;

/**
 * Fake themes, no Shopify call. Each page takes ~1 s so there's time to stop the dev
 * server mid-scan and check the run resumes from the right page without duplicates.
 * Used to test workflow technology about resilience to server restarts.
 */
export async function mockThemesPage(
  scanId: string,
  after: string | null,
  pages: number,
) {
  "use step";

  const page = after ? Number(after) : 0;
  await new Promise((resolve) => setTimeout(resolve, MOCK_PAGE_MS));

  const themes: ShopifyTheme[] = Array.from(
    { length: MOCK_THEMES_PER_PAGE },
    (_, i) => ({
      id: `gid://shopify/OnlineStoreTheme/mock-${page}-${i}`,
      name: `Mock theme ${page}-${i}`,
      role: "UNPUBLISHED",
      themeStoreId: null,
    }),
  );
  await saveScanNodes(
    db,
    scanId,
    themes.map((theme) => ({
      node_id: theme.id,
      kind: "theme",
      content: theme,
    })),
  );

  console.log(`[mock] page ${page + 1}/${pages} saved`);
  return {
    next: page + 1 < pages ? String(page + 1) : null,
    cost: null,
    saved: themes.length,
  };
}

// Shopify reserves a query's *requested* cost (computed from the `first:` values) when it
// starts and refunds down to the *actual* cost when it ends. On a near-empty dev store the
// actual cost is tiny, so queries one at a time never drain the budget. Several expensive
// queries at once do: their reservations add up before any refund.
// Measured on the dev store: this query requests 58 points (actual ~10) against a
// 2000-point budget, so ~40 at once reserve more than the whole budget.
const BURST_SIZE = 40;
const BURST_QUERY = `#graphql
  query {
    products(first: 70) {
      nodes {
        id
        variants(first: 8) {
          nodes { id }
        }
      }
    }
  }`;

/**
 * Fires `BURST_SIZE` expensive queries at once, `rounds` times, to get throttled by Shopify
 * for real and see how the scan reacts: throttled queries are logged, and the lowest
 * budget seen goes back to the workflow, which waits before the next round.
 * Used to test workflow technology about resilience and reactivity to throttling.
 */
export async function stressBurst(
  store: UserStore,
  after: string | null,
  rounds: number,
) {
  "use step";

  const round = after ? Number(after) : 0;
  const shopi = getStoreShopifyClient(store);
  const results = await Promise.allSettled(
    Array.from({ length: BURST_SIZE }, () => shopi.queryWithCost(BURST_QUERY)),
  );

  const costs: QueryCost[] = [];
  const failures: string[] = [];
  for (const result of results) {
    if (result.status === "rejected") {
      failures.push(String(result.reason?.message ?? result.reason));
    } else if (result.value.cost) {
      costs.push(result.value.cost);
    }
  }

  // The lowest budget seen is the closest to what the next round will find.
  const lowest = costs.reduce<QueryCost | null>(
    (min, cost) =>
      !min ||
      cost.throttleStatus.currentlyAvailable <
        min.throttleStatus.currentlyAvailable
        ? cost
        : min,
    null,
  );
  const status = lowest?.throttleStatus;
  console.log(
    `[stress] round ${round + 1}/${rounds}: ${costs.length}/${BURST_SIZE} ok,` +
      ` requested ${lowest?.requestedQueryCost} (actual ${lowest?.actualQueryCost}),` +
      ` lowest budget ${status?.currentlyAvailable}/${status?.maximumAvailable},` +
      ` restores ${status?.restoreRate}/s`,
  );
  for (const failure of failures) console.log(`[stress]   failed: ${failure}`);

  // Every query failed: let Workflows retry the step.
  if (costs.length === 0) throw new Error(`All ${BURST_SIZE} queries failed`);

  return {
    next: round + 1 < rounds ? String(round + 1) : null,
    cost: lowest,
    saved: 0,
  };
}

const FLAKY_THEMES_PER_PAGE = 20;
const FLAKY_RETRY_AFTER_MS = 2000;

/**
 * Fake themes like the mock scan, but pages fail on purpose and then recover:
 * - page 1, 4, 7...: a plain error on the 1st attempt, retried right away
 * - page 2, 5, 8...: a RetryableError on the 1st and 2nd attempts, retried after 2 s
 * - page 0, 3, 6...: never fail
 * Pages fail *after* saving their nodes, so a retry also checks the insert ignores repeats.
 * Expected: the scan succeeds with exactly pages * 20 nodes.
 * Used to test workflow technology about recovering from transient failures.
 */
export async function flakyThemesPage(
  scanId: string,
  after: string | null,
  pages: number,
) {
  "use step";

  const page = after ? Number(after) : 0;
  const { attempt } = getStepMetadata();

  const themes: ShopifyTheme[] = Array.from(
    { length: FLAKY_THEMES_PER_PAGE },
    (_, i) => ({
      id: `gid://shopify/OnlineStoreTheme/flaky-${page}-${i}`,
      name: `Flaky theme ${page}-${i}`,
      role: "UNPUBLISHED",
      themeStoreId: null,
    }),
  );
  await saveScanNodes(
    db,
    scanId,
    themes.map((theme) => ({ node_id: theme.id, kind: "theme", content: theme })),
  );

  if (page % 3 === 1 && attempt <= 1) {
    console.log(`[flaky] page ${page + 1}/${pages}: failing (attempt ${attempt})`);
    throw new Error(`Flaky page ${page + 1}: transient failure`);
  }
  if (page % 3 === 2 && attempt <= 2) {
    console.log(
      `[flaky] page ${page + 1}/${pages}: failing, retry in ${FLAKY_RETRY_AFTER_MS} ms (attempt ${attempt})`,
    );
    throw new RetryableError(`Flaky page ${page + 1}: try again later`, {
      retryAfter: FLAKY_RETRY_AFTER_MS,
    });
  }

  console.log(`[flaky] page ${page + 1}/${pages} saved (attempt ${attempt})`);
  return {
    next: page + 1 < pages ? String(page + 1) : null,
    cost: null,
    saved: themes.length,
  };
}
