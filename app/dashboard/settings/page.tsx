import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, KeyRound } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import ProviderManager from "./provider-manager";
export default async function SettingsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 return <div className="app-shell"><aside className="sidebar"><Link href="/" className="brand"><span className="brand-mark">r</span> ripple</Link><div><div className="side-label">Workspace</div><nav className="side-nav" style={{marginTop:10}}><Link className="side-link" href="/dashboard">Overview</Link><Link className="side-link" href="/dashboard/watches">My watches</Link><Link className="side-link" href="/dashboard/updates">Updates</Link><Link className="side-link active" href="/dashboard/settings"><KeyRound size={16}/> AI providers</Link></nav></div><div className="sidebar-bottom"><p>Your API keys are encrypted before storage and only used for your own Ripple scans.</p></div></aside><main className="main-area"><div className="mobile-top"><Link href="/" className="brand"><span className="brand-mark">r</span> ripple</Link></div><header className="topbar"><Link href="/dashboard" className="topbar-kicker"><ArrowLeft size={13}/> Back to overview</Link><div className="topbar-user">{user.email}</div></header><section className="content narrow-content"><div className="eyebrow">Your settings</div><h1>AI providers</h1><p className="page-intro">Connect your own AI accounts. Add more than one provider and choose which one Ripple uses by default. Model selection is optional.</p><ProviderManager/></section></main></div>;
}
