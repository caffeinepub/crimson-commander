import { usePlotterStore } from "@/store/plotterStore";
import { useEffect, useRef } from "react";

// Simulates cloud sync with offline detection and queued retry
export function useBackendSync() {
  const navLog = usePlotterStore((s) => s.navLog);
  const setSyncStatus = usePlotterStore((s) => s.setSyncStatus);
  const markEntrySynced = usePlotterStore((s) => s.markEntrySynced);
  const pendingCount = usePlotterStore((s) => s.pendingCount);
  const isOnlineRef = useRef(navigator.onLine);

  // Track online/offline status
  useEffect(() => {
    const onOnline = () => {
      isOnlineRef.current = true;
      setSyncStatus("pending");
    };
    const onOffline = () => {
      isOnlineRef.current = false;
      setSyncStatus("offline");
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    setSyncStatus(navigator.onLine ? "synced" : "offline");

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [setSyncStatus]);

  // Sync pending entries every 5 seconds
  useEffect(() => {
    if (pendingCount === 0) return;

    const timer = setTimeout(async () => {
      if (!isOnlineRef.current) {
        setSyncStatus("offline");
        return;
      }

      setSyncStatus("syncing");

      // Simulate network latency per entry
      const unsyncedEntries = navLog.filter((e) => !e.synced);
      for (const entry of unsyncedEntries) {
        await new Promise<void>((resolve) =>
          setTimeout(resolve, 80 + Math.random() * 120),
        );
        markEntrySynced(entry.id);
      }

      setSyncStatus("synced");
    }, 5000);

    return () => clearTimeout(timer);
  }, [pendingCount, navLog, setSyncStatus, markEntrySynced]);
}
