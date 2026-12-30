import Link from "next/link";
import { ArrowRight, Bell, Compass, FileSearch, Radar, ShieldCheck, Sparkles } from "lucide-react";

const examples = [
  { icon: "🎓", title: "Fully funded UK master's scholarships", detail: "Track eligibility, tuition coverage, stipends and application deadlines." },
  { icon: "↗", title: "Changes to a product's pricing", detail: "Know when official pricing, plans or usage limits change." },
  { icon: "⌁", title: "Policies and programme updates", detail: "Follow the official sources that publish the changes you care about." },
];

const steps = [
  { icon: Compass, title: "Describe what matters", detail: "Write a goal in your own words. Add websites if you already know where to look." },
  { icon: FileSearch, title: "Ripple finds the sources", detail: "Discover relevant public sources and keep their origins visible." },
  { icon: Bell, title: "Get useful change reports", detail: "See what changed, when it changed, why it matters and the supporting evidence." },
];

export default function Home() {
  return (
    <main className="landing">
      <nav className="landing-nav">
        <Link href="/" className="brand"><span className="brand-mark">r</span> ripple</Link>
        <div style={{display:"flex",alignItems:"center",gap:18}}>
          <a href="#how-it-works" className="topbar-kicker">How it works</a>
          <Link href="/login" className="btn btn-primary">Get started <ArrowRight size={14}/></Link>
        </div>
      </nav>

      <section className="landing-hero">
        <div>
          <div className="eyebrow"><Sparkles size={13} style={{display:"inline",verticalAlign:"-2px",marginRight:6}}/> Personal web intelligence</div>
          <h1>Keep up with what matters. Without keeping tabs on everything.</h1>
          <p>Tell Ripple what you care about. It discovers relevant public sources, watches for meaningful changes and explains what those changes mean for you—with evidence you can check.</p>
          <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
            <Link href="/login" className="btn btn-primary">Create your first watch <ArrowRight size={14}/></Link>
            <a href="#how-it-works" className="btn btn-secondary">See how it works</a>
          </div>
          <p style={{marginTop:18,fontSize:10}}>You choose the interests. Websites are optional.</p>
        </div>
        <div className="hero-panel">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
            <div><h3>Your watchlist</h3><p style={{margin:"4px 0 0",fontSize:10,color:"#7b877f"}}>Illustrative examples · no demo data in your account</p></div>
            <span className="pill pill-green"><Radar size={11}/> Monitoring concept</span>
          </div>
          {examples.map((item) => (
            <div className="hero-watch" key={item.title}>
              <div className="watch-icon" style={{flex:"none"}}>{item.icon}</div>
              <div><strong>{item.title}</strong><small>{item.detail}</small></div>
            </div>
          ))}
          <div style={{display:"flex",alignItems:"center",gap:8,paddingTop:15,color:"#718078",fontSize:10}}>
            <ShieldCheck size={14} color="#286548"/> Sources and evidence stay attached to every report.
          </div>
        </div>
      </section>

      <section className="landing-band" id="how-it-works">
        <div className="landing-band-inner">
          {steps.map(({icon: Icon,title,detail}) => (
            <article className="landing-feature" key={title}>
              <div className="watch-icon"><Icon size={17}/></div>
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>
      <footer style={{width:"min(1160px,calc(100% - 48px))",margin:"auto",padding:"25px 0",display:"flex",justifyContent:"space-between",gap:12,color:"#87928b",fontSize:10}}>
        <span>Ripple · Personal web intelligence</span>
        <span>Public sources only. You stay in control.</span>
      </footer>
    </main>
  );
}
