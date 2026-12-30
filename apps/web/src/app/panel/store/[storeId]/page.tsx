import { notFound } from "next/navigation";
import Link from "next/link";
import { fetchShopInfo } from "@repo/shopify";
import { listUserStores } from "@repo/store";
import { decorateUser } from "@repo/user/model";
import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import { getStoreShopifyClient } from "@/lib/shopify";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RemoveStoreButton } from "./remove-store-button";
import { Button } from "@/components/ui/button";

/** Renders one labeled value in the store overview. */
function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm font-medium">{label}</p>
      <div className="text-sm text-ink-muted">{value}</div>
    </div>
  );
}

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
    <div className="flex flex-col gap-4 p-4">
      <h1 className="text-title">Store</h1>
      <Button asChild variant="outline" className="w-fit">
        <Link href={`/panel/store/${store.storeId}/graph`}>
          View dependency graph
        </Link>
      </Button>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{info?.name ?? store.storeFqdn}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          <div>
            <p className="text-sm font-medium">Address</p>
            <a
              className="text-sm text-ink-muted underline"
              href={`https://${store.storeFqdn}`}
              target="_blank"
              rel="noreferrer"
            >
              {store.storeFqdn}
            </a>
          </div>
          <div>
            <p className="text-sm font-medium">Credentials</p>
            <p className="text-sm text-ink-muted">
              {info ? "Connected and verified" : "Could not be verified"}
            </p>
          </div>
          <Detail label="Your effective role" value={store.role} />
        </CardContent>
      </Card>
      {store.role === "Admin" && (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>Remove store</CardTitle>
          </CardHeader>
          <CardContent>
            <RemoveStoreButton
              storeId={store.storeId}
              storeFqdn={store.storeFqdn}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
