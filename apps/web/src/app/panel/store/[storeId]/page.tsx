import { notFound } from "next/navigation";
import { listUserStores } from "@repo/store";
import { decorateUser } from "@repo/user/model";
import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RemoveStoreButton } from "./remove-store-button";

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

  return (
    <div className="flex flex-col gap-4 p-4">
      <h1 className="text-title">Store</h1>
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Store information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Detail label="Store domain" value={store.storeFqdn} />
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
