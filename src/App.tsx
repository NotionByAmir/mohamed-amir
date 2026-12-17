import { useCallback, useEffect, useMemo, useState } from "react";
import { CommandPalette } from "./components/CommandPalette";
import { DitherHeroCanvas } from "./components/DitherHeroCanvas";
import { FloatingDock } from "./components/FloatingDock";
import {
  CupelXMonogramBadge,
  IconArrowRight,
  IconArrowUpRight,
  IconCodeFile,
  IconCopy,
  IconMoon,
  IconSun,
} from "./components/Icons";
import { InstrumentAmirFlow } from "./components/InstrumentAmirFlow";
import { InstrumentCupelX } from "./components/InstrumentCupelX";
import { InstrumentForensics } from "./components/InstrumentForensics";
import { InstrumentMansoub } from "./components/InstrumentMansoub";
import { playMechanicalTick } from "./lib/audioFoley";
import { estimateMarkdownTokens, renderPortfolioMarkdown } from "./lib/markdownMirrors";
import {
  CONDUCTOR_PIPELINE,
  CUPELX_OFFER,
  PRINCIPAL_PROFILE,
  SITE_URL,
  SUPPORTED_ERPS,
} from "./lib/siteConfig";
import { registerPortfolioWebMcpTools } from "./lib/webmcp";

declare const __BUILD_COMMIT__: string;
declare const __BUILD_DATE__: string;

function resolveInitialTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  try {
    const param = new URLSearchParams(window.location.search).get("theme");
    if (param === "dark" || param === "light") return param;
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") return attr;
  } catch {
    // Ignore storage/URL restrictions cleanly.
  }
  return "light";
}

