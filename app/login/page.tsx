"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: redirectTo },
      });
      if (authError) throw authError;
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the sign-in link. Check your Supabase configuration.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-wrap">
      <section className="auth-story">
        <Link href="/" className="brand" style={{padding:0,color:"white"}}><span className="brand-mark" style={{background:"#c9e7a5",color:"#1c4e3d"}}>r</span> ripple</Link>
        <div>
          <div className="eyebrow" style={{color:"#c9e7a5"}}>Personal web intelligence</div>
          <h1>Pay attention to the changes that matter.</h1>
          <p>One place to follow your interests, discover reliable sources and understand what has changed.</p>
        </div>
        <div className="auth-story-foot" style={{fontSize:10,color:"#b6cfc0"}}>Your watches. Your sources. Your call.</div>
      </section>
      <section className="auth-panel">
        <form className="auth-form" onSubmit={submit}>
          <Link href="/" className="topbar-kicker" style={{display:"inline-flex",alignItems:"center",gap:6,marginBottom:28}}><ArrowLeft size={13}/> Back to Ripple</Link>
          {sent ? (
            <>
              <div className="empty-icon"><CheckCircle2 size={22}/></div>
              <h2>Check your inbox</h2>
              <p>We sent a sign-in link to <strong>{email}</strong>. Open it to continue to Ripple.</p>
              <button type="button" className="btn btn-secondary" onClick={() => setSent(false)}>Use a different email</button>
            </>
          ) : (
            <>
              <h2>Sign in to Ripple</h2>
              <p>Enter your email and we’ll send you a secure, password-free sign-in link.</p>
              <div className="form-section">
                <label htmlFor="email">Email address</label>
                <input id="email" className="input" type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)}/>
              </div>
              {error && <div className="alert" role="alert">{error}</div>}
              <button className="btn btn-primary" type="submit" disabled={loading} style={{width:"100%",marginTop:8}}>
                <Mail size={14}/> {loading ? "Sending link…" : "Email me a sign-in link"}
              </button>
              <p style={{marginTop:18,fontSize:10}}>By continuing, you agree to use Ripple responsibly. Only public websites can be monitored.</p>
            </>
          )}
        </form>
      </section>
    </main>
  );
}
