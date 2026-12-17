import {
  AMIRFLOW_METRICS,
  MANSOUB_PRESETS,
  MANSOUB_VERIFIED_METRICS,
  cupelxReducer,
  evaluateForensicsProbe,
  runMansoubSimulation,
  type CupelxStage,
  type CupelxTrack,
  type MansoubPresetKey,
} from "./instruments";
import { CUPELX_OFFER, PRINCIPAL_PROFILE, SITE_URL, SUPPORTED_ERPS } from "./siteConfig";

export const PORTFOLIO_WEBMCP_TOOL_NAMES = [
  "get_principal_systems_dossier",
  "simulate_deterministic_audit_gate",
] as const;

export type WebMcpToolSchema = {
  type: "object";
  properties: Record<string, unknown>;
  required?: readonly string[];
  additionalProperties?: boolean;
};

export type WebMcpToolDefinition = {
  name: string;
  description: string;
  inputSchema: WebMcpToolSchema;
  annotations?: {
    readOnlyHint?: boolean;
  };
  execute: (input: Record<string, unknown>) => Promise<Record<string, unknown>>;
};

export type DocumentModelContextApi = {
  registerTool: (
    tool: WebMcpToolDefinition,
    options?: { signal?: AbortSignal },
  ) => unknown;
};

type DocumentWithModelContext = Document & {
  modelContext?: DocumentModelContextApi;
};

export function executeGetPrincipalSystemsDossier() {
  return {
    principal: {
      name: PRINCIPAL_PROFILE.name,
      formalName: PRINCIPAL_PROFILE.formalName,
      role: PRINCIPAL_PROFILE.role,
      email: PRINCIPAL_PROFILE.email,
      siteUrl: SITE_URL,
      github: PRINCIPAL_PROFILE.github,
      linkedin: PRINCIPAL_PROFILE.linkedin,
      colophon: `${PRINCIPAL_PROFILE.colophonEn} (${PRINCIPAL_PROFILE.colophonAr})`,
    },
    flagshipSystems: [
      {
        id: "01",
        name: "CupelX",
        url: PRINCIPAL_PROFILE.cupelxUrl,
        challengeUrl: PRINCIPAL_PROFILE.cupelxChallengeUrl,
        supportedErps: SUPPORTED_ERPS,
        offer: CUPELX_OFFER,
      },
      {
        id: "02",
        name: "Mansoub (DEC-03)",
        url: PRINCIPAL_PROFILE.mansoubLiveUrl,
        metrics: MANSOUB_VERIFIED_METRICS,
      },
      {
        id: "03",
        name: "API-Forensics & Multi-Vendor Critic",
        scope: "Cryptographic thinking.signature probes, DSML leak checks, and dual-slot diff auditing.",
      },
      {
        id: "04",
        name: "AmirFlow & Headless Windows 11 UIA",
        metrics: AMIRFLOW_METRICS,
      },
    ],
  };
}

export function executeSimulateDeterministicAuditGate(input: Record<string, unknown>) {
  const system = typeof input["system"] === "string" ? input["system"] : "cupelx";

  if (system === "mansoub") {
    const presetRaw = typeof input["preset"] === "string" ? input["preset"] : "post_imf";
    const preset: MansoubPresetKey =
      presetRaw in MANSOUB_PRESETS ? (presetRaw as MansoubPresetKey) : "post_imf";
    const res = runMansoubSimulation(MANSOUB_PRESETS[preset]);
    return {
      system: "mansoub",
      preset,
      fy30DebtPct: res.fy30DebtPct,
      fy30Dar95Pct: res.fy30Dar95Pct,
      debtCeilingPct: res.debtCeilingPct,
      exceedsCeiling: res.exceedsCeiling,
      fy27FiscalSpaceEgpB: res.fy27FiscalSpaceEgpB,
    };
  }

  if (system === "forensics") {
    const res = evaluateForensicsProbe({
      mode: "gate",
      flipSignatureByte: Boolean(input["flipSignatureByte"]),
      injectDsmlLeak: Boolean(input["injectDsmlLeak"]),
      starveThinkingBudget: Boolean(input["starveThinkingBudget"]),
    });
    return {
      system: "forensics",
      statusCode: res.statusCode,
      verdict: res.verdict,
      checks: res.checks,
    };
  }

  const track: CupelxTrack = input["track"] === "pharma" ? "pharma" : "freight";
  const rawStage = typeof input["stage"] === "number" ? input["stage"] : 2;
  const stage: CupelxStage = rawStage === 0 ? 0 : rawStage === 1 ? 1 : 2;
  const res = cupelxReducer("gate", track, stage);
  return {
    system: "cupelx",
    track,
    stage,
    packetId: res.packetId,
    billedTotalUsd: res.billedTotalUsd,
    netPayableUsd: res.netPayableUsd,
    heldOrCutUsd: res.heldOrCutUsd,
    glSplit: res.glSplit,
  };
}

export function buildPortfolioWebMcpTools(): readonly WebMcpToolDefinition[] {
  return [
    {
      name: "get_principal_systems_dossier",
      description:
        "Return Dr. Mohamed Amir's verified systems architecture dossier, flagship metrics, and CupelX Step-1 audit offer terms.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: async () => executeGetPrincipalSystemsDossier(),
    },
    {
      name: "simulate_deterministic_audit_gate",
      description:
        "Run deterministic math and verification gates for CupelX freight/pharma packets, Mansoub DEC-03 Post-IMF debt curve, or API-Forensics probes.",
      inputSchema: {
        type: "object",
        properties: {
          system: {
            type: "string",
            enum: ["cupelx", "mansoub", "forensics"],
            description: "Target deterministic simulator.",
          },
          track: {
            type: "string",
            enum: ["freight", "pharma"],
            description: "CupelX track when system='cupelx'.",
          },
          stage: {
            type: "number",
            description: "CupelX audit stage (0, 1, or 2).",
          },
          preset: {
            type: "string",
            enum: ["baseline", "post_imf", "oil_rate", "severe"],
            description: "Mansoub preset when system='mansoub'.",
          },
          flipSignatureByte: { type: "boolean" },
          injectDsmlLeak: { type: "boolean" },
          starveThinkingBudget: { type: "boolean" },
        },
        required: ["system"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: async (input) => executeSimulateDeterministicAuditGate(input),
    },
  ];
}

export function registerPortfolioWebMcpTools(doc?: Document): () => void {
  const targetDoc =
    doc ?? (typeof document !== "undefined" ? document : undefined);
  if (!targetDoc || !("modelContext" in targetDoc)) {
    return () => {};
  }
  const modelContext = (targetDoc as DocumentWithModelContext).modelContext;
  if (!modelContext || typeof modelContext.registerTool !== "function") {
    return () => {};
  }

  const controller = new AbortController();
  for (const tool of buildPortfolioWebMcpTools()) {
    try {
      modelContext.registerTool(tool, { signal: controller.signal });
    } catch {
      // Ignore duplicate registration or browser policy denials cleanly.
    }
  }
  return () => controller.abort();
}
