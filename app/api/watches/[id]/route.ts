import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ status: z.enum(["active", "paused", "archived"]) });

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid watch status." }, { status: 400 });
  const { data, error } = await supabase.from("watches").update({ status: parsed.data.status, updated_at: new Date().toISOString() }).eq("id", id).eq("user_id", user.id).select("id,status").single();
  if (error || !data) return NextResponse.json({ error: error?.message || "Watch not found." }, { status: 404 });
  return NextResponse.json(data);
}
