import { cookies } from "next/headers";
import {
  completeStoreConnection,
  StoreConnectionError,
} from "@repo/shopify/connect-store";
import { requireOrgMembership } from "@repo/organization";
import { connectStore } from "@repo/store";
import { decorateUser } from "@repo/user/model";
import { getCipher } from "@/lib/crypto";
import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import { getShopifyApp } from "@/lib/shopify";

const ORG_COOKIE = "sonar_store_org";
const CLEAR_ORG_COOKIE = `${ORG_COOKIE}=; Path=/auth-store; Max-Age=0; HttpOnly; SameSite=Lax`;

/** Reasons the new-store page knows how to explain (see panel/store/new/page.tsx). */
type FailureReason = "expired" | "invalid" | "rejected" | "org" | "failed";

function backToForm(reason: FailureReason, headers = new Headers()) {
  headers.append("Set-Cookie", CLEAR_ORG_COOKIE);
  headers.set("Location", `/panel/store/new?error=${reason}`);
  return new Response(null, { status: 302, headers });
}

/** Shopify sends the merchant back here after they approve the install. */
export async function GET(request: Request) {
  const session = await requireSonarSession("/panel/store/new");

  // Set by /panel/store/new/begin and gone after 10 minutes; checked again since
  // the cookie comes from the browser
  const org = (await cookies()).get(ORG_COOKIE)?.value;
  if (!org) return backToForm("expired");
  if (!(await requireOrgMembership(db, decorateUser(session), org)))
    return backToForm("org");

  let connection;
  try {
    connection = await completeStoreConnection(getShopifyApp(), { request });
  } catch (error) {
    // Messages only: Shopify errors can carry the request URL with its code and HMAC
    console.error("Store connection failed:", (error as Error).message);
    return backToForm(
      error instanceof StoreConnectionError ? error.reason : "failed",
    );
  }

  const { headers, shop, token } = connection;
  let storeId: string;
  try {
    storeId = await connectStore(db, getCipher(), {
      organization: org,
      shop,
      token,
    });
  } catch (error) {
    console.error("Saving the connected store failed:", (error as Error).message);
    return backToForm("failed", headers);
  }

  // Shopify's headers clear its state cookie
  headers.append("Set-Cookie", CLEAR_ORG_COOKIE);
  headers.set("Location", `/panel/store/${storeId}`);
  return new Response(null, { status: 302, headers });
}
