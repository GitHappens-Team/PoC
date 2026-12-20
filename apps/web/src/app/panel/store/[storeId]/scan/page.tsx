import { db } from "@/lib/db";
import { requireSonarSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { listStoreScans } from "@repo/store/scan.poc";
import { decorateUser } from "@repo/user/model";
import { pocStoreScan } from "./actions.poc";
import { ScanMonitor } from "./scan-monitor.poc";

const MOCK_PAGES = 30;
const STRESS_ROUNDS = 10;
const FLAKY_PAGES = 10;

export default async function StoreScan({
  params,
}: PageProps<"/panel/store/[storeId]/scan">) {
  const { storeId } = await params;
  const session = await requireSonarSession(`/panel/store/${storeId}`);
  const scans = await listStoreScans(db, decorateUser(session), storeId);

  return (
    <div className="flex flex-col gap-4 p-4">
      <h1>Scan PoC</h1>
      <div className="flex flex-wrap gap-2">
        <form
          action={async () => {
            "use server";

            await pocStoreScan(storeId);
          }}
        >
          <Button type="submit">Start scan</Button>
        </form>
        {/* Test modes: resume (mock), throttling (stress), step retries (flaky) */}
        <form
          action={async () => {
            "use server";

            await pocStoreScan(storeId, "mock", MOCK_PAGES);
          }}
        >
          <Button type="submit" variant="secondary">
            Mock scan ({MOCK_PAGES} pages)
          </Button>
        </form>
        <form
          action={async () => {
            "use server";

            await pocStoreScan(storeId, "stress", STRESS_ROUNDS);
          }}
        >
          <Button type="submit" variant="secondary">
            Stress scan ({STRESS_ROUNDS} rounds)
          </Button>
        </form>
        <form
          action={async () => {
            "use server";

            await pocStoreScan(storeId, "flaky", FLAKY_PAGES);
          }}
        >
          <Button type="submit" variant="secondary">
            Flaky scan ({FLAKY_PAGES} pages)
          </Button>
        </form>
      </div>
      <ScanMonitor scans={scans} />
    </div>
  );
}
