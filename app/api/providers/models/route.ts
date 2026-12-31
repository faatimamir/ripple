import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { listProviderModels } from "@/lib/providers/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptProviderKey } from "@/lib/providers/crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptProviderKey } from "@/lib/providers/crypto";
import { assertPublicUrl } from "@/lib/ripple/web";
const schema=z.object({provider:z.string(),apiKey:z.string().min(1).max(500),baseUrl:z.string().url().optional().nullable()});
export async function GET(request:Request){
 const auth=await createClient();const {data:{user}}=await auth.auth.getUser();if(!user)return NextResponse.json({error:"Sign in first."},{status:401});
 const provider=new URL(request.url).searchParams.get("provider");if(!provider)return NextResponse.json({error:"Provider is required."},{status:400});
 const db=createAdminClient();const {data:row}=await db.from("user_ai_providers").select("provider,api_key_encrypted,base_url").eq("user_id",user.id).eq("provider",provider).maybeSingle();
 if(!row)return NextResponse.json({error:"Connect this provider first."},{status:404});
 try{const models=await listProviderModels(row.provider,decryptProviderKey(row.api_key_encrypted),row.base_url);return NextResponse.json({models});}
 catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Could not load models."},{status:400});}
}
export async function GET(request:Request){
 const auth=await createClient();const {data:{user}}=await auth.auth.getUser();if(!user)return NextResponse.json({error:"Sign in first."},{status:401});
 const provider=new URL(request.url).searchParams.get("provider");if(!provider)return NextResponse.json({error:"Provider is required."},{status:400});
 const db=createAdminClient();const {data:row}=await db.from("user_ai_providers").select("provider,api_key_encrypted,base_url").eq("user_id",user.id).eq("provider",provider).maybeSingle();
 if(!row)return NextResponse.json({error:"Connect this provider first."},{status:404});
 try{const models=await listProviderModels(row.provider,decryptProviderKey(row.api_key_encrypted),row.base_url);return NextResponse.json({models});}
 catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Could not load models."},{status:400});}
}
export async function POST(request:Request) {
  const supabase=await createClient(); const {data:{user}}=await supabase.auth.getUser();
  if(!user) return NextResponse.json({error:"Sign in first."},{status:401});
  const parsed=schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success) return NextResponse.json({error:parsed.error.issues[0]?.message||"Invalid provider details."},{status:400});
  try { if(parsed.data.baseUrl){const endpoint=await assertPublicUrl(parsed.data.baseUrl);if(endpoint.protocol!=="https:")throw new Error("Provider endpoints must use HTTPS.");} if((parsed.data.provider==="custom"||parsed.data.provider==="ollama")&&!parsed.data.baseUrl)throw new Error("Enter a public HTTPS provider endpoint."); const models=await listProviderModels(parsed.data.provider,parsed.data.apiKey,parsed.data.baseUrl); return NextResponse.json({models}); }
  catch(error) { return NextResponse.json({error:error instanceof Error?error.message:"Could not connect to provider."},{status:400}); }
}
