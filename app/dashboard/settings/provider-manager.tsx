"use client";
import { useEffect,useState } from "react";
import { Check, ChevronDown, KeyRound, LoaderCircle, Plus, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import { PROVIDERS } from "@/lib/providers/catalog";
type Saved={id:string;provider:string;model_id:string|null;base_url:string|null;is_default:boolean;default_model:string};
type Model={id:string;name:string};
export default function ProviderManager(){
 const [saved,setSaved]=useState<Saved[]>([]),[provider,setProvider]=useState("openai"),[apiKey,setApiKey]=useState(""),[baseUrl,setBaseUrl]=useState(""),[models,setModels]=useState<Model[]>([]),[modelId,setModelId]=useState(""),[loading,setLoading]=useState(false),[fetching,setFetching]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
 const selected=PROVIDERS.find(p=>p.id===provider)!;
 async function load(){const r=await fetch("/api/providers");const d=await r.json();if(r.ok)setSaved(d.providers||[]);}
 useEffect(()=>{void load();},[]);
 async function fetchModels(){setFetching(true);setError("");setMessage("");try{const r=await fetch("/api/providers/models",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({provider,apiKey,baseUrl:baseUrl||undefined})});const d=await r.json();if(!r.ok)throw new Error(d.error);setModels(d.models);setModelId(d.models.some((m:Model)=>m.id===selected.defaultModel)?selected.defaultModel:(d.models[0]?.id||""));setMessage("Connected. Choose a model or keep the default.");}catch(e){setError(e instanceof Error?e.message:"Could not load models.");}finally{setFetching(false);}}
 async function save(){setLoading(true);setError("");setMessage("");try{const r=await fetch("/api/providers",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({provider,apiKey:apiKey||undefined,modelId:modelId||null,baseUrl:baseUrl||undefined,makeDefault:saved.length===0})});const d=await r.json();if(!r.ok)throw new Error(d.error);setApiKey("");setModels([]);setModelId("");setMessage("Provider saved. Your key is encrypted.");await load();}catch(e){setError(e instanceof Error?e.message:"Could not save provider.");}finally{setLoading(false);}}
 async function makeDefault(id:string){const r=await fetch("/api/providers",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({provider:id})});if(r.ok)await load();else setError("Could not change the default provider.");}
 async function remove(id:string){const r=await fetch("/api/providers?provider="+encodeURIComponent(id),{method:"DELETE"});if(r.ok){setMessage("Provider removed.");await load();}else setError("Could not remove provider.");}
 return <div className="provider-settings">
  <div className="card provider-form">
   <div className="provider-heading"><div className="empty-icon"><KeyRound size={20}/></div><div><h2>Connect a provider</h2><p>Add your own key. Ripple never supplies or shares API credits.</p></div></div>
   <label htmlFor="provider">Provider</label><select id="provider" className="input" value={provider} onChange={e=>{setProvider(e.target.value);setModels([]);setModelId("");setApiKey("");setBaseUrl("");setError("");setMessage("");}}>{PROVIDERS.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select>
   {provider==="custom"&&<><label htmlFor="base-url">OpenAI-compatible base URL</label><input id="base-url" className="input" type="url" placeholder="https://api.example.com/v1" value={baseUrl} onChange={e=>setBaseUrl(e.target.value)}/></>}
   {provider==="ollama"&&<><label htmlFor="base-url">Ollama endpoint</label><input id="base-url" className="input" type="url" placeholder="http://localhost:11434/v1" value={baseUrl} onChange={e=>setBaseUrl(e.target.value)}/><p className="form-hint">A cloud-hosted Ripple deployment cannot reach localhost on your computer. Use a reachable Ollama endpoint.</p></>}
   <label htmlFor="api-key">{selected.keyLabel}</label><input id="api-key" className="input" type="password" autoComplete="new-password" placeholder="Paste your API key" value={apiKey} onChange={e=>setApiKey(e.target.value)}/>
   <button type="button" className="btn btn-secondary" disabled={fetching||!apiKey.trim()} onClick={fetchModels}>{fetching?<LoaderCircle className="spin" size={14}/>:<RefreshCw size={14}/>} Test key & load models</button>
   <label htmlFor="model">Model <span className="muted">(optional)</span></label><select id="model" className="input" value={modelId} onChange={e=>setModelId(e.target.value)}><option value="">Use provider default · {selected.defaultModel||"set a model below"}</option>{models.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select>
   <p className="form-hint">If you don't choose a model, Ripple uses {selected.defaultModel||"the model configured by your endpoint"} for this provider. You can load the provider's current model list above.</p>
   {error&&<div className="alert" role="alert">{error}</div>}{message&&<div className="provider-success" role="status"><Check size={14}/>{message}</div>}
   <button className="btn btn-primary" type="button" disabled={loading||(!apiKey.trim()&&!saved.some(p=>p.provider===provider))} onClick={save}>{loading?<LoaderCircle className="spin" size={14}/>:<Plus size={14}/>} {saved.some(p=>p.provider===provider)?"Update provider":"Save provider"}</button>
  </div>
  <div className="section-title"><h2>Your connected providers</h2><span>{saved.length} connected</span></div>
  {saved.length===0?<div className="card empty-state"><div className="empty-icon"><ShieldCheck size={20}/></div><h3>No providers connected</h3><p>Add an API key above to start using Ripple's monitoring and analysis features.</p></div>:<div className="provider-list">{saved.map(p=><article className="card provider-saved" key={p.id}><div><strong>{PROVIDERS.find(x=>x.id===p.provider)?.name||p.provider}</strong><small>{p.model_id||"Default model: "+p.default_model}</small><small>API key saved · encrypted</small></div><div className="provider-actions">{p.is_default?<span className="pill pill-green">Default</span>:<button className="text-button" onClick={()=>makeDefault(p.provider)}>Make default</button>}<button className="text-button danger-text" onClick={()=>remove(p.provider)} aria-label={"Remove "+p.provider}><Trash2 size={14}/></button></div></article>)}</div>}
 </div>;
}
