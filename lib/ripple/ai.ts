import { GoogleGenAI } from "@google/genai";

const apiKey = () => process.env.GEMINI_API_KEY;
const model = () => process.env.GEMINI_MODEL || "gemini-3.8-flash";

export type DiscoveredSource = { url: string; title: string; trust_level: "official" | "reputable" | "unverified" };

export async function discoverSources(title: string, description: string, category?: string | null): Promise<DiscoveredSource[]> {
  if (!apiKey()) throw new Error("GEMINI_API_KEY is not configured.");
  const ai = new GoogleGenAI({ apiKey: apiKey()! });
  const response = await ai.models.generateContent({
    model: model(),
    contents: `Find authoritative public web sources to monitor for this user's interest.
Interest: ${title}
Details: ${description}
Category: ${category || "general"}
Use Google Search. Prioritize official government, university, regulator, company, standards-body and primary-source pages. Return a concise explanation and cite the best pages. Do not invent URLs.`,
    config: { tools: [{ googleSearch: {} }] },
  });
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const results: DiscoveredSource[] = [];
  for (const chunk of chunks) {
    const web = chunk.web;
    if (!web?.uri || !/^https?:\/\//i.test(web.uri)) continue;
    const url = new URL(web.uri);
    url.hash = "";
    const normalized = url.toString();
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    const host = url.hostname.toLowerCase();
    const official = /(^|\.)(gov|gov\.uk|gov\.pk|edu|edu\.pk|ac\.uk)$/.test(host) || /(^|\.)((who|un|europa|fda|sec| nasa|ec|eu)\.[a-z.]+)$/i.test(host);
    results.push({
      url: normalized,
      title: web.title || host,
      trust_level: official ? "official" : "unverified",
    });
  }
  return results.slice(0, 8);
}

export type ChangeAnalysis = { summary: string; importance: "low" | "medium" | "high"; relevance_score: number; change_type: string; evidence: string[] };

export async function analyzeChange(input: {
  watchTitle: string; watchDescription: string; sourceTitle: string; sourceUrl: string; previous: string; current: string;
}): Promise<ChangeAnalysis> {
  if (!apiKey()) return fallbackAnalysis(input);
  const ai = new GoogleGenAI({ apiKey: apiKey()! });
  const response = await ai.models.generateContent({
    model: model(),
    contents: `Compare two captures of a public source and decide whether the change matters to the user's watch.
Watch: ${input.watchTitle}
Watch details: ${input.watchDescription}
Source: ${input.sourceTitle} (${input.sourceUrl})
Previous capture:
${input.previous.slice(0, 7000)}
Current capture:
${input.current.slice(0, 7000)}

Return ONLY valid JSON with keys summary (plain language, 1-3 sentences), importance (low|medium|high), relevance_score (0..1), change_type (short snake_case), evidence (array of up to 3 short exact phrases from the current capture). Ignore navigation, ads, timestamps and formatting noise. Do not claim facts absent from the captures. If the change is minor, set low importance.`,
    config: { responseMimeType: "application/json" },
  });
  try {
    const parsed = JSON.parse(response.text || "{}");
    return {
      summary: String(parsed.summary || "The monitored page changed."),
      importance: ["low", "medium", "high"].includes(parsed.importance) ? parsed.importance : "medium",
      relevance_score: Math.max(0, Math.min(1, Number(parsed.relevance_score) || 0.5)),
      change_type: String(parsed.change_type || "content_change").slice(0, 60),
      evidence: Array.isArray(parsed.evidence) ? parsed.evidence.map(String).slice(0, 3) : [],
    };
  } catch {
    return fallbackAnalysis(input);
  }
}

function fallbackAnalysis(input: { watchTitle: string; current: string }): ChangeAnalysis {
  return {
    summary: `The monitored source changed. Review the latest page to see whether it affects “${input.watchTitle}”.`,
    importance: "medium",
    relevance_score: 0.5,
    change_type: "content_change",
    evidence: input.current.split(/[.!?]\s+/).filter(Boolean).slice(0, 2),
  };
}
