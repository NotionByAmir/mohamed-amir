import {
  AMIRFLOW_METRICS,
  MANSOUB_VERIFIED_METRICS,
} from "./instruments";
import {
  CONDUCTOR_PIPELINE,
  CUPELX_OFFER,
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

  return `# ${PRINCIPAL_PROFILE.name} (${PRINCIPAL_PROFILE.formalName})

> ${PRINCIPAL_PROFILE.role} | ${PRINCIPAL_PROFILE.location}
> Canonical URL: ${base}
> Direct Contact: ${PRINCIPAL_PROFILE.email} | LinkedIn: ${PRINCIPAL_PROFILE.linkedin} | GitHub: ${PRINCIPAL_PROFILE.github}

## Core Engineering Premise

Language models propose structure; deterministic code, solvers, and cryptographic gates own money, medical safety, and state transitions. Training in veterinary medicine (${PRINCIPAL_PROFILE.formalName}) anchored my rule for production software: inspect the primary specimen before authorizing an intervention.

## Principal AI Conductor Pipeline

${pipelineLines}

## 01 / CupelX (Pre-Payment Trade & Pharma Verification)

- Problem: Freight forwarder markups, erroneous container detention beyond terminal free days, and CoA vs invoice lot mismatches slip past manual AP checks.
- Hard Partition: Bounding-box OCR extraction feeds deterministic math rules and 2-entry ERP draft generation; prompts never calculate money or approve wire transfers.
- Refusal Boundary: Advisory wire hold on lot mismatch (e.g., #INV-2604 Lot 2604B1 vs CoA 260481, $48,000.00 across 2,400 vials) and strict zero auto-posting to locked GL accounts.
- Verified Example (#MAEU992810): $8,450.00 billed -> -$340.00 EIR detention (6 of 7 free days used) -> -$562.00 unbacked 8% pass-through spread -> $7,548.00 net approved ($5,073.00 GRN + $1,485.00 sold COGS + $990.00 open inventory).
- Supported ERPs: ${SUPPORTED_ERPS.join(", ")}.
- Step 1 Offer (${CUPELX_OFFER.step1.name}): $${CUPELX_OFFER.step1.foundingCohortPriceUsd.toLocaleString()} Founding Cohort (${CUPELX_OFFER.step1.foundingCohortSlots} slots) / $${CUPELX_OFFER.step1.standardAuditPriceUsd.toLocaleString()} Standard on ${CUPELX_OFFER.step1.packetCount} closed packets from the last ${CUPELX_OFFER.step1.historyDays} days with zero ERP login. ${CUPELX_OFFER.step1.refundGuaranteeCopy}
- Step 2 (${CUPELX_OFFER.step2.name}) & Step 3 (${CUPELX_OFFER.step3.name}): ${CUPELX_OFFER.step2.pricingLabel}.
- Live Links: ${PRINCIPAL_PROFILE.cupelxUrl} | ${PRINCIPAL_PROFILE.cupelxChallengeUrl} | ${PRINCIPAL_PROFILE.cupelxDiagnosticUrl}

## 02 / Mansoub (DEC-03) Sovereign Post-IMF Fiscal Simulator

- Problem: Macro policy commentary often confuses nominal debt paths, FX revaluation shocks, and debt-at-risk tail probabilities.
- Hard Partition: ${MANSOUB_VERIFIED_METRICS.equationsCount} deterministic macroeconomic equations + ${MANSOUB_VERIFIED_METRICS.solverEngine} optimization (${MANSOUB_VERIFIED_METRICS.solveTimeMs} ms core solve) with Skewed-t DaR95 tail bounds against a ${MANSOUB_VERIFIED_METRICS.fy30CeilingPct}% FY2030 debt ceiling.
- Grounded Corpus: ${MANSOUB_VERIFIED_METRICS.officialDocuments} official documents across ${MANSOUB_VERIFIED_METRICS.institutions} institutions, ${MANSOUB_VERIFIED_METRICS.pdfProofs} visual PDF proofs, ${MANSOUB_VERIFIED_METRICS.reconciledDivergences} reconciled divergences, and ${MANSOUB_VERIFIED_METRICS.coreInvariants} core mathematical invariants.
- Live Sandbox: ${PRINCIPAL_PROFILE.mansoubLiveUrl}

## 03 / API-Forensics & Multi-Vendor Adversarial Critic

- Problem: Third-party model proxies can silently swap frontier models, drop reasoning tokens, strip thinking signatures, or leak internal tool-call envelopes.
- Hard Partition: Deterministic byte-flip probes on thinking.signature (expecting HTTP 400 rejection), wire-stream delimiter scans (<｜DSML｜>, <tool_call>), and max_tokens=5 billing-clamp checks, paired with parallel multi-vendor diff auditing.
- Refusal Boundary: Quarantine any route returning HTTP 200 on mutated signature bytes or leaking internal wire tags.

## 04 / AmirFlow & Headless Windows 11 UIA

- Problem: Bilingual Egyptian Arabic and English technical dictation gets mangled by monolithic ASR, while UI automation scripts hijack the mouse cursor.
- Hard Partition: Native Rust + Tauri v2 desktop binary (< ${AMIRFLOW_METRICS.footprintCapMb} MB package: ${AMIRFLOW_METRICS.installerMb} MB installer / ${AMIRFLOW_METRICS.portableMb} MB portable; ${AMIRFLOW_METRICS.idleRamMb} MB RAM; ${AMIRFLOW_METRICS.rustTestsPassed}/${AMIRFLOW_METRICS.rustTestsTotal} Rust unit tests) pairing ${AMIRFLOW_METRICS.alignmentMs} ms Cohere Transcribe 2.0 forced alignment with ${AMIRFLOW_METRICS.uiaProbeMs} ms headless Windows 11 UIA tree targeting.
- Refusal Boundary: Hard veto on any UIA element reporting IsPassword=true before clipboard or buffer injection.

## Colophon & Discovery Artifacts

- Software Practice: ${PRINCIPAL_PROFILE.colophonEn} (${PRINCIPAL_PROFILE.colophonAr})
- Discovery: ${base}/llms.txt | ${base}/llms-full.txt | ${base}/agents.json | ${base}/index.md
- WebMCP Tools (document.modelContext): get_principal_systems_dossier, simulate_deterministic_audit_gate
`;
}
