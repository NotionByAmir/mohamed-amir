import {
  estimateMarkdownTokens,
  normalizeMarkdownRoute,
  renderPortfolioMarkdown,
  shouldServeMarkdown,
} from "../src/lib/markdownMirrors";
import { CONTENT_SIGNAL_HEADER, SITE_URL } from "../src/lib/siteConfig";
import { HTML_SECURITY_HEADERS } from "./_security-headers";

export interface MiddlewareContext {
  request: Request;
  env?: Record<string, string | undefined>;
  next: () => Promise<Response>;
}

function appendVaryAccept(headers: Headers): void {
  const existing = headers.get("Vary");
  if (!existing) {
    headers.set("Vary", "Accept");
    return;
  }
  const tokens = existing
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
  if (!tokens.includes("accept")) {
    headers.set("Vary", `${existing}, Accept`);
  }
}

function applySecurityHeaders(headers: Headers): void {
  for (const [key, value] of Object.entries(HTML_SECURITY_HEADERS)) {
    if (!headers.has(key)) {
      headers.set(key, value);
    }
  }
}

export async function onRequest(context: MiddlewareContext): Promise<Response> {
  const method = context.request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    const upstream = await context.next();
    const headers = new Headers(upstream.headers);
    applySecurityHeaders(headers);
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers,
    });
  }

  let url: URL;
  try {
    url = new URL(context.request.url);
  } catch {
    return context.next();
  }

  const route = normalizeMarkdownRoute(url.pathname);
  if (!route) {
    return context.next();
  }

  if (shouldServeMarkdown(context.request)) {
    const configuredSiteUrl = context.env?.["VITE_SITE_URL"] || SITE_URL;
    const markdown = renderPortfolioMarkdown(configuredSiteUrl);
    const tokens = estimateMarkdownTokens(markdown);
    return new Response(method === "HEAD" ? null : markdown, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        Vary: "Accept",
        "x-markdown-tokens": String(tokens),
        "Content-Signal": CONTENT_SIGNAL_HEADER,
        "Cache-Control": "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
        "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
      },
    });
  }

  const upstream = await context.next();
  const headers = new Headers(upstream.headers);
  headers.delete("link");
  appendVaryAccept(headers);
  if (upstream.ok && !headers.has("Cache-Control")) {
    headers.set("Cache-Control", "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400");
  }
  if (!headers.has("Content-Signal")) {
    headers.set("Content-Signal", CONTENT_SIGNAL_HEADER);
  }
  applySecurityHeaders(headers);

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers,
  });
}
