import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, Compass, Plus, Radar } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: watches, error } = await supabase
    .from("watches")
    .select("id,title,description,category,status,created_at")
    .order("created_at", { ascending: false });

  const watchCount = watches?.length ?? 0;
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/" className="brand"><span className="brand-mark">r</span> ripple</Link>
        <div>
          <div className="side-label">Workspace</div>
          <nav className="side-nav" style={{marginTop:10}}>
            <Link className="side-link active" href="/dashboard"><Radar size={16}/> Overview</Link>
            <Link className="side-link" href="/dashboard/watches"><Compass size={16}/> My watches</Link>
            <Link className="side-link" href="/dashboard/updates"><Bell size={16}/> Updates</Link>\n            <Link className="side-link" href="/dashboard/settings">AI providers</Link>
          </nav>
        </div>
        <div className="sidebar-bottom"><p>Ripple checks public sources and reports meaningful changes with evidence. You control what gets watched.</p></div>
      </aside>
      <main className="main-area">
        <div className="mobile-top"><Link href="/" className="brand"><span className="brand-mark">r</span> ripple</Link><span className="topbar-kicker">Workspace</span></div>
        <header className="topbar"><span className="topbar-kicker">Your intelligence workspace</span><div className="topbar-user"><span className="avatar">{(user.email?.[0] ?? "U").toUpperCase()}</span>{user.email}</div></header>
        <section className="content">
          <div className="page-heading">
            <div><div className="eyebrow">Overview</div><h1>What matters to you?</h1><p>Your watches keep track of changes across the public web.</p></div>
            <Link href="/dashboard/watches/new" className="btn btn-primary"><Plus size={14}/> Create a watch</Link>
          </div>
          {error ? <div className="alert">Could not load your watches. Check that the Ripple database migration has been applied.</div> : (
            <>
              <div className="stat-grid">
                <div className="card stat-card"><div className="stat-label">Active watches</div><div className="stat-value">{watchCount}</div><div className="stat-note">Your current monitoring topics</div></div>
                <div className="card stat-card"><div className="stat-label">New updates</div><div className="stat-value">—</div><div className="stat-note">Updates appear after the first successful scan</div></div>
                <div className="card stat-card"><div className="stat-label">Sources monitored</div><div className="stat-value">—</div><div className="stat-note">Discovered and manually added sources</div></div>
              </div>
              <div className="section-title"><h2>Your watches</h2><span>{watchCount} total</span></div>
              {watchCount ? <div className="watch-grid">{watches!.map((watch) => <article className="card watch-card" key={watch.id}><div className="watch-card-top"><span className="pill">{watch.category ?? "Custom watch"}</span><span className="pill pill-green">{watch.status}</span></div><h3>{watch.title}</h3><p>{watch.description}</p><div className="watch-meta"><span>Created {new Date(watch.created_at).toLocaleDateString()}</span><Link href={`/dashboard/watches/${watch.id}`}>Open watch →</Link></div></article>)}</div> : (
                <div className="card empty-state"><div className="empty-icon"><Compass size={21}/></div><h3>Your first watch starts here</h3><p>Describe a topic, opportunity or change you want to keep track of. Ripple can discover relevant sources, and you can add websites whenever you want.</p><Link href="/dashboard/watches/new" className="btn btn-primary"><Plus size={14}/> Create your first watch</Link></div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
