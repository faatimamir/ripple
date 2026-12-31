import { generateWithProvider,type ProviderConfig } from "@/lib/providers/client";
export type DiscoveredSource={url:string;title:string;trust_level:"official"|"reputable"|"unverified"};
export async function discoverSources(title:string,description:string,category?:string|null,provider?:ProviderConfig|null):Promise<DiscoveredSource[]>{
 if(!provider)throw new Error("Connect an AI provider in Settings to discover sources.");
 const response=await generateWithProvider(provider,`Find up to 8 authoritative public web sources to monitor for this interest. Prioritize official government, university, regulator, company, standards-body and primary-source pages. Do not invent URLs; if uncertain, omit the source.
Interest: ${title}
Details: ${description}
Category: ${category||"general"}
Return ONLY JSON: {"sources":[{"url":"https://...","title":"...","trust_level":"official|reputable|unverified"}]}`);
 const parsed=JSON.parse(response.match(/\{[\s\S]*\}/)?.[0]||"{}");
 return (Array.isArray(parsed.sources)?parsed.sources:[]).filter((s:{url?:string})=>typeof s.url==="string"&&/^https?:\/\//i.test(s.url)).slice(0,8).map((s:{url:string;title?:string;trust_level?:string})=>({url:s.url,title:String(s.title||new URL(s.url).hostname),trust_level:["official","reputable","unverified"].includes(s.trust_level||"")?s.trust_level as DiscoveredSource["trust_level"]:"unverified"}));
}
export type ChangeAnalysis={summary:string;importance:"low"|"medium"|"high";relevance_score:number;change_type:string;evidence:string[]};
export async function analyzeChange(input:{watchTitle:string;watchDescription:string;sourceTitle:string;sourceUrl:string;previous:string;current:string},provider?:ProviderConfig|null):Promise<ChangeAnalysis>{
 if(!provider)return fallbackAnalysis(input);
 try{
  const response=await generateWithProvider(provider,`Compare two captures of a public source and decide whether the change matters to the user's watch.
Watch: ${input.watchTitle}
Watch details: ${input.watchDescription}
Source: ${input.sourceTitle} (${input.sourceUrl})
Previous capture:
${input.previous.slice(0,7000)}
Current capture:
${input.current.slice(0,7000)}
Return ONLY valid JSON with keys summary (1-3 plain-language sentences), importance (low|medium|high), relevance_score (0..1), change_type (short snake_case), evidence (up to 3 short exact phrases from current capture). Ignore navigation, ads, timestamps and formatting noise. Do not claim facts absent from captures.`);
  const parsed=JSON.parse(response.match(/\{[\s\S]*\}/)?.[0]||"{}");
  return {summary:String(parsed.summary||"The monitored page changed."),importance:["low","medium","high"].includes(parsed.importance)?parsed.importance:"medium",relevance_score:Math.max(0,Math.min(1,Number(parsed.relevance_score)||0.5)),change_type:String(parsed.change_type||"content_change").slice(0,60),evidence:Array.isArray(parsed.evidence)?parsed.evidence.map(String).slice(0,3):[]};
 }catch{return fallbackAnalysis(input);}
}
function fallbackAnalysis(input:{watchTitle:string;current:string}):ChangeAnalysis{return{summary:`The monitored source changed. Review the latest page to see whether it affects “${input.watchTitle}”.`,importance:"medium",relevance_score:0.5,change_type:"content_change",evidence:input.current.split(/[.!?]\s+/).filter(Boolean).slice(0,2)};}