export function App() {
  const [theme, setTheme] = useState<"light" | "dark">(resolveInitialTheme);
  const [viewMode, setViewMode] = useState<"human" | "markdown">("human");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState("");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      window.localStorage.setItem("amir_portfolio_theme", theme);
    } catch {
      // Ignore storage denial.
    }
  }, [theme]);

  useEffect(() => {
    return registerPortfolioWebMcpTools();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const markdownContent = useMemo(() => renderPortfolioMarkdown(SITE_URL), []);
  const markdownTokens = useMemo(() => estimateMarkdownTokens(markdownContent), [markdownContent]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const handleToggleViewMode = useCallback(() => {
    setViewMode((prev) => (prev === "human" ? "markdown" : "human"));
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        playMechanicalTick("snap", true);
      }
      return next;
    });
  }, []);

  const handleCopyText = useCallback(async (text: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedNotice(`Copied ${label}`);
      window.setTimeout(() => setCopiedNotice(""), 2400);
    } catch {
      setCopiedNotice(`${label}: ${text}`);
      window.setTimeout(() => setCopiedNotice(""), 3200);
    }
  }, []);

  const handleJumpInstrument = useCallback(
    (id: string) => {
      if (viewMode === "markdown") {
        setViewMode("human");
        window.setTimeout(() => {
          document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
        }, 40);
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }
    },
    [viewMode],
  );

  const commitStamp = typeof __BUILD_COMMIT__ !== "undefined" ? __BUILD_COMMIT__ : "main";
  const dateStamp = typeof __BUILD_DATE__ !== "undefined" ? __BUILD_DATE__ : "2026-12-17";

  return (
    <div className="min-h-screen pb-28">
      {/* Top Utility Telemetry Bar */}
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto grid max-w-[1160px] grid-cols-1 gap-3 px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:px-8">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
            <CupelXMonogramBadge />
            <div className="min-w-0">
              <div className="font-mono text-xs font-bold tracking-[0.14em] text-[var(--ink-primary)]">
                MOHAMED AMIR
              </div>
              <div className="truncate font-mono text-[11px] text-[var(--ink-secondary)]">
                Build {commitStamp} | {dateStamp} | Cairo, EG
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* [Human UI | Agent .md] Viewport Switch */}
            <div
              role="group"
              aria-label="Page representation switch"
              className="grid grid-cols-2 gap-1 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-1"
            >
              <button
                type="button"
                aria-pressed={viewMode === "human"}
                onClick={() => {
                  playMechanicalTick("click", soundEnabled);
                  setViewMode("human");
                }}
                className={`min-h-[36px] rounded-[6px] px-3 font-mono text-xs font-medium ${
                  viewMode === "human"
                    ? "bg-[#17201F] text-[#F2EEE3]"
                    : "text-[var(--ink-secondary)]"
                }`}
              >
                Human UI
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "markdown"}
                onClick={() => {
                  playMechanicalTick("snap", soundEnabled);
                  setViewMode("markdown");
                }}
                className={`min-h-[36px] rounded-[6px] px-3 font-mono text-xs font-medium ${
                  viewMode === "markdown"
                    ? "bg-[#C94B35] text-[#FAF8F3]"
                    : "text-[var(--ink-secondary)]"
                }`}
              >
                Agent .md
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                playMechanicalTick("click", soundEnabled);
                handleToggleTheme();
              }}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="spring-btn inline-flex min-h-[38px] items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3 font-mono text-xs font-medium text-[var(--ink-primary)]"
            >
              {theme === "dark" ? <IconSun /> : <IconMoon />}
              <span>{theme === "dark" ? "Ivory" : "Obsidian"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] space-y-6 px-4 pt-6 md:px-8 md:pt-8">
        {/* Hero Masthead */}
        <section
          aria-labelledby="hero-title"
          className="crop-frame rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:p-7"
        >
          <span className="crop-mark crop-tl" aria-hidden="true" />
          <span className="crop-mark crop-tr" aria-hidden="true" />
          <span className="crop-mark crop-bl" aria-hidden="true" />
          <span className="crop-mark crop-br" aria-hidden="true" />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="min-w-0 space-y-4 lg:col-span-8">
              <div className="inline-block rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3 py-1.5 font-mono text-xs text-[var(--accent-brass-text)]">
                Dr. Mohamed Amir, DVM | Principal Applied AI &amp; Deterministic Systems Architect
              </div>

              <h1
                id="hero-title"
                className="font-display m-0 text-3xl leading-[1.15] tracking-tight text-[var(--ink-primary)] md:text-5xl"
              >
                Models propose structure. Deterministic code owns{" "}
                <em className="italic text-[#C94B35]">money, physics, and state</em>.
              </h1>

              <p className="m-0 max-w-[65ch] text-sm leading-relaxed text-[var(--ink-secondary)] md:text-base">
                Trained in veterinary medicine (DVM) and systems engineering in Cairo, I build
                verifiable software where language models read messy reality while typed solvers,
                ledger rules, and protocol tests enforce hard refusal boundaries. Test four live
                instruments below.
              </p>

              {/* 3 Concrete Telemetry Chips */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-3">
                  <div className="font-mono text-[11px] text-[var(--ink-secondary)]">
                    CupelX Freight Gate
                  </div>
                  <div className="font-mono text-base font-bold tabular-nums text-[var(--ink-primary)]">
                    $8,450 -&gt; $7,548
                  </div>
                </div>
                <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-3">
                  <div className="font-mono text-[11px] text-[var(--ink-secondary)]">
                    Mansoub DEC-03 Solver
                  </div>
                  <div className="font-mono text-base font-bold tabular-nums text-[var(--ink-primary)]">
                    5.6 ms | 54 Docs
                  </div>
                </div>
                <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-3">
                  <div className="font-mono text-[11px] text-[var(--ink-secondary)]">
                    AmirFlow Rust Binary
                  </div>
                  <div className="font-mono text-base font-bold tabular-nums text-[var(--ink-primary)]">
                    3.5 MB | 10 ms Align
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    playMechanicalTick("snap", soundEnabled);
                    handleJumpInstrument("instrument-01");
                  }}
                  className="spring-btn inline-flex min-h-[44px] items-center gap-2 rounded-[8px] bg-[#C94B35] px-4 py-2.5 text-xs font-semibold text-[#FAF8F3]"
                >
                  <span>Inspect 4 live instruments</span>
                  <IconArrowRight />
                </button>
                <a
                  href={PRINCIPAL_PROFILE.cupelxDiagnosticUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="spring-btn inline-flex min-h-[44px] items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)] no-underline"
                >
                  <span>Open CupelX 72-hour audit</span>
                  <IconArrowUpRight />
                </a>
              </div>
            </div>

            {/* Founder Portrait + Bayer Optical Dither Field */}
            <div className="min-w-0 space-y-3 lg:col-span-4">
              <div className="rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-1.5">
                <img
                  src="/images/founder-portrait.webp"
                  alt="Dr. Mohamed Amir, DVM"
                  width={480}
                  height={600}
                  className="block h-auto w-full rounded-[8px] border border-[var(--border-hairline)] object-cover"
                />
              </div>
              <DitherHeroCanvas theme={theme} />
            </div>
          </div>
        </section>

        {/* Book-Cloth Vault Principal AI Conductor Strip */}
        <section
          aria-label="Principal AI Conductor verification pipeline"
          className="rounded-[8px] border border-[rgba(242,238,227,0.16)] bg-[#17201F] p-5 text-[#F2EEE3]"
        >
          <div className="grid grid-cols-1 gap-2 border-b border-[rgba(242,238,227,0.16)] pb-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="font-mono text-xs uppercase tracking-widest text-[#B8A56A]">
              Principal AI Conductor Verification Pipeline
            </div>
            <div className="font-mono text-xs text-[#B0B8B5]">
              Zero-LLM-Math | Independent Diff Critic
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {CONDUCTOR_PIPELINE.map((stage) => (
              <div
                key={stage.step}
                className="rounded-[8px] border border-[rgba(242,238,227,0.16)] bg-[#1C2726] p-3"
              >
                <div className="font-mono text-[11px] font-bold text-[#F0715B]">
                  {stage.step} {stage.label}
                </div>
                <p className="mt-1.5 mb-0 text-xs leading-snug text-[#B0B8B5]">
                  {stage.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Main Viewport: Either Agent Markdown View or 4 Playable Instruments */}
        {viewMode === "markdown" ? (
          <section
            aria-label="Agent Markdown representation"
            className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:p-6"
          >
            <div className="grid grid-cols-1 gap-3 border-b border-[var(--border-hairline)] pb-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div>
                <div className="font-mono text-xs uppercase tracking-wider text-[var(--accent-brass-text)]">
                  Edge Markdown Representation ({markdownTokens} tokens)
                </div>
                <div className="mt-1 font-mono text-xs text-[var(--ink-secondary)]">
                  curl -H &quot;Accept: text/markdown&quot; {SITE_URL}/
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playMechanicalTick("snap", soundEnabled);
                    void handleCopyText(markdownContent, "Markdown dossier");
                  }}
                  className="spring-btn inline-flex min-h-[40px] items-center gap-2 rounded-[8px] bg-[#C94B35] px-3.5 py-2 font-mono text-xs font-semibold text-[#FAF8F3]"
                >
                  <IconCopy />
                  <span>Copy Markdown</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playMechanicalTick("click", soundEnabled);
                    setViewMode("human");
                  }}
                  className="spring-btn inline-flex min-h-[40px] items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3.5 py-2 font-mono text-xs font-medium text-[var(--ink-primary)]"
                >
                  <IconCodeFile />
                  <span>Return to Human UI</span>
                </button>
              </div>
            </div>
            <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-4 font-mono text-xs leading-relaxed text-[var(--ink-primary)]">
              {markdownContent}
            </pre>
          </section>
        ) : (
          <div className="space-y-6">
            <InstrumentCupelX soundEnabled={soundEnabled} />
            <InstrumentMansoub soundEnabled={soundEnabled} theme={theme} />
            <InstrumentForensics soundEnabled={soundEnabled} />
            <InstrumentAmirFlow soundEnabled={soundEnabled} />
          </div>
        )}

        {/* Two-Door Footer & Amir Systems Colophon */}
        <footer className="crop-frame rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:p-6">
          <span className="crop-mark crop-tl" aria-hidden="true" />
          <span className="crop-mark crop-tr" aria-hidden="true" />
          <span className="crop-mark crop-bl" aria-hidden="true" />
          <span className="crop-mark crop-br" aria-hidden="true" />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Door 1: CupelX 72-Hour Historical Audit */}
            <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-4">
              <div className="font-mono text-xs uppercase tracking-wider text-[#C94B35]">
                Door 01 | CupelX Historical Audit
              </div>
              <h2 className="font-display mt-1 mb-0 text-xl text-[var(--ink-primary)]">
                ${CUPELX_OFFER.step1.foundingCohortPriceUsd.toLocaleString()} Founding / $
                {CUPELX_OFFER.step1.standardAuditPriceUsd.toLocaleString()} Standard (72h Audit)
              </h2>
              <p className="mt-2 mb-0 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Audit {CUPELX_OFFER.step1.packetCount} closed freight or pharmaceutical packets from
                the last {CUPELX_OFFER.step1.historyDays} days with zero ERP credentials. 100%
                credited toward Step 2 ({CUPELX_OFFER.step2.pricingLabel}) within{" "}
                {CUPELX_OFFER.step1.creditWindowDays} days, or{" "}
                {CUPELX_OFFER.step1.refundGuaranteeCopy} Supported ERPs:{" "}
                {SUPPORTED_ERPS.join(", ")}. Step 3 ({CUPELX_OFFER.step3.name}):{" "}
                {CUPELX_OFFER.step3.pricingLabel}.
              </p>
              <div className="mt-3">
                <a
                  href={PRINCIPAL_PROFILE.cupelxDiagnosticUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="spring-btn inline-flex min-h-[40px] items-center gap-2 rounded-[8px] bg-[#C94B35] px-4 py-2 text-xs font-semibold text-[#FAF8F3] no-underline"
                >
                  <span>Book 72-hour packet audit</span>
                  <IconArrowUpRight />
                </a>
              </div>
            </div>

            {/* Door 2: Direct Principal Contact */}
            <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-4">
              <div className="font-mono text-xs uppercase tracking-wider text-[var(--accent-brass-text)]">
                Door 02 | Direct Principal Contact
              </div>
              <h2 className="font-display mt-1 mb-0 text-xl text-[var(--ink-primary)]">
                {PRINCIPAL_PROFILE.formalName}
              </h2>
              <p className="mt-2 mb-0 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Direct engineering inquiries, technical architecture reviews, and agent
                integration notes. Machine discovery files are live at{" "}
                <a
                  href="/llms.txt"
                  className="font-mono text-[var(--ink-primary)] underline"
                >
                  /llms.txt
                </a>{" "}
                and{" "}
                <a
                  href="/agents.json"
                  className="font-mono text-[var(--ink-primary)] underline"
                >
                  /agents.json
                </a>
                .
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playMechanicalTick("snap", soundEnabled);
                    void handleCopyText(PRINCIPAL_PROFILE.email, "email");
                  }}
                  className="spring-btn inline-flex min-h-[40px] items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-xs font-medium text-[var(--ink-primary)]"
                >
                  <IconCopy />
                  <span>Copy {PRINCIPAL_PROFILE.email}</span>
                </button>
                <a
                  href={PRINCIPAL_PROFILE.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="spring-btn inline-flex min-h-[40px] items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-xs font-medium text-[var(--ink-primary)] no-underline"
                >
                  <span>LinkedIn</span>
                  <IconArrowUpRight />
                </a>
                <a
                  href={PRINCIPAL_PROFILE.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="spring-btn inline-flex min-h-[40px] items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-xs font-medium text-[var(--ink-primary)] no-underline"
                >
                  <span>GitHub</span>
                  <IconArrowUpRight />
                </a>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--ink-secondary)] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div>
              {PRINCIPAL_PROFILE.colophonEn} (
              <span dir="rtl" lang="ar" className="font-arabic">
                {PRINCIPAL_PROFILE.colophonAr}
              </span>
              )
            </div>
            <div className="font-mono text-[11px]">
              {copiedNotice ? copiedNotice : `Site URL: ${SITE_URL}`}
            </div>
          </div>
        </footer>
      </main>

      <FloatingDock
        theme={theme}
        viewMode={viewMode}
        soundEnabled={soundEnabled}
        onToggleTheme={handleToggleTheme}
        onToggleViewMode={handleToggleViewMode}
        onToggleSound={handleToggleSound}
        onOpenPalette={() => setPaletteOpen(true)}
        onJumpInstrument={handleJumpInstrument}
      />

      <CommandPalette
        open={paletteOpen}
        theme={theme}
        viewMode={viewMode}
        soundEnabled={soundEnabled}
        onClose={() => setPaletteOpen(false)}
        onJumpInstrument={handleJumpInstrument}
        onToggleTheme={handleToggleTheme}
        onToggleViewMode={handleToggleViewMode}
        onToggleSound={handleToggleSound}
        onCopyEmail={() => void handleCopyText(PRINCIPAL_PROFILE.email, "email")}
      />
    </div>
  );
}
