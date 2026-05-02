"use client";

import { useRouter } from "next/navigation";

export function FixIdsButton() {
  const router = useRouter();

  async function handleFixIds() {
    if (!confirm("Generate missing variant IDs for all diamonds?")) {
      return;
    }
    
    const res = await fetch("/api/vendors/diamonds/fix-ids", { method: "POST" });
    
    if (res.ok) {
      router.refresh();
    } else {
      alert("Failed to fix IDs");
    }
  }

  return (
    <button
      type="button"
      className="button-secondary"
      style={{ backgroundColor: "#e65100", color: "white" }}
      onClick={handleFixIds}
    >
      Fix Missing IDs
    </button>
  );
}