import { getStoreShopifyClient } from "@/lib/shopify";
import { UserStore } from "@repo/store";

export async function scanThemes(store: UserStore) {
  "use step";

  const shopi = getStoreShopifyClient(store);

  const themes = await shopi.query(`#graphql
        query {
            themes (first: 1) {
                nodes {
                    id
                    name
                    themeStoreId
                }
            }
        }`);

  // Recursive discovery
  // ? Problem: the theme scan brings up new elements to explore
  // * Solution: an Expander interface for every NodeKind. We launch the scan calling expand on a dummy top-level store, which expands Themes, Apps, Catalogue, etc..., then we call expand on every of its children.
  // * Pros: flexible, clean, data flow respected and optimized (one-time retrievals)
  // ! Cons: you lose control of exactly what's needed per every scan, system is less diagnosable
  // * Core rules: never allow an adapter to enqueue an exploration directly, always call interfaces from domain logic. Basically, respect the architecture and DI.
  // * Result: parenting relationships are given by the exploration, other relationships need the full graph to be explored
  // TODO: Assemble graph (of themes for now), save into DB, show with ReactFlow (next issue)
  // TODO: Convert to business object

  console.log(JSON.stringify(themes));
}
