"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent,useState } from "react";
import { ArrowLeft,CheckCircle2,LockKeyhole } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
export default function LoginPage(){
 const router=useRouter();
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[mode,setMode]=useState<"login"|"signup">("login"),[loading,setLoading]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setLoading(true);setError("");setMessage("");
  try{
   const supabase=createClient();let result;
   if(mode==="signup")result=await supabase.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:window.location.origin+"/auth/callback"}});
   else result=await supabase.auth.signInWithPassword({email:email.trim(),password});
   if(result.error)throw result.error;
   if(mode==="signup"&&!result.data.session){setMessage("Account created. Check your email to confirm your address, then sign in with your password.");return;}
   router.push("/dashboard");
  }catch(err){setError(err instanceof Error?err.message:"Authentication failed. Check your details and try again.");}
  finally{setLoading(false);}
 }
 return <main className="auth-wrap"><section className="auth-story"><Link href="/" className="brand" style={{padding:0,color:"white"}}><span className="brand-mark" style={{background:"#c9e7a5",color:"#1c4e3d"}}>r</span> ripple</Link><div><div className="eyebrow" style={{color:"#c9e7a5"}}>Personal web intelligence</div><h1>Pay attention to the changes that matter.</h1><p>One place to follow your interests, discover reliable sources and understand what has changed.</p></div><div className="auth-story-foot" style={{fontSize:10,color:"#b6cfc0"}}>Your watches. Your sources. Your call.</div></section><section className="auth-panel"><form className="auth-form" onSubmit={submit}><Link href="/" className="topbar-kicker" style={{display:"inline-flex",alignItems:"center",gap:6,marginBottom:28}}><ArrowLeft size={13}/> Back to Ripple</Link><div className="eyebrow">{mode==="login"?"Welcome back":"Create an account"}</div><h2>{mode==="login"?"Sign in to Ripple":"Join Ripple"}</h2><p>Use your email address and password. No magic links required.</p><div className="form-section"><label htmlFor="email">Email address</label><input id="email" className="input" type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></div><div className="form-section"><label htmlFor="password">Password</label><input id="password" className="input" type="password" autoComplete={mode==="login"?"current-password":"new-password"} minLength={8} required placeholder="At least 8 characters" value={password} onChange={e=>setPassword(e.target.value)}/></div>{error&&<div className="alert" role="alert">{error}</div>}{message&&<div className="provider-success" role="status"><CheckCircle2 size={15}/>{message}</div>}<button className="btn btn-primary" type="submit" disabled={loading} style={{width:"100%",marginTop:8}}><LockKeyhole size={14}/>{loading?"Please wait…":mode==="login"?"Sign in":"Create account"}</button><p style={{marginTop:18,fontSize:11}}>{mode==="login"?"New to Ripple?":"Already have an account?"} <button type="button" className="text-button" onClick={()=>{setMode(mode==="login"?"signup":"login");setError("");setMessage("");}}>{mode==="login"?"Create an account":"Sign in"}</button></p></form></section></main>;
}
