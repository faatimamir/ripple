import { createAdminClient } from "@/lib/supabase/admin";
import { analyzeChange } from "@/lib/ripple/ai";
import { canonicalizeUrl, contentHash, fetchPublicPage } from "@/lib/ripple/web";

type Watch = { id: string; user_id: string; title: string; description: string; status: string };
type Source = { id: string; url: string; title: string | null };

export async function scanWatch(watchId: string) {
  const db = createAdminClient();
  const { data: watch, error: watchError } = await db.from("watches").select("id,user_id,title,description,status").eq("id", watchId).single();
  if (watchError || !watch) throw new Error("Watch not found.");
  const item = watch as Watch;
  if (item.status !== "active") throw new Error("This watch is paused or archived.");
  const startedAt = new Date().toISOString();
  const { data: run, error: runError } = await db.from("scan_runs").insert({ watch_id: watchId, status: "running", started_at: startedAt }).select("id").single();
  if (runError || !run) throw new Error("Could not start scan.");
  const { data: sources, error: sourceError } = await db.from("sources").select("id,url,title").eq("watch_id", watchId).eq("enabled", true);
  if (sourceError) {
    await db.from("scan_runs").update({ status: "failed", error_message: sourceError.message, completed_at: new Date().toISOString() }).eq("id", run.id);
    throw new Error(sourceError.message);
  }
  let checked = 0;
  let changes = 0;
  const failures: string[] = [];
  for (const source of (sources || []) as Source[]) {
    try {
      const page = await fetchPublicPage(source.url);
      const canonical = canonicalizeUrl(page.url);
      const hash = contentHash(page.content);
      const { data: previous } = await db.from("snapshots").select("id,content_hash,extracted_content").eq("source_id", source.id).order("fetched_at", { ascending: false }).limit(1).maybeSingle();
      if (previous?.content_hash !== hash) {
        const { data: snapshot, error: snapshotError } = await db.from("snapshots").insert({ source_id: source.id, content_hash: hash, extracted_content: page.content, http_status: page.status }).select("id").single();
        if (snapshotError) throw snapshotError;
        if (previous) {
          const analysis = await analyzeChange({ watchTitle: item.title, watchDescription: item.description, sourceTitle: source.title || page.title, sourceUrl: canonical, previous: previous.extracted_content, current: page.content });
          const { data: update, error: updateError } = await db.from("updates").insert({
            watch_id: watchId, source_id: source.id, previous_snapshot_id: previous.id, current_snapshot_id: snapshot.id,
            change_type: analysis.change_type, summary: analysis.summary, evidence: [{ source_url: canonical, source_title: page.title, excerpts: analysis.evidence }],
            importance: analysis.importance, relevance_score: analysis.relevance_score,
          }).select("id").single();
          if (updateError) throw updateError;
          if (update) await db.from("notifications").upsert({ user_id: item.user_id, update_id: update.id }, { onConflict: "user_id,update_id", ignoreDuplicates: true });
          changes++;
        }
      }
      await db.from("sources").update({ canonical_url: canonical, title: page.title, last_checked_at: new Date().toISOString(), last_status: String(page.status) }).eq("id", source.id);
      checked++;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown source error";
      failures.push(`${source.url}: ${message}`);
      await db.from("sources").update({ last_checked_at: new Date().toISOString(), last_status: "error" }).eq("id", source.id);
    }
  }
  const status = failures.length ? (checked ? "partial" : "failed") : "completed";
  await db.from("scan_runs").update({
    status, sources_checked: checked, changes_found: changes,
    error_message: failures.length ? failures.slice(0, 5).join("\n").slice(0, 2000) : null,
    completed_at: new Date().toISOString(),
  }).eq("id", run.id);
  await db.from("watches").update({ last_scanned_at: new Date().toISOString() }).eq("id", watchId);
  return { run_id: run.id, status, sources_checked: checked, changes_found: changes, errors: failures };
}
