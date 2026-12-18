import { notFound } from "next/navigation";
import { fetchShopInfo } from "@repo/shopify";
import { listUserStores } from "@repo/store";
import { decorateUser } from "@repo/user/model";
import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import { getStoreShopifyClient } from "@/lib/shopify";
import { Button } from "@/components/ui/button";
import { pocStoreScan } from "./actions.poc";

export default async function StoreScan({
  params,
}: PageProps<"/panel/store/[storeId]/scan">) {
  const { storeId } = await params;
  const session = await requireSonarSession(`/panel/store/${storeId}`);

  return (
    <div className="flex flex-col gap-2 p-4">
      <h1>Scan PoC</h1>
      <form
        action={async () => {
          "use server";

          await pocStoreScan(storeId);
        }}
      >
        <Button type="submit">Start scan</Button>
      </form>
    </div>
  );
}
