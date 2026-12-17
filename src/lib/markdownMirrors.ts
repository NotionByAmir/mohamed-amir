import { AMIRFLOW_METRICS, MANSOUB_VERIFIED_METRICS } from "./instruments";
import {
  CONDUCTOR_PIPELINE,
  PRINCIPAL_PROFILE,
  SITE_URL,
  SUPPORTED_ERPS,
} from "./siteConfig";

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

  return `# ${PRINCIPAL_PROFILE.name}

> ${PRINCIPAL_PROFILE.role} | ${PRINCIPAL_PROFILE.location}
> Canonical URL: ${base}
> Direct Contact: ${PRINCIPAL_PROFILE.email} | LinkedIn: ${PRINCIPAL_PROFILE.linkedin} | GitHub: ${PRINCIPAL_PROFILE.github}

## Engineering Premise

Pairing language and vision models with deterministic solvers, cryptographic verifiers, and native desktop engines.

## Verification Pipeline

${pipelineLines}

## 01 / CupelX

- Scope: Bounding-box OCR feeds deterministic freight detention, receipt, and pharmaceutical CoA verification rules before ERP draft generation.
- Refusal Boundary: Holds wire release on Lot 2604B1 vs CoA 260481 ($48,000.00 across 2,400 vials) and never posts unverified journal overrides to locked GL accounts.
- Verified Case (#MAEU992810): $8,450.00 billed -> -$340.00 EIR detention (6 of 7 free days used) -> -$562.00 unbacked 8% pass-through spread -> $7,548.00 net approved ($5,073.00 GRN + $1,485.00 sold COGS + $990.00 open inventory).
- Supported ERPs: ${SUPPORTED_ERPS.join(", ")}.
- Links: ${PRINCIPAL_PROFILE.cupelxUrl} | ${PRINCIPAL_PROFILE.cupelxChallengeUrl}

## 02 / Mansoub (DEC-03)

- Scope: Seven-parameter sovereign debt solver pairing ${MANSOUB_VERIFIED_METRICS.equationsCount} macroeconomic equations with ${MANSOUB_VERIFIED_METRICS.solverEngine} optimization (${MANSOUB_VERIFIED_METRICS.solveTimeMs} ms core solve) and Skewed-t DaR95 tail risk bounds.
- Grounded Corpus: ${MANSOUB_VERIFIED_METRICS.officialDocuments} official documents across ${MANSOUB_VERIFIED_METRICS.institutions} institutions, ${MANSOUB_VERIFIED_METRICS.pdfProofs} visual PDF proofs, ${MANSOUB_VERIFIED_METRICS.reconciledDivergences} reconciled divergences, and ${MANSOUB_VERIFIED_METRICS.coreInvariants} core mathematical invariants against a ${MANSOUB_VERIFIED_METRICS.fy30CeilingPct}% FY2030 ceiling.
- Live Simulator: ${PRINCIPAL_PROFILE.mansoubLiveUrl}

## 03 / API-Forensics

- Scope: Cryptographic thinking.signature mutation probes (expecting HTTP 400 rejection), wire-stream delimiter scans (<｜DSML｜>, <tool_call>), and max_tokens=5 billing-clamp tests alongside parallel multi-vendor diff auditing.
- Refusal Boundary: Quarantines any upstream route returning HTTP 200 on tampered signature bytes or leaking internal wire tags.

## 04 / AmirFlow

- Scope: Native Rust + Tauri v2 desktop voice capsule (< ${AMIRFLOW_METRICS.footprintCapMb} MB package: ${AMIRFLOW_METRICS.installerMb} MB installer / ${AMIRFLOW_METRICS.portableMb} MB portable; ${AMIRFLOW_METRICS.idleRamMb} MB RAM; ${AMIRFLOW_METRICS.rustTestsPassed}/${AMIRFLOW_METRICS.rustTestsTotal} Rust unit tests) pairing ${AMIRFLOW_METRICS.alignmentMs} ms Cohere Transcribe 2.0 forced alignment with ${AMIRFLOW_METRICS.uiaProbeMs} ms headless Windows 11 UIA tree guards.
- Refusal Boundary: Hard veto on any UIA element reporting IsPassword=true before clipboard or keystroke injection.

## Discovery Endpoints

- Endpoints: ${base}/llms.txt | ${base}/llms-full.txt | ${base}/agents.json | ${base}/index.md
- WebMCP Tools (document.modelContext): get_principal_systems_dossier, simulate_deterministic_audit_gate
`;
}
