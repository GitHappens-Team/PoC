"use server";

import { redirect } from "next/navigation";
import { normalizeShopDomain } from "@repo/shopify";
import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import { requireOrgMembership } from "@repo/organization";
import { decorateUser } from "@repo/user/model";

export type ConnectStoreState = {
  shop?: string;
  org?: string;
  error?: string;
  orgError?: string;
};

export async function beginConnectStoreFlow(
  _prev: ConnectStoreState,
  formData: FormData,
): Promise<ConnectStoreState> {
  const session = await requireSonarSession("/panel/store/new");

  const org = formData.get("org")?.toString() ?? "";
  if (!(await requireOrgMembership(db, decorateUser(session), org))) {
    return { org, orgError: "Seleziona un'organizzazione di cui fai parte" };
  }

  const input = formData.get("shop")?.toString() ?? "";
  const shop = normalizeShopDomain(input);
  if (!shop) {
    return {
      shop: input,
      org,
      error: "Inserisci il dominio dello store, es. mio-store.myshopify.com",
    };
  }

  // The begin route returns Shopify's response as is: its signed state cookie has to reach the
  // browser byte for byte, and cookies().set would URL-encode it and break the callback check.
  redirect(`/panel/store/new/begin?shop=${encodeURIComponent(shop)}&org=${encodeURIComponent(org)}`);
}
