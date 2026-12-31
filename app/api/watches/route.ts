import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { discoverSources } from "@/lib/ripple/ai";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertPublicUrl, canonicalizeUrl, fetchPublicPage } from "@/lib/ripple/web";

const schema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(3000),
  category: z.string().trim().max(80).optional().nullable(),
  urls: z.array(z.string().trim().url()).max(10).optional().default([]),
  discover: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to create a watch." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid watch details." }, { status: 400 });
  const input = parsed.data;
  const { data: watch, error } = await supabase.from("watches").insert({
    user_id: user.id, title: input.title, description: input.description, category: input.category || null,
  }).select("id,title,description,category,status").single();
  if (error || !watch) return NextResponse.json({ error: error?.message || "Could not create watch." }, { status: 400 });

  const candidates: { url: string; title: string; trust_level: "official" | "reputable" | "unverified"; discovery_method: "manual" | "ai_discovery" }[] = [];
  for (const raw of input.urls) {
    try {
      const safe = await assertPublicUrl(raw);
      candidates.push({ url: safe.toString(), title: safe.hostname, trust_level: "unverified", discovery_method: "manual" });
    } catch { /* Invalid or private URLs are rejected without blocking valid sources. */ }
  }
  let discoveryError: string | null = null;
  if (input.discover) {
    try {
      const admin = createAdminClient();
      const { data: provider } = await admin.from("user_ai_providers").select("provider,api_key_encrypted,model_id,base_url").eq("user_id", user.id).eq("is_default", true).maybeSingle();
      if (!provider) throw new Error("Connect an AI provider in Settings before automatic source discovery.");
      const found = await discoverSources(input.title, input.description, input.category, provider);
      for (const source of found) {
        try {
          const safe = await assertPublicUrl(source.url);
          const verified = await fetchPublicPage(safe.toString());
          candidates.push({ url: verified.url, title: verified.title || source.title, trust_level: source.trust_level, discovery_method: "ai_discovery" });
        } catch { /* Search results can contain redirects or private hosts; skip them. */ }
      }
    } catch (err) {
      discoveryError = err instanceof Error ? err.message : "Source discovery failed.";
    }
  }
  const unique = new Map(candidates.map((source) => [canonicalizeUrl(source.url), source]));
  const rows = [...unique.values()].slice(0, 12).map((source) => ({ ...source, canonical_url: canonicalizeUrl(source.url), watch_id: watch.id }));
  let sourceError: string | null = null;
  if (rows.length) {
    const result = await supabase.from("sources").upsert(rows, { onConflict: "watch_id,url", ignoreDuplicates: true });
    sourceError = result.error?.message || null;
  }
  return NextResponse.json({ watch, sources_added: rows.length, discovery_error: discoveryError, source_error: sourceError }, { status: 201 });
}
