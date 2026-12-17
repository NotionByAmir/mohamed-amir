import {
  AMIRFLOW_METRICS,
  FORGE_VERIFIED_METRICS,
  MANSOUB_VERIFIED_METRICS,
  QUANT_VERIFIED_METRICS,
  STUDIO_VERIFIED_METRICS,
} from "./instruments";
import { PRINCIPAL_PROFILE } from "./siteConfig";

export type SystemId =
  | "cupelx"
  | "mansoub"
  | "quant"
  | "forge"
  | "studio"
  | "amirflow"
  | "forensics"
  | "dialect"
  | "ocr"
  | "distiller";

export type SchematicVariant = "pipeline" | "branch" | "loop" | "cascade";

export interface SystemSpecItem {
  label: string;
  value: string;
}

export interface SystemSchematicSpec {
  title: string;
  nodes: readonly [string, string, string, string];
  boundary: string;
  variant: SchematicVariant;
}

export interface SystemEntry {
  id: SystemId;
  num: string;
  placement: "bento" | "index";
  domId: string;
  title: string;
  shortTitle: string;
  surfaceBlurb: string;
  indexBadge?: string;
  sheetTitle: string;
  sheetSummary: string;
  schematic: SystemSchematicSpec;
  specs: readonly SystemSpecItem[];
  invariants: readonly string[];
  markdownLine: string;
  externalLabel?: string;
  externalUrl?: string;
  schemaCategory: string;
  operatingSystem: string;
}

