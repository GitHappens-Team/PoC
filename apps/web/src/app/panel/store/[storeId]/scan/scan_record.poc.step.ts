import { db } from "@/lib/db";
import { concludeScan, type ScanStatus } from "@repo/store/scan.poc";

export async function concludeScanRecord(
  scanId: string,
  status: Exclude<ScanStatus, "running">,
) {
  "use step";

  await concludeScan(db, scanId, status);
}
