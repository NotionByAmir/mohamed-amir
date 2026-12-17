import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { describe, expect, it, vi } from "vitest";
import { onRequest } from "../functions/_middleware";
import { playMechanicalTick } from "../src/lib/audioFoley";
import {
  AMIRFLOW_METRICS,
  FORGE_VERIFIED_METRICS,
  MANSOUB_PRESETS,
  QUANT_VERIFIED_METRICS,
  STUDIO_VERIFIED_METRICS,
  cupelxReducer,
  evaluateAmirFlowStep,
  evaluateForensicsProbe,
  evaluateForgeGate,
  evaluateQuantMicrostructure,
  evaluateStudioTimeline,
  runMansoubSimulation,
} from "../src/lib/instruments";
import { buildKashidaWordParts } from "../src/lib/kashida";
import {
  estimateMarkdownTokens,
  renderPortfolioMarkdown,
  shouldServeMarkdown,
} from "../src/lib/markdownMirrors";
import { stepSpring } from "../src/lib/motion";
import { buildSchemaGraph } from "../src/lib/schemaGraph";
import { CONTENT_SIGNAL_HEADER, PRINCIPAL_PROFILE, SITE_URL } from "../src/lib/siteConfig";
import {
  BENTO_SYSTEMS,
  INDEX_SYSTEMS,
  SYSTEMS_REGISTRY,
} from "../src/lib/systemsRegistry";
import {
  executeGetPrincipalSystemsDossier,
  registerPortfolioWebMcpTools,
} from "../src/lib/webmcp";

const ROOT = path.resolve(import.meta.dirname, "..");

const BANNED_SLOP_WORDS = [
  "delve",
  "crucial",
  "robust",
  "tapestry",
  "underscore",
  "pivotal",
  "meticulous",
  "intricate",
  "garner",
  "bolstered",
  "vibrant",
  "testament",
  "foster",
  "showcase",
  "seamless",
  "seamlessly",
  "elevate",
  "unlock",
  "streamline",
  "utilize",
  "facilitate",
  "synergy",
  "groundbreaking",
  "renowned",
  "stunning",
  "transformative",
  "revolutionize",
];

