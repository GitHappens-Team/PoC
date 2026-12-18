import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { fetchShopInfo, type ShopifyCount } from "@repo/shopify";
import { listUserStores } from "@repo/store";
import { decorateUser } from "@repo/user/model";
import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import { getShopifyClient } from "@/lib/shopify";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/** Renders one labeled value in the store overview. */
function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-sm font-medium">{label}</p>
      <div className="text-sm text-ink-muted">{children}</div>
    </div>
  );
}

// Shopify marks counts that hit its cap as lower bounds, not exact totals.
function countLabel(value: ShopifyCount) {
  const count = value.count.toLocaleString();
  return value.precision === "EXACT" ? count : `At least ${count}`;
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
  const info = await fetchShopInfo(getShopifyClient(store)).catch(
    (error: Error) => {
      console.error(`Shop info for ${store.storeFqdn} failed:`, error.message);
      return null;
    },
  );

  return (
    <div className="flex flex-col gap-4 p-4">
      <h1 className="text-title">Store</h1>
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Store information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Detail label="Store name">{info?.name ?? store.storeFqdn}</Detail>
          <Detail label="Credentials">
            {info ? "Connected and verified" : "Could not be verified"}
          </Detail>
          {info && (
            <>
              <Detail label="Description">
                {info.description || "Not provided"}
              </Detail>
              <Detail label="Business address">
                {info.address ?? "Not provided"}
              </Detail>
              <Detail label="Online store">
                <a
                  className="underline"
                  href={info.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {info.url}
                </a>
              </Detail>
              <Detail label="Primary domain">
                {info.primaryDomain.host}
                <div>
                  SSL {info.primaryDomain.sslEnabled ? "enabled" : "disabled"}
                </div>
              </Detail>
              <Detail label="Shopify domain">{info.myshopifyDomain}</Detail>
              <Detail label="Plan">
                {info.plan.name}
                {info.plan.isPlus ? " · Shopify Plus" : ""}
                {info.plan.partnerDevelopment ? " · Development store" : ""}
              </Detail>
              <Detail label="Currency">{info.currencyCode}</Detail>
              <Detail label="Timezone">
                {info.ianaTimezone} ({info.timezoneAbbreviation})
              </Detail>
              <Detail label="Units">
                {info.unitSystem} · {info.weightUnit}
              </Detail>
              <Detail label="Taxes">
                Prices include tax: {info.taxesIncluded ? "Yes" : "No"} ·
                Shipping taxed: {info.taxShipping ? "Yes" : "No"}
              </Detail>
              <Detail label="Store setup">
                {info.setupRequired ? "Setup required" : "Complete"}
              </Detail>
              <Detail label="Created">
                <time dateTime={info.createdAt}>
                  {info.createdAt.slice(0, 10)}
                </time>
              </Detail>
              <Detail label="Last updated">
                <time dateTime={info.updatedAt}>
                  {info.updatedAt.slice(0, 10)}
                </time>
              </Detail>
            </>
          )}
        </CardContent>
      </Card>
      {info && (
        <>
          <Card className="max-w-3xl">
            <CardHeader>
              <CardTitle>Catalog</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Detail label="Products">
                {countLabel(info.productCounts.total)}
              </Detail>
              <Detail label="Active products">
                {countLabel(info.productCounts.active)}
              </Detail>
              <Detail label="Draft products">
                {countLabel(info.productCounts.draft)}
              </Detail>
              <Detail label="Archived products">
                {countLabel(info.productCounts.archived)}
              </Detail>
              <Detail label="Collections">
                {countLabel(info.collectionCount)}
              </Detail>
            </CardContent>
          </Card>
          <Card className="max-w-3xl">
            <CardHeader>
              <CardTitle>Granted permissions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {info.grantedScopes.length ? (
                info.grantedScopes.map((scope) => (
                  <div
                    className="min-w-52 rounded-md bg-muted px-3 py-2"
                    key={scope.handle}
                  >
                    <code className="text-xs">{scope.handle}</code>
                    <p className="text-xs text-ink-muted">
                      {scope.description}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-ink-muted">No scopes returned</p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
