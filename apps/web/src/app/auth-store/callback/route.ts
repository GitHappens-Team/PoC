import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { completeStoreConnection } from "@repo/shopify/connect-store";
import { requireOrgMembership } from "@repo/organization";
import { connectStore } from "@repo/store";
import { decorateUser } from "@repo/user/model";
import { getCipher } from "@/lib/crypto";
import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import { getShopifyApp } from "@/lib/shopify";

/** Shopify sends the merchant back here after they approve the install. */
export async function GET(request: Request) {
  const session = await requireSonarSession("/panel/store/new");

  // Set by /panel/store/new/begin; checked again since the cookie comes from the browser
  const org = (await cookies()).get("sonar_store_org")?.value ?? "";
  if (!org || !(await requireOrgMembership(db, decorateUser(session), org)))
    redirect("/panel/store/new");

  const { headers, shop, token } = await completeStoreConnection(
    getShopifyApp(),
    { request },
  );
  const storeId = await connectStore(db, getCipher(), {
    organization: org,
    shop,
    token,
  });

  // Shopify's headers clear its state cookie; ours is no longer needed either
  headers.append(
    "Set-Cookie",
    "sonar_store_org=; Path=/auth-store; Max-Age=0; HttpOnly; SameSite=Lax",
  );
  headers.set("Location", `/panel/store/${storeId}`);
  return new Response(null, { status: 302, headers });
}
