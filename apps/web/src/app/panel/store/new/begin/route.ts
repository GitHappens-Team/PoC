import { redirect } from "next/navigation";
import { normalizeShopDomain } from "@repo/shopify";
import { beginStoreConnection } from "@repo/shopify/connect-store";
import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import { requireOrgMembership } from "@repo/organization";
import { decorateUser } from "@repo/user/model";
import { getShopifyApp, STORE_CALLBACK_PATH } from "@/lib/shopify";

/** Reached from the new-store form's action: hands the browser over to Shopify's authorize page. */
export async function GET(request: Request) {
  const session = await requireSonarSession("/panel/store/new");

  const params = new URL(request.url).searchParams;
  const shop = normalizeShopDomain(params.get("shop") ?? "");
  const org = params.get("org") ?? "";
  if (!shop || !(await requireOrgMembership(db, decorateUser(session), org)))
    redirect("/panel/store/new");

  const response = await beginStoreConnection(getShopifyApp(), {
    shop,
    callbackPath: STORE_CALLBACK_PATH,
    request,
  });

  // The callback needs to know which organization the store is being connected to
  response.headers.append(
    "Set-Cookie",
    `sonar_store_org=${encodeURIComponent(org)}; Path=/auth-store; Max-Age=600; HttpOnly; SameSite=Lax`,
  );
  return response;
}
