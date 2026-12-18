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

  console.log(JSON.stringify(themes));
}