const PURGED_PATTERNS: readonly { label: string; regex: RegExp }[] = [
  { label: "DVM", regex: /\bDVM\b/i },
  { label: "Dr.", regex: /\bDr\./i },
  { label: "veterinary", regex: /veterinary/i },
  { label: "Amir Systems", regex: /Amir Systems/i },
  { label: "أمير سيستمز", regex: /أمير سيستمز/ },
  { label: "$1,000", regex: /\$1,000/ },
  { label: "$1,500", regex: /\$1,500/ },
  { label: "Founding Cohort", regex: /Founding Cohort/i },
  { label: "72-Hour Historical Audit", regex: /72-Hour Historical Audit/i },
  { label: "Scoped After Audit", regex: /Scoped After Audit/i },
  { label: "Axiomatic", regex: /\bAxiomatic\b/i },
  { label: "Open to Work", regex: /Open to Work/i },
  { label: "Hire Me", regex: /Hire Me/i },
  { label: "Resume", regex: /(?<!\.)\bResume\b/i },
  { label: "#C94B35", regex: /#C94B35/i },
  { label: "#F3F0E8", regex: /#F3F0E8/i },
  { label: "Wispr", regex: /Wispr/i },
  { label: "ويسبر", regex: /ويسبر/ },
  { label: "quota", regex: /\bquota\b/i },
  { label: "كوتا", regex: /كوتا/ },
  { label: "Thndr", regex: /thndr/i },
  { label: "9222", regex: /:9222\b|\b9222\b/ },
  { label: "OmeTV", regex: /ometv/i },
  { label: "camctl", regex: /camctl/i },
  { label: "LiveFaceCam", regex: /livefacecam/i },
  { label: "Messenger", regex: /\bmessenger\b/i },
  { label: "amir-bot", regex: /amir[-_]bot/i },
  { label: "comment_copilot", regex: /comment_copilot/i },
  { label: "warmup_comment", regex: /warmup_comment/i },
  { label: "network_radar", regex: /network_radar/i },
  { label: "sniperctl", regex: /sniperctl/i },
  { label: "Prospect-XRay", regex: /prospect[-_\s]?xray/i },
  { label: "prospect_clipper", regex: /prospect_clipper/i },
  { label: "mena-radar", regex: /mena-radar/i },
  { label: "registry-sniper", regex: /registry-sniper/i },
  { label: "usaspending", regex: /usaspending/i },
  { label: "funded-sniper", regex: /funded-sniper/i },
  { label: "promo-sniper", regex: /promo-sniper/i },
  { label: "cn-relay", regex: /cn-relay/i },
  { label: "PriorityLedger", regex: /priority[-_\s]?ledger/i },
  { label: "100.114.", regex: /100\.114\./ },
  { label: "companion_auth", regex: /companion_auth/i },
];

function walkFiles(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "dist") continue;
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

describe("Instrument 01: CupelX deterministic reducer", () => {
  it("steps freight packet #MAEU992810 from $8,450 -> $8,110 -> $7,548 with GL split", () => {
    const s0 = cupelxReducer("gate", "freight", 0);
    const s1 = cupelxReducer("gate", "freight", 1);
    const s2 = cupelxReducer("gate", "freight", 2);
    const naive = cupelxReducer("naive", "freight", 2);

    expect(s0.netPayableUsd).toBe(8450);
    expect(s1.netPayableUsd).toBe(8110);
    expect(s2.netPayableUsd).toBe(7548);
    expect(s2.heldOrCutUsd).toBe(902);
    expect(s2.glSplit).toEqual({
      grnClearUsd: 5073,
      soldCogsUsd: 1485,
      openInventoryUsd: 990,
    });
    expect(naive.netPayableUsd).toBe(8450);
    expect(naive.glSplit).toBeNull();
  });

  it("holds $48,000 pharma batch on Lot 2604B1 vs CoA 260481 mismatch", () => {
    const gate = cupelxReducer("gate", "pharma", 2);
    const naive = cupelxReducer("naive", "pharma", 2);

    expect(gate.netPayableUsd).toBe(0);
    expect(gate.heldOrCutUsd).toBe(48000);
    expect(gate.pharmaMetrics?.wireHoldUsd).toBe(48000);
    expect(gate.pharmaMetrics?.claimUsd).toBe(8600);
    expect(gate.pharmaMetrics?.mktCelsius).toBe(7.22);
    expect(naive.netPayableUsd).toBe(48000);
  });
});

describe("Instrument 02: Mansoub DEC-03 7-parameter Post-IMF solver", () => {
  it("computes deterministic 5-year trajectory, Skewed-t DaR95, and primary balance sensitivity", () => {
    const base = runMansoubSimulation(MANSOUB_PRESETS.baseline);
    const postImf = runMansoubSimulation(MANSOUB_PRESETS.post_imf);
    const higherPb = runMansoubSimulation({ ...MANSOUB_PRESETS.post_imf, pbDeltaPct: 1.4 });
    const severe = runMansoubSimulation(MANSOUB_PRESETS.severe);

    expect(base.rows).toHaveLength(5);
    expect(base.debtCeilingPct).toBe(69.5);
    expect(base.fy30DebtPct).toBeLessThan(69.5);
    expect(higherPb.fy30DebtPct).toBeLessThan(postImf.fy30DebtPct);
    expect(severe.fy30DebtPct).toBeGreaterThan(postImf.fy30DebtPct);
    expect(severe.fy30Dar95Pct).toBeGreaterThan(severe.fy30DebtPct);
    expect(severe.exceedsCeiling).toBe(true);
    for (const row of postImf.rows) {
      expect(row.debtPctGdp).toBeGreaterThanOrEqual(10);
      expect(row.dar95PctGdp).toBeGreaterThan(row.debtPctGdp);
    }
  });
});

describe("Instrument 03: API-Forensics tamper console", () => {
  it("blocks signature flips, DSML leaks, and token starvation under deterministic gate", () => {
    const clean = evaluateForensicsProbe({
      mode: "gate",
      flipSignatureByte: false,
      injectDsmlLeak: false,
      starveThinkingBudget: false,
    });
    const tampered = evaluateForensicsProbe({
      mode: "gate",
      flipSignatureByte: true,
      injectDsmlLeak: false,
      starveThinkingBudget: false,
    });
    const naive = evaluateForensicsProbe({
      mode: "naive",
      flipSignatureByte: true,
      injectDsmlLeak: true,
      starveThinkingBudget: true,
    });

    expect(clean.statusCode).toBe(200);
    expect(clean.verdict).toBe("VERIFIED_FRONTIER");
    expect(tampered.statusCode).toBe(400);
    expect(tampered.verdict).toBe("BLOCKED_TAMPER_FAIL");
    expect(naive.statusCode).toBe(200);
    expect(naive.verdict).toBe("FALSE_PASS");
  });
});

describe("Instrument 04: AmirFlow code-switch & Windows 11 UIA guard", () => {
  it("aligns mixed Arabic-English speech and refuses password fields", () => {
    const s2 = evaluateAmirFlowStep("gate", 2, "edit_04");
    const pwd = evaluateAmirFlowStep("gate", 2, "pwd_01");
    const naivePwd = evaluateAmirFlowStep("naive", 2, "pwd_01");

    expect(s2.arabicLead).toBe("راجع ال");
    expect(s2.latinTerm1).toBe("latency");
    expect(s2.arabicMid).toBe("قبل ال");
    expect(s2.latinTerm2).toBe("deploy");
    expect(s2.uiaAction).toBe("PASTE_TEXT");
    expect(pwd.uiaAction).toBe("REFUSED_PASSWORD_FIELD");
    expect(naivePwd.uiaAction).toBe("UNSAFE_WRITE");
    expect(AMIRFLOW_METRICS.rustTestsPassed).toBe(31);
  });
});

describe("Unified 10-System Registry & New Bento Evaluators", () => {
  it("exposes 10 unique systems (6 Bento + 4 Index) with complete schematic specs", () => {
    expect(SYSTEMS_REGISTRY).toHaveLength(10);
    expect(BENTO_SYSTEMS).toHaveLength(6);
    expect(INDEX_SYSTEMS).toHaveLength(4);
    const ids = new Set(SYSTEMS_REGISTRY.map((s) => s.id));
    expect(ids.size).toBe(10);
    for (const sys of SYSTEMS_REGISTRY) {
      expect(sys.schematic.nodes).toHaveLength(4);
      expect(sys.schematic.boundary.length).toBeGreaterThan(12);
      expect(sys.specs.length).toBeGreaterThanOrEqual(4);
    }
    for (const idxSys of INDEX_SYSTEMS) {
      const words = idxSys.surfaceBlurb.trim().split(/\s+/).length;
      expect(words).toBeLessThanOrEqual(13);
    }
  });

  it("evaluates Quant Microstructure, Auto-Forge Worktree, and Motion Studio deterministically", () => {
    const pocket = evaluateQuantMicrostructure("pocket", 0.5);
    const veto = evaluateQuantMicrostructure("veto", 0.5);
    expect(pocket.vetoActive).toBe(false);
    expect(veto.vetoActive).toBe(true);
    expect(veto.flowToxicityPct).toBeGreaterThanOrEqual(75);
    expect(QUANT_VERIFIED_METRICS.assetProfiles).toBe(51);

    const verified = evaluateForgeGate("verified");
    const breach = evaluateForgeGate("breach");
    expect(verified.quarantined).toBe(false);
    expect(verified.mainStatus).toBe("Sealed to main");
    expect(breach.quarantined).toBe(true);
    expect(breach.mainStatus).toBe("Main untouched");
    expect(FORGE_VERIFIED_METRICS.rustLoc).toBe(17275);

    const studio = evaluateStudioTimeline(0.5, "cinema");
    expect(studio.frameNumber).toBeGreaterThan(1);
    expect(studio.voiceRulesCount).toBe(STUDIO_VERIFIED_METRICS.voiceRules);
    expect(studio.visualRulesCount).toBe(STUDIO_VERIFIED_METRICS.visualRules);
  });
});

describe("Spring physics helper", () => {
  it("converges smoothly and clamps large frame gaps", () => {
    let state = { value: 8450, velocity: 0, settled: false };
    for (let i = 0; i < 120; i++) {
      state = stepSpring(state, 7548, 0.25);
      if (state.settled) break;
    }
    expect(state.settled).toBe(true);
    expect(state.value).toBe(7548);
  });
});

describe("Edge Markdown negotiation & WebMCP", () => {
  it("serves Markdown with Vary: Accept and Content-Signal when requested", async () => {
    const mdReq = new Request("https://mohamed-amir.pages.dev/", {
      headers: { Accept: "text/markdown, text/html;q=0.8" },
    });
    expect(shouldServeMarkdown(mdReq)).toBe(true);

    const res = await onRequest({
      request: mdReq,
      next: async () => new Response("<html></html>", { headers: { "Content-Type": "text/html" } }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/markdown");
    expect(res.headers.get("Vary")).toContain("Accept");
    expect(res.headers.get("Content-Signal")).toBe(CONTENT_SIGNAL_HEADER);
    const body = await res.text();
    expect(estimateMarkdownTokens(body)).toBeLessThan(2200);
  });

  it("respects wildcard media specificity when text/* outranks text/markdown", () => {
    const req = new Request("https://mohamed-amir.pages.dev/", {
      headers: { Accept: "text/markdown;q=0.5, text/*;q=1" },
    });
    expect(shouldServeMarkdown(req)).toBe(false);
  });

  it("strips link preload header and preserves HTML security headers for browsers", async () => {
    const htmlReq = new Request("https://mohamed-amir.pages.dev/", {
      headers: { Accept: "text/html" },
    });
    const res = await onRequest({
      request: htmlReq,
      next: async () =>
        new Response("<html></html>", {
          headers: {
            "Content-Type": "text/html",
            link: "</images/founder-portrait.webp>; rel=preload; as=image",
          },
        }),
    });
    expect(res.headers.get("link")).toBeNull();
    expect(res.headers.get("Vary")).toContain("Accept");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("registers 2 read-only tools via document.modelContext and cleans up on abort", async () => {
    const registerTool = vi.fn();
    const fakeDoc = {
      modelContext: { registerTool },
    } as unknown as Document;

    const cleanup = registerPortfolioWebMcpTools(fakeDoc);
    expect(registerTool).toHaveBeenCalledTimes(2);
    const firstCall = registerTool.mock.calls[0];
    expect(firstCall?.[0]?.annotations?.readOnlyHint).toBe(true);
    expect(firstCall?.[1]?.signal?.aborted).toBe(false);
    cleanup();
    expect(firstCall?.[1]?.signal?.aborted).toBe(true);
  });
});

describe("Content hygiene, personal identity lock, manifests, and bundle constraints", () => {
  it("contains zero em/en dashes, zero emojis, zero tatweel, zero slop words, and zero purged identity or pricing terms", () => {
    const files = [
      path.join(ROOT, "index.html"),
      path.join(ROOT, "README.md"),
      ...walkFiles(path.join(ROOT, "src"), [".ts", ".tsx", ".css"]),
      ...walkFiles(path.join(ROOT, "public"), [".txt", ".json", ".xml", ".svg"]),
    ];

    const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      expect(text, `em-dash in ${file}`).not.toContain("\u2014");
      expect(text, `en-dash in ${file}`).not.toContain("\u2013");
      expect(text, `tatweel in ${file}`).not.toContain("\u0640");
      expect(emojiRegex.test(text), `emoji in ${file}`).toBe(false);
      expect(text, `navigator.modelContext reference in ${file}`).not.toContain(
        "navigator.modelContext",
      );

      for (const pattern of PURGED_PATTERNS) {
        expect(pattern.regex.test(text), `purged term '${pattern.label}' in ${file}`).toBe(false);
      }

      if (file.endsWith(".tsx") || file.endsWith("markdownMirrors.ts")) {
        const lower = text.toLowerCase();
        for (const slop of BANNED_SLOP_WORDS) {
          const hit = new RegExp(`\\b${slop}\\b`, "i").test(lower);
          expect(hit, `banned slop word '${slop}' in ${file}`).toBe(false);
        }
      }
    }

    const md = renderPortfolioMarkdown(SITE_URL);
    for (const pattern of PURGED_PATTERNS) {
      expect(pattern.regex.test(md), `purged term '${pattern.label}' in markdown mirror`).toBe(
        false,
      );
    }
  });

  it("validates clean public/agents.json and JSON-LD schemaGraph", () => {
    const rawAgents = fs.readFileSync(path.join(ROOT, "public/agents.json"), "utf8");
    const parsed = JSON.parse(rawAgents.replaceAll("__SITE_URL__", SITE_URL)) as Record<
      string,
      unknown
    >;
    expect(parsed["name"]).toBe("Mohamed Amir");
    expect(parsed["role"]).toBe(PRINCIPAL_PROFILE.role);
    expect(parsed["contact"]).toBe("Amir@cupelx.com");
    expect(parsed["formalName"]).toBeUndefined();
    expect(parsed["cupelxPricingGuardrail"]).toBeUndefined();

    const graph = buildSchemaGraph(SITE_URL);
    expect(graph["@graph"]).toHaveLength(12);
    const serialized = JSON.stringify(graph);
    expect(serialized).not.toContain("DVM");
    expect(serialized).not.toContain("Amir Systems");
    expect(serialized).not.toContain("honorificPrefix");

    const dossier = executeGetPrincipalSystemsDossier();
    expect(dossier.systems).toHaveLength(10);
    expect(dossier.flagshipSystems).toHaveLength(6);
    expect(dossier.researchIndex).toHaveLength(4);

    const md = renderPortfolioMarkdown(SITE_URL);
    expect(estimateMarkdownTokens(md)).toBeLessThan(2200);
  });

  it("keeps built client JS gzipped size strictly below 150 KB when dist/ exists", () => {
    const assetsDir = path.join(ROOT, "dist/assets");
    if (!fs.existsSync(assetsDir)) return;
    let totalGz = 0;
    for (const f of fs.readdirSync(assetsDir)) {
      if (!f.endsWith(".js")) continue;
      totalGz += zlib.gzipSync(fs.readFileSync(path.join(assetsDir, f)), { level: 9 }).length;
    }
    expect(totalGz).toBeLessThan(153600);
  });

  it("enforces media-src CSP, Cloudflare static route exclusions, portrait favicons, self-hosted Fraunces, 60fps cinema assets, elastic kashida, and watchmaker foley", () => {
    const headersTxt = fs.readFileSync(path.join(ROOT, "public/_headers"), "utf8");
    const secHeadersTs = fs.readFileSync(path.join(ROOT, "functions/_security-headers.ts"), "utf8");
    const routesJson = JSON.parse(
      fs.readFileSync(path.join(ROOT, "public/_routes.json"), "utf8"),
    ) as { exclude?: string[] };
    const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

    expect(headersTxt).toContain("media-src 'self'");
    expect(secHeadersTs).toContain("media-src 'self'");
    expect(routesJson.exclude).toContain("/media/*");
    expect(routesJson.exclude).toContain("/fonts/*");
    expect(routesJson.exclude).toContain("/favicon*");
    expect(routesJson.exclude).toContain("/apple-touch-icon*");

    for (const fav of [
      "favicon.ico",
      "favicon-64.png",
      "apple-touch-icon.png",
      "favicon.svg",
    ]) {
      const fp = path.join(ROOT, "public", fav);
      expect(fs.existsSync(fp), `missing favicon ${fav}`).toBe(true);
      expect(fs.statSync(fp).size).toBeGreaterThan(200);
      expect(indexHtml).toContain(`/${fav}?v=20261217c`);
    }
    const favSvg = fs.readFileSync(path.join(ROOT, "public/favicon.svg"), "utf8");
    expect(favSvg).not.toContain("M16");
    expect(favSvg).not.toContain("<text");

    for (const fontFile of [
      "cupelx-fraunces-italic-latin.woff2",
      "cupelx-fraunces-italic-latin-ext.woff2",
      "cupelx-fraunces-normal-latin.woff2",
    ]) {
      const fp = path.join(ROOT, "public/fonts", fontFile);
      expect(fs.existsSync(fp), `missing font ${fontFile}`).toBe(true);
      expect(fs.statSync(fp).size).toBeGreaterThan(1000);
    }

    const videoPath = path.join(ROOT, "public/media/cupelx-cinema-loop.mp4");
    const posterPath = path.join(ROOT, "public/media/cupelx-cinema-poster.webp");
    expect(fs.existsSync(videoPath)).toBe(true);
    expect(fs.existsSync(posterPath)).toBe(true);
    expect(fs.statSync(videoPath).size).toBeLessThanOrEqual(1_677_721);

    const kashida = buildKashidaWordParts();
    expect(kashida.word).toBe("بيان");
    expect(kashida.rightSegment).toContain("\u200D");
    expect(kashida.leftSegment).toContain("\u200D");
    expect(kashida.rightSegment).not.toContain("\u0640");
    expect(kashida.leftSegment).not.toContain("\u0640");

    for (const kind of ["switch", "detent", "harmonic", "seal"] as const) {
      expect(() => playMechanicalTick(kind, true)).not.toThrow();
    }
  });
});
