"use client";

import { useState } from "react";

export default function ReadButton({ id }: { id: string }) {
  const [loading, setLoading] = useState(false);
  async function markRead() {
    setLoading(true);
    try {
      const response = await fetch(`/api/updates/${id}/read`, { method: "POST" });
      if (!response.ok) throw new Error("Could not mark this update as read.");
      window.location.reload();
    } catch (error) { window.alert(error instanceof Error ? error.message : "Could not update."); }
    finally { setLoading(false); }
  }
  return <button className="text-button" type="button" onClick={markRead} disabled={loading}>{loading ? "Saving…" : "Mark as read"}</button>;
}
