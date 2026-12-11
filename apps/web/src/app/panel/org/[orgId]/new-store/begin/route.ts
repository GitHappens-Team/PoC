import { redirect } from "next/navigation";
import { normalizeShopDomain } from "@repo/shopify";
import { beginStoreConnection } from "@repo/shopify/connect-store";
import { requireSonarSession } from "@/lib/session";
import { getShopifyApp, STORE_CALLBACK_PATH } from "@/lib/shopify";

/** Reached from the new-store form's action: hands the browser over to Shopify's authorize page. */
export async function GET(request: Request) {
  await requireSonarSession("/panel/new-store");

  const shop = normalizeShopDomain(
    new URL(request.url).searchParams.get("shop") ?? "",
  );
  if (!shop) redirect("/panel/new-store");

  return beginStoreConnection(getShopifyApp(), {
    shop,
    callbackPath: STORE_CALLBACK_PATH,
    request,
  });
}
