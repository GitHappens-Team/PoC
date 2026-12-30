// Apart from metafield-definitions.poc so the workflow can import it: workflow code
// can't pull in the DB client that module depends on.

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
