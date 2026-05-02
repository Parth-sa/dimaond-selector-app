"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function VdbSyncButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSync() {
    if (!confirm("Sync diamonds from VDB API? This will fetch latest inventory.")) {
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch("/api/sync/vdb?force=true", { method: "GET" });
      const data = await res.json();
      
      if (res.ok) {
        alert(`Synced ${data.count} diamonds from VDB!`);
        router.refresh();
      } else {
        alert(`Sync failed: ${data.error}`);
      }
    } catch (error) {
      alert("Sync failed: Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      className="button-secondary"
      style={{ backgroundColor: "#1565c0", color: "white" }}
      onClick={handleSync}
      disabled={loading}
    >
      {loading ? "Syncing..." : "Sync VDB Diamonds"}
    </button>
  );
}
