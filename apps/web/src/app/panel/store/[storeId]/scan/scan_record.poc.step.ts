import { db } from "@/lib/db";
import { concludeScan, createScan, type ScanStatus } from "@repo/store/scan.poc";

export async function startScanRecord(
  scanId: string,
  storeId: string,
  runId: string,
) {
  "use step";

  await createScan(db, { scanId, storeId, runId });
}

export async function concludeScanRecord(
  scanId: string,
  status: Exclude<ScanStatus, "running">,
) {
  "use step";

  await concludeScan(db, scanId, status);
}
