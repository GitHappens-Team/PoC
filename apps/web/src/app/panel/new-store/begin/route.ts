import { requireSession } from "@/lib/session";
import { getDefaultShopifyClient } from "@/lib/shopify";
import { beginStoreConnection } from "@repo/shopify/connect-store"

export async function GET(request: Request) {
    await requireSession("/panel/new-store");

    const client = getDefaultShopifyClient();

    await beginStoreConnection()
}