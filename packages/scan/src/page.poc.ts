import type { QueryCost } from "@repo/shopify";

/**
 * What scanning one page gives back to the workflow: only the cursor and the cost,
 * never the nodes (they're saved to the DB by the page itself).
 */
export interface ScanPage {
  /** Pass it as `after` for the next page; null when there are no more pages. */
  next: string | null;
  cost: QueryCost | null;
  saved: number;
}
