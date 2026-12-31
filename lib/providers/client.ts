import { defaultModelFor, getProvider } from "@/lib/providers/catalog";
export type ProviderConfig = { provider:string; api_key_encrypted:string; model_id:string|null; base_url:string|null };
export async function listProviderModels(providerId:string, apiKey:string, customBaseUrl?:string|null) {
  const provider=getProvider(providerId);
  if (!provider) throw new Error("Unsupported provider.");
  const base=(customBaseUrl || provider.baseUrl).replace(/\/+$/,"");
  if (!base && (providerId==="custom" || providerId==="ollama")) throw new Error("Enter your provider's OpenAI-compatible base URL.");
  let response:Response;
  if (providerId==="gemini") {
    const url=new URL(base+"/models"); url.searchParams.set("key",apiKey);
    response=await fetch(url,{signal:AbortSignal.timeout(15000),cache:"no-store"});
  } else if (providerId==="anthropic") {
    response=await fetch(base+"/models",{headers:{"x-api-key":apiKey,"anthropic-version":"2023-06-01"},signal:AbortSignal.timeout(15000),cache:"no-store"});
  } else {
    response=await fetch(base+"/models",{headers:{Authorization:"Bearer "+apiKey},signal:AbortSignal.timeout(15000),cache:"no-store"});
  }
  const payload=await response.json().catch(()=>({}));
  if (!response.ok) throw new Error(payload?.error?.message || payload?.message || "Provider rejected the key or model-list request ("+response.status+").");
  const raw=payload.data || payload.models || [];
  const models=raw.map((item:{id?:string,name?:string,displayName?:string,supportedGenerationMethods?:string[]})=>({
    id:String(item.id || item.name || "").replace(/^models\//,""),
    name:String(item.displayName || item.id || item.name || ""),
  })).filter((item:{id:string})=>item.id && (providerId!=="gemini" || !raw.length || true));
  if (!models.length) throw new Error("The provider returned no models. Check the API key and endpoint.");
  return models.sort((a:{id:string},b:{id:string})=>a.id.localeCompare(b.id)).slice(0,300);
}
export async function generateWithProvider(config:ProviderConfig, prompt:string) {
  const provider=getProvider(config.provider);
  if (!provider) throw new Error("Unsupported provider.");
  const apiKey=(await import("@/lib/providers/crypto")).decryptProviderKey(config.api_key_encrypted);
  const model=config.model_id || defaultModelFor(config.provider);
  if (!model) throw new Error("Select a model for this provider.");
  const base=(config.base_url || provider.baseUrl).replace(/\/+$/,"");
  let response:Response, text="";
  if (config.provider==="gemini") {
    response=await fetch(base+"/models/"+encodeURIComponent(model)+":generateContent?key="+encodeURIComponent(apiKey),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.2}}),signal:AbortSignal.timeout(45000)});
    const data=await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(data?.error?.message || "Gemini request failed.");
    text=data.candidates?.[0]?.content?.parts?.map((p:{text?:string})=>p.text||"").join("") || "";
  } else if (config.provider==="anthropic") {
    response=await fetch(base+"/messages",{method:"POST",headers:{"content-type":"application/json","x-api-key":apiKey,"anthropic-version":"2023-06-01"},body:JSON.stringify({model,max_tokens:1200,messages:[{role:"user",content:prompt}]}),signal:AbortSignal.timeout(45000)});
    const data=await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(data?.error?.message || "Anthropic request failed.");
    text=data.content?.map((p:{text?:string})=>p.text||"").join("") || "";
  } else {
    response=await fetch(base+"/chat/completions",{method:"POST",headers:{"content-type":"application/json",Authorization:"Bearer "+apiKey},body:JSON.stringify({model,messages:[{role:"user",content:prompt}],temperature:0.2}),signal:AbortSignal.timeout(45000)});
    const data=await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(data?.error?.message || data?.message || "Provider request failed.");
    text=data.choices?.[0]?.message?.content || "";
  }
  if (!text) throw new Error("The provider returned an empty response.");
  return text;
}
