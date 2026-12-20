import { throttleDelayMs } from "@repo/shopify/paginate.poc";
import { UserStore } from "@repo/store";
import { sleep } from "workflow";
import { fetchThemesPage, type ShopifyTheme } from "./scan_themes.poc.step";

export async function scanStore(store: UserStore) {
  "use workflow";

  const themes = await scanThemes(store);
  console.log(`Scanned ${themes.length} themes`, themes);

  // TODO: build the graph and save it (no DB yet)
  return { themes };
}

/**
 * Pages through the themes, one step per page: a retry or a resume restarts from the
 * last page. Between pages it sleeps (durably, not inside a step) when Shopify's
 * query budget is too low for the next one.
 */
async function scanThemes(store: UserStore) {
  const themes: ShopifyTheme[] = [];
  let after: string | null = null;

  do {
    const page = await fetchThemesPage(store, after);
    themes.push(...page.nodes);
    after = page.next;

    const wait = throttleDelayMs(page.cost);
    if (after && wait > 0) await sleep(wait);
  } while (after);

  return themes;
}
