import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { scanWatch } from "@/lib/ripple/scan";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;
  const { data: watch } = await supabase.from("watches").select("id").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!watch) return NextResponse.json({ error: "Watch not found." }, { status: 404 });
  try {
    const result = await scanWatch(id);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Scan failed." }, { status: 400 });
  }
}
