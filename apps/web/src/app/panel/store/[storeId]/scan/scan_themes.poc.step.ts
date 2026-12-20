import { db } from "@/lib/db";
import { getStoreShopifyClient } from "@/lib/shopify";
import { fetchPage } from "@repo/shopify/paginate.poc";
import { UserStore } from "@repo/store";
import { saveScanNodes } from "@repo/store/scan.poc";

export interface ShopifyTheme {
  id: string;
  name: string;
  role: string;
  themeStoreId: number | null;
}

const THEMES_QUERY = `#graphql
  query ($first: Int!, $after: String) {
    themes(first: $first, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes {
        id
        name
        role
        themeStoreId
      }
    }
  }`;

// Recursive discovery
// ? Problem: the theme scan brings up new elements to explore
// * Solution: an Expander interface for every NodeKind. We launch the scan calling expand on a dummy top-level store, which expands Themes, Apps, Catalogue, etc..., then we call expand on every of its children.
// * Pros: flexible, clean, data flow respected and optimized (one-time retrievals)
// ! Cons: you lose control of exactly what's needed per every scan, system is less diagnosable
// * Core rules: never allow an adapter to enqueue an exploration directly, always call interfaces from domain logic. Basically, respect the architecture and DI.
// * Result: parenting relationships are given by the exploration, other relationships need the full graph to be explored
// TODO: Assemble graph (of themes for now), save into DB, show with ReactFlow (next issue)
// TODO: Convert to business object

/**
 * One page of the store's themes, saved as scan nodes. The workflow loops over pages,
 * one step each; only the cursor and the cost go back to it, not the themes.
 */
export async function scanThemesPage(
  store: UserStore,
  scanId: string,
  after: string | null,
) {
  "use step";

  const shopi = getStoreShopifyClient(store);
  const page = await fetchPage<ShopifyTheme>(shopi, THEMES_QUERY, ["themes"], {
    after,
  });

  await saveScanNodes(
    db,
    scanId,
    page.nodes.map((theme) => ({
      node_id: theme.id,
      kind: "theme",
      content: theme,
    })),
  );

  return { next: page.next, cost: page.cost, saved: page.nodes.length };
}
