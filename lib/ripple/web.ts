import { lookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";
import { load } from "cheerio";
import { createHash } from "node:crypto";

function isPublicIp(address: string): boolean {
  try { return ipaddr.parse(address).range() === "unicast"; } catch { return false; }
}

export async function assertPublicUrl(raw: string): Promise<URL> {
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error("Enter a valid website URL."); }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error("Only public HTTP or HTTPS URLs are supported.");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) throw new Error("Private network addresses cannot be monitored.");
  if (ipaddr.isValid(host)) {
    if (!isPublicIp(host)) throw new Error("Private network addresses cannot be monitored.");
  } else {
    const records = await lookup(host, { all: true, verbatim: true });
    if (!records.length || records.some((record) => !isPublicIp(record.address))) throw new Error("This website does not resolve to a public IP address.");
  }
  url.hash = "";
  return url;
}

export async function fetchPublicPage(rawUrl: string): Promise<{ url: string; title: string; content: string; status: number }> {
  let current = rawUrl;
  for (let redirect = 0; redirect <= 4; redirect++) {
    const safe = await assertPublicUrl(current);
    const response = await fetch(safe, {
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
      headers: { "user-agent": "RippleMonitor/1.0 (+https://github.com/faatimamir/ripple)", accept: "text/html,application/xhtml+xml,application/rss+xml,application/atom+xml,text/xml;q=0.9" },
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location) throw new Error("The source returned an invalid redirect.");
      current = new URL(location, safe).toString();
      continue;
    }
    if (!response.ok) throw new Error(`Source returned HTTP ${response.status}.`);
    const type = response.headers.get("content-type") || "";
    if (!/(text\/html|application\/xhtml\+xml|application\/(rss|atom)\+xml|text\/xml|application\/xml)/i.test(type)) throw new Error("This source is not an HTML or RSS/Atom page.");
    const raw = await response.text();
    if (raw.length > 2_000_000) throw new Error("The source is larger than Ripple's 2 MB scan limit.");
    const $ = load(raw, { xmlMode: /xml|rss|atom/i.test(type) });
    $("script, style, noscript, nav, footer, header, aside, form, svg, iframe").remove();
    const title = $("title").first().text().trim() || $("h1").first().text().trim() || safe.hostname;
    let content = "";
    if ($("item, entry").length) {
      $("item, entry").each((_, item) => {
        const node = $(item);
        content += [node.find("title").first().text(), node.find("description, summary, content").first().text(), node.find("link").first().text()].filter(Boolean).join("\n") + "\n";
      });
    } else {
      content = $("main").text() || $("article").text() || $("body").text() || $.root().text();
    }
    content = content.replace(/\s+/g, " ").trim().slice(0, 30_000);
    if (content.length < 80) throw new Error("Not enough readable page content was found.");
    return { url: safe.toString(), title, content, status: response.status };
  }
  throw new Error("The source redirected too many times.");
}

export function contentHash(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

export function canonicalizeUrl(raw: string): string {
  const url = new URL(raw);
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(key)) url.searchParams.delete(key);
  url.hostname = url.hostname.toLowerCase();
  if (url.pathname !== "/") url.pathname = url.pathname.replace(/\/+$/, "");
  return url.toString();
}
