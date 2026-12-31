"use client";

import { useState } from "react";
import { Play, LoaderCircle } from "lucide-react";

export default function ScanButton({ id }: { id: string }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  async function scan() {
    setLoading(true); setMessage("");
    try {
      const response = await fetch(`/api/watches/${id}/scan`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Scan failed.");
      setMessage(`Checked ${result.sources_checked} sources · ${result.changes_found} changes found`);
      window.location.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Scan failed."); }
    finally { setLoading(false); }
  }
  return <div><button className="btn btn-primary" onClick={scan} disabled={loading}>{loading ? <LoaderCircle size={14} className="spin"/> : <Play size={14}/>} {loading ? "Scanning…" : "Scan now"}</button>{message && <p className="form-hint" role="status">{message}</p>}</div>;
}
