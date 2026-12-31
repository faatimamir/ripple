"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";

export default function StatusControl({ id, status }: { id: string; status: string }) {
  const [loading, setLoading] = useState(false);
  async function change() {
    setLoading(true);
    try {
      const next = status === "active" ? "paused" : "active";
      const response = await fetch(`/api/watches/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: next }) });
      if (!response.ok) throw new Error("Could not update this watch.");
      window.location.reload();
    } catch (error) { window.alert(error instanceof Error ? error.message : "Could not update this watch."); }
    finally { setLoading(false); }
  }
  return <button className="btn btn-secondary" onClick={change} disabled={loading}>{status === "active" ? <Pause size={14}/> : <Play size={14}/>} {status === "active" ? "Pause watch" : "Resume watch"}</button>;
}
