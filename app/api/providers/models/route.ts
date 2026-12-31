import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { listProviderModels } from "@/lib/providers/client";\nimport { assertPublicUrl } from "@/lib/ripple/web";
const schema=z.object({provider:z.string(),apiKey:z.string().min(1).max(500),baseUrl:z.string().url().optional().nullable()});
export async function POST(request:Request) {
  const supabase=await createClient(); const {data:{user}}=await supabase.auth.getUser();
  if(!user) return NextResponse.json({error:"Sign in first."},{status:401});
  const parsed=schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success) return NextResponse.json({error:parsed.error.issues[0]?.message||"Invalid provider details."},{status:400});
  try { if(parsed.data.baseUrl){const endpoint=await assertPublicUrl(parsed.data.baseUrl);if(endpoint.protocol!=="https:")throw new Error("Provider endpoints must use HTTPS.");} if((parsed.data.provider==="custom"||parsed.data.provider==="ollama")&&!parsed.data.baseUrl)throw new Error("Enter a public HTTPS provider endpoint."); const models=await listProviderModels(parsed.data.provider,parsed.data.apiKey,parsed.data.baseUrl); return NextResponse.json({models}); }
  catch(error) { return NextResponse.json({error:error instanceof Error?error.message:"Could not connect to provider."},{status:400}); }
}
