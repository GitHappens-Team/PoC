import { notFound } from "next/navigation";
import { fetchShopInfo } from "@repo/shopify";
import { listUserStores } from "@repo/store";
import { decorateUser } from "@repo/user/model";
import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import { getStoreShopifyClient } from "@/lib/shopify";

export default async function StoreDashboard({
  params,
}: PageProps<"/panel/store/[storeId]">) {
  const { storeId } = await params;
  const session = await requireSonarSession(`/panel/store/${storeId}`);

  const stores = await listUserStores(db, decorateUser(session));
  const store = stores.find((s) => s.storeId === storeId);
  if (!store) notFound();

  // A store we can't reach is shown as such, not as an error page
  const info = await fetchShopInfo(getStoreShopifyClient(store)).catch(
    (error: Error) => {
      console.error(`Shop info for ${store.storeFqdn} failed:`, error.message);
      return null;
    },
  );

  return (
    <div className="flex flex-col gap-2 p-4">
      <h1 className="text-title">{info?.name ?? store.storeFqdn}</h1>
      {info ? (
        <p className="text-body text-ink-muted">
          {store.storeFqdn} · {info.planName} plan
        </p>
      ) : (
        <p className="text-body text-ink-muted">
          Couldn&apos;t reach Shopify for {store.storeFqdn}. If this keeps
          happening, connect the store again.
        </p>
      )}
    </div>
  );
}
