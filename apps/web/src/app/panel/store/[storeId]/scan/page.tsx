import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { listStoreScans } from "@repo/store/scan.poc";
import { decorateUser } from "@repo/user/model";
import { pocStoreScan } from "./actions.poc";
import { ScanMonitor } from "./scan-monitor.poc";

export default async function StoreScan({
  params,
}: PageProps<"/panel/store/[storeId]/scan">) {
  const { storeId } = await params;
  const session = await requireSonarSession(`/panel/store/${storeId}`);
  const scans = await listStoreScans(db, decorateUser(session), storeId);

  return (
    <div className="flex flex-col gap-4 p-4">
      <h1>Scan PoC</h1>
      <form
        action={async () => {
          "use server";

          await pocStoreScan(storeId);
        }}
      >
        <Button type="submit">Start scan</Button>
      </form>
      <ScanMonitor scans={scans} />
    </div>
  );
}
