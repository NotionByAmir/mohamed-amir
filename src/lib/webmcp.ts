import {
  AMIRFLOW_METRICS,
  FORGE_VERIFIED_METRICS,
  MANSOUB_PRESETS,
  MANSOUB_VERIFIED_METRICS,
  QUANT_VERIFIED_METRICS,
  STUDIO_VERIFIED_METRICS,
  cupelxReducer,
  evaluateForensicsProbe,
  evaluateForgeGate,
  evaluateQuantMicrostructure,
  evaluateStudioTimeline,
  runMansoubSimulation,
  type CupelxStage,
  type CupelxTrack,
  type ForgeScenario,
  type MansoubPresetKey,
  type QuantRegime,
  type StudioMode,
} from "./instruments";
import { PRINCIPAL_PROFILE, SITE_URL, SUPPORTED_ERPS } from "./siteConfig";
import { BENTO_SYSTEMS, INDEX_SYSTEMS, SYSTEMS_REGISTRY } from "./systemsRegistry";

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
  const systems = SYSTEMS_REGISTRY.map((sys) => ({
    id: sys.num,
    slug: sys.id,
    placement: sys.placement,
    name: sys.title,
    summary: sys.sheetSummary,
    specs: sys.specs,
    url: sys.externalUrl ?? null,
    supportedErps: sys.id === "cupelx" ? SUPPORTED_ERPS : undefined,
    metrics:
      sys.id === "mansoub"
        ? MANSOUB_VERIFIED_METRICS
        : sys.id === "quant"
          ? QUANT_VERIFIED_METRICS
          : sys.id === "forge"
            ? FORGE_VERIFIED_METRICS
            : sys.id === "studio"
              ? STUDIO_VERIFIED_METRICS
              : sys.id === "amirflow"
                ? AMIRFLOW_METRICS
                : undefined,
  }));

  return {
    principal: {
      name: PRINCIPAL_PROFILE.name,
      role: PRINCIPAL_PROFILE.role,
      location: PRINCIPAL_PROFILE.location,
      email: PRINCIPAL_PROFILE.email,
      siteUrl: SITE_URL,
      github: PRINCIPAL_PROFILE.github,
      linkedin: PRINCIPAL_PROFILE.linkedin,
    },
    systems,
    flagshipSystems: BENTO_SYSTEMS.map((s) => ({
      id: s.num,
      slug: s.id,
      name: s.title,
      url: s.externalUrl ?? null,
    })),
    researchIndex: INDEX_SYSTEMS.map((s) => ({
      id: s.num,
      slug: s.id,
      name: s.title,
      badge: s.indexBadge ?? null,
    })),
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

  if (system === "quant") {
    const regimeRaw = typeof input["regime"] === "string" ? input["regime"] : "pocket";
    const regime: QuantRegime =
      regimeRaw === "sweep" || regimeRaw === "veto" ? regimeRaw : "pocket";
    const pointerRatio = typeof input["pointerRatio"] === "number" ? input["pointerRatio"] : 0.46;
    const res = evaluateQuantMicrostructure(regime, pointerRatio);
    return {
      system: "quant",
      ...res,
    };
  }

  if (system === "forge") {
    const scenario: ForgeScenario = input["scenario"] === "breach" ? "breach" : "verified";
    const res = evaluateForgeGate(scenario);
    return {
      system: "forge",
      ...res,
    };
  }

  if (system === "studio") {
    const mode: StudioMode = input["mode"] === "voice" ? "voice" : "cinema";
    const frameRatio = typeof input["frameRatio"] === "number" ? input["frameRatio"] : 0.62;
    const res = evaluateStudioTimeline(frameRatio, mode);
    return {
      system: "studio",
      ...res,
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
        "Return Mohamed Amir's 10-system verified architecture dossier across Bento instruments and Research Index.",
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
        "Run deterministic evaluators for CupelX, Mansoub DEC-03, Market Microstructure, Auto-Forge, Motion Studio, or API-Forensics.",
      inputSchema: {
        type: "object",
        properties: {
          system: {
            type: "string",
            enum: ["cupelx", "mansoub", "quant", "forge", "studio", "forensics"],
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
          regime: {
            type: "string",
            enum: ["pocket", "sweep", "veto"],
            description: "Quant microstructure regime when system='quant'.",
          },
          pointerRatio: { type: "number" },
          scenario: {
            type: "string",
            enum: ["verified", "breach"],
            description: "Auto-Forge worktree scenario when system='forge'.",
          },
          mode: {
            type: "string",
            enum: ["voice", "cinema"],
            description: "Studio timeline mode when system='studio'.",
          },
          frameRatio: { type: "number" },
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
