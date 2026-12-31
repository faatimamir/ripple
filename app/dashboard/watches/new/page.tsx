"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowLeft, LoaderCircle, Sparkles } from "lucide-react";

export default function NewWatchPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [urls, setUrls] = useState("");
  const [discover, setDiscover] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const response = await fetch("/api/watches", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title, description, category: category || null, urls: urls.split("\n").map((url) => url.trim()).filter(Boolean), discover }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create watch.");
      router.push(`/dashboard/watches/${result.watch.id}?created=1`);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create watch."); }
    finally { setLoading(false); }
  }
  return <div className="app-shell"><aside className="sidebar"><Link href="/" className="brand"><span className="brand-mark">r</span> ripple</Link><div className="sidebar-bottom"><p>Describe the change you care about. Ripple will find sources and keep the evidence attached.</p></div></aside><main className="main-area"><div className="mobile-top"><Link href="/" className="brand"><span className="brand-mark">r</span> ripple</Link></div><header className="topbar"><Link href="/dashboard" className="topbar-kicker"><ArrowLeft size={13}/> Back to overview</Link></header><section className="content narrow-content"><div className="eyebrow">New watch</div><h1>What should Ripple follow?</h1><p className="page-intro">Describe the topic or outcome you want to keep up with. You don’t need to know the websites yet.</p><form className="watch-form card" onSubmit={submit}><label htmlFor="watch-title">Give your watch a name</label><input className="input" id="watch-title" required minLength={2} maxLength={120} placeholder="e.g. Fully funded AI master's scholarships" value={title} onChange={e=>setTitle(e.target.value)}/><label htmlFor="watch-description">What should Ripple look for?</label><textarea className="input textarea" id="watch-description" required minLength={5} maxLength={3000} rows={5} placeholder="Describe what matters, such as eligibility, deadlines, funding amounts, policy changes or new announcements." value={description} onChange={e=>setDescription(e.target.value)}/><label htmlFor="watch-category">Category <span className="muted">(optional)</span></label><input className="input" id="watch-category" placeholder="Education, technology, policy…" value={category} onChange={e=>setCategory(e.target.value)}/><label htmlFor="watch-urls">Websites to include <span className="muted">(optional, one per line)</span></label><textarea className="input textarea" id="watch-urls" rows={3} placeholder="https://example.gov\nhttps://university.example" value={urls} onChange={e=>setUrls(e.target.value)}/><label className="check-row"><input type="checkbox" checked={discover} onChange={e=>setDiscover(e.target.checked)}/> <span><strong>Discover sources automatically</strong><small>Use your default AI provider to suggest relevant public sources.</small></span></label>{error && <div className="alert" role="alert">{error}</div>}<button className="btn btn-primary" type="submit" disabled={loading}>{loading ? <LoaderCircle size={15} className="spin"/> : <Sparkles size={15}/>} {loading ? "Creating your watch…" : "Create watch and find sources"}</button></form></section></main></div>;
}