export const SYSTEMS_REGISTRY: readonly SystemEntry[] = [
  {
    id: "cupelx",
    num: "01",
    placement: "bento",
    domId: "work-cupelx",
    title: "CupelX",
    shortTitle: "CupelX",
    surfaceBlurb: "Catches freight overbilling and lab lot mismatches before money leaves.",
    sheetTitle: "CupelX",
    sheetSummary:
      "Separates PDF bounding-box reading from deterministic accounting rules so freight detention, receipt markups, and lab lot mismatches block payment before an ERP draft is generated.",
    schematic: {
      title: "CupelX Partition: OCR Coordinates -> Deterministic Rules -> GL Bifurcation",
      nodes: [
        "PDF Bounding Boxes",
        "EIR & Receipt Math",
        "Wire Hold Veto",
        "2-Entry ERP Draft",
      ],
      boundary:
        "Refusal: Holds wire if CoA lot diverges or receipt proof is absent; zero direct GL 1410 override.",
      variant: "pipeline",
    },
    specs: [
      { label: "Freight Hold", value: "-$902.00 -> $7,548.00 net" },
      { label: "Pharma Hold", value: "$48,000.00 / 2,400 vials" },
      { label: "MKT Excursion", value: "7.22 C / $8,600 claim" },
      { label: "Target ERPs", value: "Odoo, SAP B1, NetSuite, QBO" },
    ],
    invariants: [
      "Deterministic 6-way lot identity gate flags B vs 8 homoglyph divergence before wire release.",
      "60% sold COGS vs 40% open inventory GL split runs in typed integer-cent arithmetic.",
    ],
    markdownLine:
      "Bounding-box OCR feeding deterministic freight detention, receipt, and pharmaceutical CoA checks before ERP draft generation (Odoo, SAP Business One, Oracle NetSuite, QuickBooks Online).",
    externalLabel: "Open cupelx.com",
    externalUrl: PRINCIPAL_PROFILE.cupelxUrl,
    schemaCategory: "BusinessApplication",
    operatingSystem: "Web",
  },
  {
    id: "mansoub",
    num: "02",
    placement: "bento",
    domId: "work-mansoub",
    title: "Mansoub",
    shortTitle: "Mansoub",
    surfaceBlurb: "Sovereign debt paths tested against Egypt's FY2030 ceiling.",
    sheetTitle: "Mansoub DEC-03",
    sheetSummary:
      "Seven-parameter sovereign fiscal simulator combining six macroeconomic equations with HiGHS MILP optimization and Skewed-t DaR95 tail bounds against a 69.5% FY2030 ceiling.",
    schematic: {
      title: "Mansoub Partition: Official Corpus -> 6 Equations & HiGHS -> DaR95 Tail",
      nodes: [
        "54 Official Docs",
        "7-Param Shock Engine",
        "69.5% Ceiling Check",
        "Skewed-t DaR95 Fan",
      ],
      boundary:
        "Refusal: Zero LLM arithmetic; every debt ratio and fiscal space metric solves in deterministic code.",
      variant: "pipeline",
    },
    specs: [
      { label: "Core Equations", value: `${MANSOUB_VERIFIED_METRICS.equationsCount} deterministic` },
      { label: "MILP Solver", value: `${MANSOUB_VERIFIED_METRICS.solverEngine} (${MANSOUB_VERIFIED_METRICS.solveTimeMs} ms)` },
      { label: "Official Corpus", value: `${MANSOUB_VERIFIED_METRICS.officialDocuments} docs / ${MANSOUB_VERIFIED_METRICS.institutions} bodies` },
      { label: "FY30 Ceiling", value: `${MANSOUB_VERIFIED_METRICS.fy30CeilingPct}% GDP` },
    ],
    invariants: [
      "Debt Law of Motion solves FX valuation, Taylor-rule rates, oil collar hedges, and Stock-Flow Adjustment in code.",
      "18 reconciled corpus divergences and 21 mathematical invariants verified on 63 visual PDF proofs.",
    ],
    markdownLine:
      "Seven-parameter sovereign debt solver pairing 6 macroeconomic equations with HiGHS MILP (5.6 ms solve), Skewed-t DaR95 tail bounds, 54 official documents across 14 institutions, and a 69.5% FY2030 ceiling.",
    externalLabel: "Open Live Simulator",
    externalUrl: PRINCIPAL_PROFILE.mansoubLiveUrl,
    schemaCategory: "FinanceApplication",
    operatingSystem: "Web",
  },
  {
    id: "quant",
    num: "03",
    placement: "bento",
    domId: "work-quant",
    title: "Market Microstructure & Asset-DNA",
    shortTitle: "Microstructure & DNA",
    surfaceBlurb: "Fluid liquidity pockets, order imbalance, and adaptive asset profiles.",
    sheetTitle: "Adaptive Market Microstructure & Asset-DNA",
    sheetSummary:
      "Multi-horizon liquidity and flow-toxicity research engine combining 7-timeframe alignment (1m..1wk), Volume-Profile HVN/LVN pockets, Order-Book Imbalance, Avellaneda-Stoikov Microprice, VPIN flow toxicity, and Hawkes arrival intensity with purged walk-forward Bayesian calibration.",
    schematic: {
      title: "Microstructure Partition: 7-TF Alignment -> Stoikov/VPIN Gate -> Purged Walk-Forward",
      nodes: [
        "7-TF & HVN/LVN",
        "Stoikov & OBI",
        "VPIN / Hawkes Veto",
        "60/40 Purged DNA",
      ],
      boundary:
        "Refusal: Halts signal emission whenever VPIN flow toxicity or Hawkes arrival burst exceeds safe threshold.",
      variant: "branch",
    },
    specs: [
      { label: "Asset Profiles", value: `${QUANT_VERIFIED_METRICS.assetProfiles} Behavioral DNA` },
      { label: "Tape & Bars", value: `${QUANT_VERIFIED_METRICS.l2TapeTicks.toLocaleString("en-US")} L2 ticks / ${QUANT_VERIFIED_METRICS.historicalBars.toLocaleString("en-US")} bars` },
      { label: "Macro Panel", value: `${QUANT_VERIFIED_METRICS.macroAssets} assets / ${QUANT_VERIFIED_METRICS.macroSources} sources` },
      { label: "Live Weights", value: `${QUANT_VERIFIED_METRICS.bayesianWeights} Bayesian (${QUANT_VERIFIED_METRICS.walkForwardSplit})` },
    ],
    invariants: [
      "60/40 purged walk-forward validation enforces a 3-bar purge gap between train and out-of-sample evaluation.",
      "3-horizon counterfactual post-exit autopsies update 30 Bayesian weights across 51 per-asset Behavioral DNA profiles.",
    ],
    markdownLine:
      "7-timeframe (1m..1wk) Volume-Profile HVN/LVN, OBI, Avellaneda-Stoikov Microprice, VPIN, Hawkes arrival intensity, 60/40 purged walk-forward with 3-bar purge gap, 3-horizon counterfactual autopsies, 16-asset macro committee across 206 sources, 51 Behavioral DNA profiles, 15,000 L2 tape ticks, 65,040 bars, and 30 Bayesian weights.",
    schemaCategory: "FinanceApplication",
    operatingSystem: "Linux",
  },
  {
    id: "forge",
    num: "04",
    placement: "bento",
    domId: "work-forge",
    title: "Auto-Forge & Sovereign Agent OS",
    shortTitle: "Auto-Forge & Agent OS",
    surfaceBlurb: "Isolated sandboxes gated by cross-family review before anything lands.",
    sheetTitle: "Auto-Forge & Sovereign Agent OS",
    sheetSummary:
      "Autonomous engineering and governance runtime uniting 17,275 LOC of Rust and Python under a Dual-LLM DMZ, isolated Git worktrees, cross-family diff critics, and an 8-Gate Digital-Twin verification harness.",
    schematic: {
      title: "Forge Partition: Isolated Worktree -> Dual-LLM DMZ -> Cross-Critic -> 8-Gate Twin",
      nodes: [
        "Isolated Worktree",
        "Dual-LLM DMZ",
        "8-Gate Twin",
        "Sealed main Commit",
      ],
      boundary:
        "Invariant: A recorded statement does not itself authorize execution. Boundary violations quarantine off main.",
      variant: "branch",
    },
    specs: [
      { label: "Core Runtime", value: `${FORGE_VERIFIED_METRICS.rustLoc.toLocaleString("en-US")} LOC Rust + Python` },
      { label: "Isolation", value: "Git Worktree + Dual-LLM DMZ" },
      { label: "Verification", value: `${FORGE_VERIFIED_METRICS.twinGates}-Gate Digital-Twin` },
      { label: "Governance", value: "Companion Policy Gate" },
    ],
    invariants: [
      "A recorded statement does not itself authorize execution.",
      "Unverified patches stay quarantined in isolated worktrees and never mutate main without 8-Gate Twin + cross-family critic sign-off.",
    ],
    markdownLine:
      "17,275 LOC Rust + Python agent OS uniting Dual-LLM DMZ isolation, Git worktree sandboxes, cross-family critics, an 8-Gate Digital-Twin harness, and the governance invariant: A recorded statement does not itself authorize execution.",
    schemaCategory: "DeveloperApplication",
    operatingSystem: "Linux, Windows",
  },
  {
    id: "studio",
    num: "05",
    placement: "bento",
    domId: "work-studio",
    title: "Motion & Voice-Diff Studio",
    shortTitle: "Motion & Voice Studio",
    surfaceBlurb: "Voice-grounded authoring paired with frame-locked motion and critics.",
    sheetTitle: "Motion & Voice-Diff Studio",
    sheetSummary:
      "Voice-grounded authoring, 60fps deterministic motion engine, and compounding critic architecture combining OpenCV/PyAV optical-flow video style dissection, GSAP/Playwright frame seeking, 48kHz procedural stereo foley, HarfBuzz Bezier calligraphy, and rule learning from real human diffs.",
    schematic: {
      title: "Studio Loop: Optical Flow & Voice Diffs -> 60fps Seeker -> Critic Rule Memory",
      nodes: [
        "OpenCV & HarfBuzz",
        "60fps GSAP Seeker",
        "153 / 178 Critics",
        "48kHz Stereo Render",
      ],
      boundary:
        "Refusal: Rejects ungrounded clichés and sub-threshold layouts via compounding rules mined from real human diffs.",
      variant: "loop",
    },
    specs: [
      { label: "Motion Engine", value: `${STUDIO_VERIFIED_METRICS.fps}fps GSAP + Playwright` },
      { label: "Audio Render", value: `${STUDIO_VERIFIED_METRICS.audioKhz}kHz procedural foley` },
      { label: "Voice Memory", value: `${STUDIO_VERIFIED_METRICS.voiceRules} rules / ${STUDIO_VERIFIED_METRICS.humanDiffs} human diffs` },
      { label: "Visual Memory", value: `${STUDIO_VERIFIED_METRICS.visualRules} rules / ${STUDIO_VERIFIED_METRICS.designAudits} audits` },
    ],
    invariants: [
      "OpenCV/PyAV optical-flow video style dissection and HarfBuzz Bezier calligraphy render deterministically frame-by-frame.",
      "Compounding memory distills 153 voice rules from 66 human text diffs and 178 visual rules across 150 DOM/VLM audits.",
    ],
    markdownLine:
      "Voice-grounded authoring and 60fps deterministic motion engine: OpenCV/PyAV optical-flow dissection, GSAP/Playwright frame seeker, 48kHz procedural stereo foley, HarfBuzz Bezier calligraphy, 153 voice rules from 66 human diffs, and 178 visual rules across 150 DOM/VLM audits.",
    schemaCategory: "MultimediaApplication",
    operatingSystem: "Linux",
  },
  {
    id: "amirflow",
    num: "06",
    placement: "bento",
    domId: "work-amirflow",
    title: "AmirFlow",
    shortTitle: "AmirFlow",
    surfaceBlurb: "Lightweight Windows voice capsule built for Arabic-English speech.",
    sheetTitle: "AmirFlow",
    sheetSummary:
      "Native Rust and Tauri v2 Windows desktop voice capsule pairing 10 ms forced acoustic alignment with a 21 ms headless Windows 11 UIA guard that refuses password fields.",
    schematic: {
      title: "AmirFlow Partition: 16 kHz Audio -> 10 ms Aligner -> Headless UIA @ref",
      nodes: [
        "Raw Bilingual Audio",
        "10 ms Cohere Align",
        "IsPassword=true Veto",
        "Zero-Hijack Inject",
      ],
      boundary:
        "Refusal: Blocks clipboard or buffer injection whenever Windows 11 UIA reports IsPassword=true.",
      variant: "pipeline",
    },
    specs: [
      { label: "Footprint", value: `${AMIRFLOW_METRICS.installerMb} MB / ${AMIRFLOW_METRICS.portableMb} MB` },
      { label: "Idle RAM", value: `${AMIRFLOW_METRICS.idleRamMb} MB` },
      { label: "Alignment / UIA", value: `${AMIRFLOW_METRICS.alignmentMs} ms / ${AMIRFLOW_METRICS.uiaProbeMs} ms` },
      { label: "Rust Suite", value: `${AMIRFLOW_METRICS.rustTestsPassed}/${AMIRFLOW_METRICS.rustTestsTotal} pass` },
    ],
    invariants: [
      "10 ms Cohere forced alignment restores Latin engineering terms inside Egyptian Arabic RTL flow without transliteration loss.",
      "21 ms headless Windows 11 UIA tree guard blocks clipboard writes on IsPassword=true inputs with zero mouse hijacking.",
    ],
    markdownLine:
      "Native Rust + Tauri v2 Windows voice capsule (3.5 MB installer, 4.1 MB portable, 33 MB RAM, 31/31 Rust tests) pairing 10 ms forced alignment with 21 ms headless UIA password-field refusal.",
    schemaCategory: "UtilitiesApplication",
    operatingSystem: "Windows 11",
  },
  {
    id: "forensics",
    num: "07",
    placement: "index",
    domId: "index-forensics",
    title: "API-Forensics & Multi-Pool Router",
    shortTitle: "API-Forensics",
    surfaceBlurb: "Catches spoofed gateways via signature and tool-wire probes.",
    indexBadge: "282 probes",
    sheetTitle: "API-Forensics & Multi-Pool Router",
    sheetSummary:
      "Six-probe cryptographic verifier and multi-pool router executing 282 probes across 35 fingerprints, checking thinking.signature mutations (HTTP 400 expected), internal DSML wire leaks, and max_tokens=5 billing clamps.",
    schematic: {
      title: "Forensics Partition: Mutation Probes -> Stream Scanner -> Dual-Slot Critic",
      nodes: [
        "Mutate Sig Byte",
        "Scan DSML Leak",
        "Clamp tokens=5",
        "2-Slot Diff Audit",
      ],
      boundary:
        "Refusal: Quarantines any upstream route returning HTTP 200 on tampered signature bytes or leaking tool-wire tags.",
      variant: "pipeline",
    },
    specs: [
      { label: "Probe Suite", value: "282 probes / 35 fingerprints" },
      { label: "Signature Gate", value: "HTTP 400 on mutated byte" },
      { label: "Wire Scan", value: "0 DSML / tool_call leaks" },
      { label: "Token Clamp", value: "max_tokens=5 <= 25 billed" },
    ],
    invariants: [
      "Flips middle byte ('A'/'B') of thinking.signature and quarantines any upstream returning HTTP 200 OK.",
      "Detects raw <｜DSML｜> / <tool_call> stream leaks and reasoning budget starvation before pool routing.",
    ],
    markdownLine:
      "Cryptographic model authenticity suite running 282 probes across 35 fingerprints: thinking.signature mutation checks (HTTP 400 rejection), DSML stream leak scans, and max_tokens=5 billing clamps.",
    schemaCategory: "SecurityApplication",
    operatingSystem: "Linux",
  },
  {
    id: "dialect",
    num: "08",
    placement: "index",
    domId: "index-dialect",
    title: "Arabic Dialect Alignment Engine",
    shortTitle: "Arabic Dialect Engine",
    surfaceBlurb: "Local style retrieval and Egyptian Arabic orthography state machine.",
    indexBadge: "62.8k pairs",
    sheetTitle: "Arabic Dialect Alignment Engine",
    sheetSummary:
      "Offline Arabic dialect retrieval and style-alignment R&D system backed by 62,826 local turn-pairs in a 45.2 MB SQLite FTS5 corpus, an explicit conversational finite-state machine, and a deterministic Egyptian orthography gate.",
    schematic: {
      title: "Dialect Loop: 45.2 MB FTS5 Corpus -> Explicit FSM -> Orthography Gate",
      nodes: [
        "62,826 Turn-Pairs",
        "Local FTS5 Search",
        "Explicit FSM",
        "Zero-Tatweel Gate",
      ],
      boundary:
        "Refusal: Strips tatweel stretching and blocks ungrounded lexical drift via deterministic Egyptian orthography rules.",
      variant: "loop",
    },
    specs: [
      { label: "Local Corpus", value: "62,826 turn-pairs (45.2 MB)" },
      { label: "Index Engine", value: "SQLite FTS5 offline" },
      { label: "Dialog Control", value: "Explicit finite-state machine" },
      { label: "Orthography Gate", value: "0 tatweel / Egyptian script" },
    ],
    invariants: [
      "Runs 100% offline over 62,826 indexed Arabic turn-pairs with zero external telemetry.",
      "Deterministic Egyptian Arabic orthography normalizer enforces natural spacing around Latin tokens with zero tatweel.",
    ],
    markdownLine:
      "Offline Arabic dialect retrieval and style-alignment R&D over 62,826 turn-pairs (45.2 MB SQLite FTS5 corpus), explicit conversational FSM, and deterministic Egyptian orthography gate.",
    schemaCategory: "DeveloperApplication",
    operatingSystem: "Linux",
  },
  {
    id: "ocr",
    num: "09",
    placement: "index",
    domId: "index-ocr",
    title: "Sovereign 4-Tier Document OCR",
    shortTitle: "4-Tier Document OCR",
    surfaceBlurb: "Cascading vector, layout, and vision extraction for bilingual decrees.",
    indexBadge: "4-tier pipeline",
    sheetTitle: "Sovereign 4-Tier Document OCR",
    sheetSummary:
      "Cascading four-tier document extraction engine pairing native PDF vector geometry, deterministic table reconstruction, bilingual Arabic-English OCR, and vision-language coordinate checks for regulatory decrees and recalls.",
    schematic: {
      title: "OCR Cascade: PDF Vectors -> Layout Tables -> Bilingual OCR -> Vision Verify",
      nodes: [
        "Tier 1 Vector Text",
        "Tier 2 Layout Tables",
        "Tier 3 Bilingual OCR",
        "Tier 4 Vision Coords",
      ],
      boundary:
        "Refusal: Escalates low-confidence cells and Arabic-Latin homoglyphs (B vs 8) instead of guessing characters.",
      variant: "cascade",
    },
    specs: [
      { label: "Tier 1", value: "Native vector & bbox geometry" },
      { label: "Tier 2", value: "Grid & row table parser" },
      { label: "Tier 3", value: "Bilingual AR/EN OCR" },
      { label: "Tier 4", value: "Vision-language cross-check" },
    ],
    invariants: [
      "Every extracted amount, lot code, and regulatory date preserves exact source page coordinates.",
      "Zero silent fallbacks: scanned tables failing Tier 1-2 geometry escalate automatically to Tier 3-4 verification.",
    ],
    markdownLine:
      "Cascading 4-tier extraction (vector geometry, table reconstruction, bilingual Arabic/English OCR, vision-language coordinate verification) for regulatory decrees and batch recalls.",
    schemaCategory: "BusinessApplication",
    operatingSystem: "Linux",
  },
  {
    id: "distiller",
    num: "10",
    placement: "index",
    domId: "index-distiller",
    title: "Video-to-Playbook Distiller",
    shortTitle: "Video Distiller",
    surfaceBlurb: "Contact sheets and audio alignment turning walkthroughs into specs.",
    indexBadge: "10 ms sync",
    sheetTitle: "Video-to-Playbook Distiller",
    sheetSummary:
      "Multimodal distillation pipeline combining scene-cut visual contact sheets, 10 ms forced transcript alignment, and an evidence-gated procedural compiler that drops any instruction unsupported by frame evidence.",
    schematic: {
      title: "Distiller Cascade: Scene Contact Sheets -> 10 ms Alignment -> Evidence Compiler",
      nodes: [
        "Scene Contact Sheet",
        "10 ms Audio Align",
        "Frame Evidence Gate",
        "Verified Spec Pack",
      ],
      boundary:
        "Refusal: Drops any ungrounded instruction lacking both transcript timestamp and matching visual frame proof.",
      variant: "cascade",
    },
    specs: [
      { label: "Audio Sync", value: "10 ms forced alignment" },
      { label: "Visual Sampling", value: "Adaptive scene-cut sheets" },
      { label: "Verification", value: "Frame + timestamp grounding" },
      { label: "Output", value: "Structured markdown specs" },
    ],
    invariants: [
      "Scene-cut visual contact sheets pair directly with 10 ms word-level timestamps before any prose summary runs.",
      "Procedural spec compiler rejects unbacked steps that lack verifiable visual or audio evidence.",
    ],
    markdownLine:
      "Scene-cut visual contact sheets + 10 ms forced audio alignment + evidence-gated procedural compiler turning technical walkthroughs into structured specs.",
    schemaCategory: "ProductivityApplication",
    operatingSystem: "Linux",
  },
] as const;

export const BENTO_SYSTEMS = SYSTEMS_REGISTRY.filter((s) => s.placement === "bento");
export const INDEX_SYSTEMS = SYSTEMS_REGISTRY.filter((s) => s.placement === "index");

export const SYSTEM_BY_ID: Record<SystemId, SystemEntry> = Object.fromEntries(
  SYSTEMS_REGISTRY.map((entry) => [entry.id, entry]),
) as Record<SystemId, SystemEntry>;
