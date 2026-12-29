"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { StoreScan } from "@repo/store/scan.poc";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const POLL_MS = 3000;

const STATUS_LABEL: Record<StoreScan["status"], string> = {
  running: "Running…",
  succeeded: "Succeeded",
  failed: "Failed",
};

const STATUS_CLASS: Record<StoreScan["status"], string> = {
  running: "text-ink-muted",
  succeeded: "text-ink",
  failed: "text-destructive",
};

/** The store's latest scans. While one is running, the page refreshes itself to follow it. */
export function ScanMonitor({ scans }: { scans: StoreScan[] }) {
  const router = useRouter();
  const running = scans.some((s) => s.status === "running");

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => router.refresh(), POLL_MS);
    return () => clearInterval(timer);
  }, [running, router]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Scans</CardTitle>
        <CardDescription>
          {running ? "Following the running scan…" : "Latest scans of this store"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {scans.length === 0 ? (
          <p className="text-body text-ink-muted">No scans yet.</p>
        ) : (
          <ul className="flex flex-col divide-y">
            {scans.map((s) => (
              <li
                key={s.scanId}
                className="grid grid-cols-4 gap-2 py-2 text-sm"
              >
                <span className={STATUS_CLASS[s.status]}>
                  {STATUS_LABEL[s.status]}
                </span>
                {/* Formatted in the browser's locale, which can differ from the server's */}
                <span suppressHydrationWarning>
                  {s.startedAt.toLocaleString()}
                </span>
                <span className="text-ink-muted">
                  {s.concludedAt ? duration(s.startedAt, s.concludedAt) : "—"}
                </span>
                <span>{s.nodes} nodes</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function duration(from: Date, to: Date) {
  const seconds = Math.round((to.getTime() - from.getTime()) / 1000);
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}
