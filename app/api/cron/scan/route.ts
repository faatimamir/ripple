import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { scanWatch } from "@/lib/ripple/scan";

export const maxDuration = 300;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const db = createAdminClient();
  const { data: watches, error } = await db.from("watches").select("id").eq("status", "active").order("last_scanned_at", { ascending: true, nullsFirst: true }).limit(20);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const results = [];
  for (const watch of watches || []) {
    try { results.push({ watch_id: watch.id, ...(await scanWatch(watch.id)) }); }
    catch (err) { results.push({ watch_id: watch.id, status: "failed", error: err instanceof Error ? err.message : "Scan failed." }); }
  }
  return NextResponse.json({ processed: results.length, results });
}
