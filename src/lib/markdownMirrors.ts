import {
  CONDUCTOR_PIPELINE,
  PRINCIPAL_PROFILE,
  SITE_URL,
} from "./siteConfig";
import { SYSTEMS_REGISTRY } from "./systemsRegistry";

export function normalizeMarkdownRoute(pathname: string): "/" | null {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (clean === "/" || clean === "/index.html" || clean === "/index") {
    return "/";
  }
  return null;
}

type MediaRange = { type: string; q: number };

function parseAcceptRanges(acceptHeader: string): MediaRange[] {
  return acceptHeader
    .split(",")
    .map((part) => {
      const [rawType, ...params] = part.trim().split(";");
      const type = (rawType ?? "").trim().toLowerCase();
      let q = 1.0;
      for (const param of params) {
        const [k, v] = param.trim().split("=");
        if (k?.trim().toLowerCase() === "q" && v !== undefined) {
          const parsed = Number.parseFloat(v);
          if (Number.isFinite(parsed)) {
            q = Math.max(0, Math.min(1, parsed));
          }
        }
      }
      return { type, q };
    })
    .filter((entry) => entry.type.length > 0);
}

export function shouldServeMarkdown(request: Request): boolean {
  try {
    const url = new URL(request.url);
    const format = url.searchParams.get("format")?.trim().toLowerCase();
    if (format === "md" || format === "markdown") {
      return true;
    }
  } catch {
    // Ignore malformed URLs cleanly.
  }

  const accept = request.headers.get("Accept") ?? "";
  if (!accept) return false;
  const ranges = parseAcceptRanges(accept);

  let exactMdQ: number | null = null;
  let exactHtmlQ: number | null = null;
  let textWildQ: number | null = null;
  let anyWildQ: number | null = null;

  for (const r of ranges) {
    if (r.type === "text/markdown") {
      exactMdQ = exactMdQ === null ? r.q : Math.max(exactMdQ, r.q);
    } else if (r.type === "text/html") {
      exactHtmlQ = exactHtmlQ === null ? r.q : Math.max(exactHtmlQ, r.q);
    } else if (r.type === "text/*") {
      textWildQ = textWildQ === null ? r.q : Math.max(textWildQ, r.q);
    } else if (r.type === "*/*") {
      anyWildQ = anyWildQ === null ? r.q : Math.max(anyWildQ, r.q);
    }
  }

  const mdQ = exactMdQ ?? textWildQ ?? anyWildQ ?? 0;
  const htmlQ = exactHtmlQ ?? textWildQ ?? anyWildQ ?? 0;
  return mdQ > 0 && mdQ > htmlQ;
}

export function estimateMarkdownTokens(markdown: string): number {
  return Math.ceil(markdown.length / 4);
}

export function renderPortfolioMarkdown(siteUrl: string = SITE_URL): string {
  const base = siteUrl.replace(/\/+$/, "");
  const pipelineLines = CONDUCTOR_PIPELINE.map(
    (s) => `- ${s.step} ${s.label}: ${s.detail}`,
  ).join("\n");

  const systemSections = SYSTEMS_REGISTRY.map((sys) => {
    const linkPart = sys.externalUrl ? `\n- Link: ${sys.externalUrl}` : "";
    return `## ${sys.num} / ${sys.title}

- Scope: ${sys.markdownLine}
- ${sys.schematic.boundary}${linkPart}`;
  }).join("\n\n");

  return `# ${PRINCIPAL_PROFILE.name}

> ${PRINCIPAL_PROFILE.role} | ${PRINCIPAL_PROFILE.location}
> Canonical URL: ${base}
> Direct Contact: ${PRINCIPAL_PROFILE.email} | LinkedIn: ${PRINCIPAL_PROFILE.linkedin} | GitHub: ${PRINCIPAL_PROFILE.github}

## Engineering Premise

Pairing language and vision models with deterministic solvers, cryptographic verifiers, and native desktop engines.

## Verification Pipeline

${pipelineLines}

${systemSections}

## Discovery Endpoints

- Endpoints: ${base}/llms.txt | ${base}/llms-full.txt | ${base}/agents.json | ${base}/index.md
- WebMCP Tools (document.modelContext): get_principal_systems_dossier, simulate_deterministic_audit_gate
`;
}
