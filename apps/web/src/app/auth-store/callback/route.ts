import { getShopifyApp } from "@/lib/shopify";

export async function GET(request: Request) {
  // Shopify redirect from store OAUTH flow
  const exchange = await getShopifyApp().auth.callback({ rawRequest: request }); // TODO: Move to shopify package

  return new Response(JSON.stringify(exchange));
}
