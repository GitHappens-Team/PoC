import { db } from "@/lib/db";
import { getStoreShopifyClient } from "@/lib/shopify";
import { fetchPage } from "@repo/shopify/paginate.poc";
import { UserStore } from "@repo/store";
import { saveScanNodes } from "@repo/store/scan.poc";

export interface ShopifyMetafieldDefinition {
  id: string;
  name: string;
  namespace: string;
  key: string;
  ownerType: string;
  type: { name: string };
  /** How many values exist: 0 means the definition is never populated. */
  metafieldsCount: number;
  /** e.g. `metaobject_definition_id` for metaobject references: needed later for the edges. */
  validations: { name: string; value: string | null }[];
}

// `metafieldDefinitions` has no "all owners" form: ownerType is required, so the workflow
// paginates once per owner type. Only owners our scopes can read (read_products,
// read_content); CUSTOMER and ORDER would need read_customers / read_orders.
export const METAFIELD_OWNER_TYPES = [
  "PRODUCT",
  "PRODUCTVARIANT",
  "COLLECTION",
  "PAGE",
  "BLOG",
  "ARTICLE",
  "SHOP",
] as const;

export type MetafieldOwnerType = (typeof METAFIELD_OWNER_TYPES)[number];

const METAFIELD_DEFINITIONS_QUERY = `#graphql
  query ($ownerType: MetafieldOwnerType!, $first: Int!, $after: String) {
    metafieldDefinitions(ownerType: $ownerType, first: $first, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes {
        id
        name
        namespace
        key
        ownerType
        type { name }
        metafieldsCount
        validations { name value }
      }
    }
  }`;

/**
 * One page of the store's metafield definitions for one owner type, saved as scan nodes.
 * Same shape as `scanThemesPage`: only the cursor and the cost go back to the workflow.
 */
export async function scanMetafieldDefinitionsPage(
  store: UserStore,
  scanId: string,
  ownerType: MetafieldOwnerType,
  after: string | null,
) {
  "use step";

  const shopi = getStoreShopifyClient(store);
  const page = await fetchPage<ShopifyMetafieldDefinition>(
    shopi,
    METAFIELD_DEFINITIONS_QUERY,
    ["metafieldDefinitions"],
    { after, variables: { ownerType } },
  );

  await saveScanNodes(
    db,
    scanId,
    page.nodes.map((definition) => ({
      node_id: definition.id,
      kind: "metafield_definition",
      content: definition,
    })),
  );

  return { next: page.next, cost: page.cost, saved: page.nodes.length };
}
