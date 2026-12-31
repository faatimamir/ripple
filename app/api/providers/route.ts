import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptProviderKey } from "@/lib/providers/crypto";
import { defaultModelFor, getProvider } from "@/lib/providers/catalog";
import { assertPublicUrl } from "@/lib/ripple/web";
const schema=z.object({provider:z.string(),apiKey:z.string().min(1).max(500).optional(),modelId:z.string().max(200).optional().nullable(),baseUrl:z.string().url().optional().nullable(),makeDefault:z.boolean().optional()});
async function userContext(){const auth=await createClient();const {data:{user}}=await auth.auth.getUser();return user;}
export async function GET(){
  const user=await userContext(); if(!user)return NextResponse.json({error:"Sign in first."},{status:401});
  const db=createAdminClient();const {data,error}=await db.from("user_ai_providers").select("id,provider,model_id,base_url,is_default,created_at").eq("user_id",user.id).order("created_at");
  if(error)return NextResponse.json({error:"Could not load provider settings."},{status:500});
  return NextResponse.json({providers:(data||[]).map(row=>({...row,has_api_key:true,default_model:defaultModelFor(row.provider)}))});
}
export async function POST(request:Request){
  const user=await userContext();if(!user)return NextResponse.json({error:"Sign in first."},{status:401});
  const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:parsed.error.issues[0]?.message||"Invalid provider details."},{status:400});
  const input=parsed.data;const provider=getProvider(input.provider);if(!provider)return NextResponse.json({error:"Unsupported provider."},{status:400});
  const db=createAdminClient();
  const {data:existing}=await db.from("user_ai_providers").select("id,api_key_encrypted,is_default,model_id").eq("user_id",user.id).eq("provider",input.provider).maybeSingle();
  if(!input.apiKey && !existing)return NextResponse.json({error:"Enter an API key."},{status:400});
  if(input.baseUrl){try{const endpoint=await assertPublicUrl(input.baseUrl);if(endpoint.protocol!=="https:")throw new Error("Provider endpoints must use HTTPS.");}catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Invalid provider endpoint."},{status:400});}}
  if((input.provider==="custom"||input.provider==="ollama")&&!input.baseUrl)return NextResponse.json({error:"Enter a public HTTPS provider endpoint."},{status:400});
  if(!input.modelId&&!provider.defaultModel&&!existing?.model_id)return NextResponse.json({error:"Test the connection to load the provider model list first. Ripple will select the first available model as the default."},{status:400});
  const makeDefault=input.makeDefault ?? (existing?.is_default ?? !existing);
  const row={user_id:user.id,provider:input.provider,api_key_encrypted:input.apiKey?encryptProviderKey(input.apiKey):existing!.api_key_encrypted,model_id:input.modelId||null,base_url:input.baseUrl||provider.baseUrl||null,is_default:makeDefault};
  if(makeDefault) await db.from("user_ai_providers").update({is_default:false}).eq("user_id",user.id);
  const {data,error}=await db.from("user_ai_providers").upsert(row,{onConflict:"user_id,provider"}).select("id,provider,model_id,base_url,is_default,created_at").single();
  if(error||!data)return NextResponse.json({error:"Could not save provider. "+(error?.message||"")},{status:500});
  return NextResponse.json({provider:{...data,has_api_key:true,default_model:defaultModelFor(data.provider)}},{status:201});
}
export async function PATCH(request:Request){
  const user=await userContext();if(!user)return NextResponse.json({error:"Sign in first."},{status:401});
  const body=await request.json().catch(()=>null);if(typeof body?.provider!=="string")return NextResponse.json({error:"Provider is required."},{status:400});
  const db=createAdminClient();const {data:found}=await db.from("user_ai_providers").select("id").eq("user_id",user.id).eq("provider",body.provider).maybeSingle();
  if(!found)return NextResponse.json({error:"Provider not found."},{status:404});
  await db.from("user_ai_providers").update({is_default:false}).eq("user_id",user.id);
  const {error}=await db.from("user_ai_providers").update({is_default:true}).eq("id",found.id).eq("user_id",user.id);
  if(error)return NextResponse.json({error:"Could not set default provider."},{status:500});
  return NextResponse.json({ok:true});
}
export async function DELETE(request:Request){
  const user=await userContext();if(!user)return NextResponse.json({error:"Sign in first."},{status:401});
  const provider=new URL(request.url).searchParams.get("provider");if(!provider)return NextResponse.json({error:"Provider is required."},{status:400});
  const db=createAdminClient();const {error}=await db.from("user_ai_providers").delete().eq("user_id",user.id).eq("provider",provider);
  if(error)return NextResponse.json({error:"Could not remove provider."},{status:500});
  const {data:remaining}=await db.from("user_ai_providers").select("id").eq("user_id",user.id).order("created_at").limit(1).maybeSingle();
  if(remaining)await db.from("user_ai_providers").update({is_default:true}).eq("id",remaining.id);
  return NextResponse.json({ok:true});
}
