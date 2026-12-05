export async function GET(request: Request) {
  // Shopify redirect from store OAUTH flow

  return await request.text();
}
