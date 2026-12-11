"use server";

import { redirect } from "next/navigation";
import { normalizeShopDomain } from "@repo/shopify";
import { requireSonarSession } from "@/lib/session";

export type ConnectStoreState = { shop?: string; error?: string };

export async function beginConnectStoreFlow(
  _prev: ConnectStoreState,
  formData: FormData,
): Promise<ConnectStoreState> {
  await requireSonarSession("/panel/new-store");

  const input = formData.get("shop")?.toString() ?? "";
  const shop = normalizeShopDomain(input);
  if (!shop) {
    return {
      shop: input,
      error: "Inserisci il dominio dello store, es. mio-store.myshopify.com",
    };
  }

  // The begin route returns Shopify's response as is: its signed state cookie has to reach the
  // browser byte for byte, and cookies().set would URL-encode it and break the callback check.
  redirect(`/panel/new-store/begin?shop=${encodeURIComponent(shop)}`);
}
