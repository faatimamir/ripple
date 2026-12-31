import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Plus, Radar } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function WatchesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: watches } = await supabase.from("watches").select("id,title,description,category,status,last_scanned_at").order("created_at", { ascending: false });
  return <div className="app-shell"><aside className="sidebar"><Link href="/" className="brand"><span className="brand-mark">r</span> ripple</Link><nav className="side-nav"><Link className="side-link" href="/dashboard"><Radar size={16}/> Overview</Link><Link className="side-link active" href="/dashboard/watches">My watches</Link><Link className="side-link" href="/dashboard/updates">Updates</Link></nav></aside><main className="main-area"><header className="topbar"><Link href="/dashboard" className="topbar-kicker"><ArrowLeft size={13}/> Overview</Link></header><section className="content"><div className="page-heading"><div><div className="eyebrow">Workspace</div><h1>My watches</h1><p>Topics and changes Ripple is following for you.</p></div><Link href="/dashboard/watches/new" className="btn btn-primary"><Plus size={14}/> New watch</Link></div>{watches?.length ? <div className="watch-grid">{watches.map(w=><article className="card watch-card" key={w.id}><div className="watch-card-top"><span className="pill">{w.category || "Custom watch"}</span><span className="pill">{w.status}</span></div><h3>{w.title}</h3><p>{w.description}</p><div className="watch-meta"><span>{w.last_scanned_at ? `Scanned ${new Date(w.last_scanned_at).toLocaleDateString()}` : "Not scanned yet"}</span><Link href={`/dashboard/watches/${w.id}`}>Open watch →</Link></div></article>)}</div> : <div className="card empty-state"><h3>No watches yet</h3><p>Create a watch to start monitoring public sources.</p><Link className="btn btn-primary" href="/dashboard/watches/new">Create a watch</Link></div>}</section></main></div>;
}
