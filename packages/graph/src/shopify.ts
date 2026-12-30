import type { GraphNode } from "./types";

export type ShopifyGraphResource = {
  id: string;
  __typename?: string;
  name?: string;
  title?: string;
  displayName?: string;
  handle?: string;
  topic?: string;
  [key: string]: unknown;
};

export type ShopifyGraphNodeOptions = {
  storeDomain?: string;
  dependencies?: string[];
  resourceType?: string;
};

export function toShopifyGraphNode(
  resource: ShopifyGraphResource,
  options: ShopifyGraphNodeOptions = {},
): GraphNode {
  const label =
    resource.name ??
    resource.title ??
    resource.displayName ??
    resource.handle ??
    resource.topic ??
    resource.id;
  const { id: _id, __typename: _typename, ...metadata } = resource;

  return {
    id: resource.id,
    label: String(label),
    type: options.resourceType ?? resource.__typename,
    metadata,
    source: "shopify",
    externalId: resource.id,
    storeDomain: options.storeDomain,
    dependencies: options.dependencies ?? [],
  };
}
