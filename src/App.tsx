import { useCallback, useEffect, useMemo, useState } from "react";
import { CommandPalette } from "./components/CommandPalette";
import { DitherHeroCanvas } from "./components/DitherHeroCanvas";
import { FloatingDock } from "./components/FloatingDock";
import {
  IconArrowUpRight,
  IconCodeFile,
  IconCopy,
  IconMoon,
  IconSun,
  PersonalCoordinateMark,
} from "./components/Icons";
import { InstrumentAmirFlow } from "./components/InstrumentAmirFlow";
import { InstrumentCupelX } from "./components/InstrumentCupelX";
import { InstrumentForensics } from "./components/InstrumentForensics";
import { InstrumentMansoub } from "./components/InstrumentMansoub";
import { SpringSegmentedControl } from "./components/SpringSegmentedControl";
import { playMechanicalTick } from "./lib/audioFoley";
import { estimateMarkdownTokens, renderPortfolioMarkdown } from "./lib/markdownMirrors";
import { CONDUCTOR_PIPELINE, PRINCIPAL_PROFILE, SITE_URL } from "./lib/siteConfig";
import { registerPortfolioWebMcpTools } from "./lib/webmcp";

declare const __BUILD_COMMIT__: string;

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

function formatCairoClock(): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Cairo",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(new Date());
  } catch {
    return "12:00:00";
  }
}

export function App() {
  const [theme, setTheme] = useState<"light" | "dark">(resolveInitialTheme);
  const [viewMode, setViewMode] = useState<"human" | "markdown">("human");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState("");
  const [activePipelineStep, setActivePipelineStep] = useState<string | null>(null);
  const [activeInstrument, setActiveInstrument] = useState("instrument-01");
  const [cairoTime, setCairoTime] = useState<string>(() => formatCairoClock());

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
    const timer = window.setInterval(() => {
      setCairoTime(formatCairoClock());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (viewMode !== "human" || typeof IntersectionObserver === "undefined") return;
    const ids = ["instrument-01", "instrument-02", "instrument-03", "instrument-04"];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveInstrument(entry.target.id);
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [viewMode]);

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
      setActiveInstrument(id);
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
  const activeStageObj = CONDUCTOR_PIPELINE.find((s) => s.step === activePipelineStep);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Continuous 1px Swiss Blueprint Spine */}
      <div className="mx-auto min-h-screen max-w-[920px] border-x border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        {/* Slim Telemetry Header */}
        <header className="spine-crosshair border-b border-[var(--border-hairline)] px-4 py-2.5 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <PersonalCoordinateMark />
              <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
                <span data-numeric-readout="true" className="tabular-nums text-[var(--ink-primary)]">
                  Cairo · EET {cairoTime}
                </span>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  /
                </span>
                <span data-numeric-readout="true" className="tabular-nums">
                  {commitStamp}
                </span>
                <span aria-hidden="true" className="hidden text-[var(--border-strong)] sm:inline">
                  /
                </span>
                <span data-numeric-readout="true" className="hidden tabular-nums sm:inline">
                  0.2 ms solve
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <SpringSegmentedControl
                size="sm"
                ariaLabel="Page representation switch"
                value={viewMode}
                options={[
                  { value: "human", label: "Interactive Lab" },
                  { value: "markdown", label: "Agent .md" },
                ]}
                onChange={(next) => {
                  playMechanicalTick(next === "markdown" ? "snap" : "click", soundEnabled);
                  setViewMode(next);
                }}
              />
              <button
                type="button"
                onClick={() => {
                  playMechanicalTick("click", soundEnabled);
                  handleToggleTheme();
                }}
                aria-label={theme === "dark" ? "Switch to Light mode" : "Switch to Dark mode"}
                title={theme === "dark" ? "Light mode" : "Dark mode"}
                className="spring-btn inline-flex h-[38px] w-[38px] items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
              >
                {theme === "dark" ? (
                  <IconSun className="h-4 w-4" />
                ) : (
                  <IconMoon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Compact Intimate Hero Masthead */}
        <section
          aria-labelledby="hero-title"
          className="spine-crosshair relative overflow-hidden border-b border-[var(--border-hairline)] px-4 py-6 sm:px-8 sm:py-7"
        >
          <DitherHeroCanvas theme={theme} />

          <div className="relative z-10">
            <div className="flex items-center gap-4">
              <div className="h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[14px] border border-[var(--border-strong)] bg-[var(--bg-well)] p-[2px]">
                <img
                  src="/images/founder-portrait.webp"
                  alt="Mohamed Amir"
                  width={68}
                  height={68}
                  className="h-full w-full rounded-[11px] object-cover object-[50%_20%]"
                />
              </div>

              <div className="min-w-0">
                <h1
                  id="hero-title"
                  className="m-0 text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[30px] sm:leading-tight"
                >
                  {PRINCIPAL_PROFILE.name}
                </h1>
                <div className="mt-1 font-mono text-xs text-[var(--ink-secondary)]">
                  {PRINCIPAL_PROFILE.role} · {PRINCIPAL_PROFILE.location}
                </div>
              </div>
            </div>

            <p className="mt-4 mb-0 max-w-[64ch] text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-[15px]">
              Pairing language and vision models with deterministic solvers, cryptographic
              verifiers, and native desktop engines.
            </p>

            {/* Single-Line Verification Trace Bar */}
            <div className="mt-4">
              <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 p-1">
                {CONDUCTOR_PIPELINE.map((stage, idx) => {
                  const selected = activePipelineStep === stage.step;
                  return (
                    <div key={stage.step} className="inline-flex items-center">
                      <button
                        type="button"
                        aria-expanded={selected}
                        onClick={() => {
                          playMechanicalTick("click", soundEnabled);
                          setActivePipelineStep((cur) => (cur === stage.step ? null : stage.step));
                        }}
                        className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-[6px] px-2 py-1 font-mono text-[11px] transition-colors duration-150 ${
                          selected
                            ? "bg-[var(--control-active-bg)] font-semibold text-[var(--control-active-ink)]"
                            : "text-[var(--ink-secondary)] hover:bg-[var(--bg-well)] hover:text-[var(--ink-primary)]"
                        }`}
                      >
                        <span className="opacity-65">{stage.step}</span>
                        <span>{stage.label}</span>
                      </button>
                      {idx < CONDUCTOR_PIPELINE.length - 1 ? (
                        <span
                          aria-hidden="true"
                          className="px-0.5 font-mono text-[10px] text-[var(--border-strong)]"
                        >
                          -&gt;
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {activeStageObj ? (
                <div className="mt-2 rounded-[7px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3 py-2 font-mono text-[11px] text-[var(--ink-secondary)]">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    {activeStageObj.step} {activeStageObj.label}:
                  </span>{" "}
                  {activeStageObj.detail}
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {/* Main Spine Viewport: Either Agent Markdown View or 4 Direct-Manipulation Stages */}
        <main>
          {viewMode === "markdown" ? (
            <section
              aria-label="Agent Markdown representation"
              className="spine-crosshair border-b border-[var(--border-hairline)] px-4 py-6 sm:px-8 sm:py-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
                <div>
                  <div
                    data-numeric-readout="true"
                    className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-primary)] tabular-nums"
                  >
                    Edge Markdown Representation ({markdownTokens} tokens)
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-[var(--ink-secondary)]">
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
                    className="spring-btn inline-flex min-h-[36px] items-center gap-2 rounded-[8px] bg-[var(--control-active-bg)] px-3.5 py-1.5 font-mono text-xs font-medium text-[var(--control-active-ink)]"
                  >
                    <IconCopy className="h-3.5 w-3.5" />
                    <span>Copy Markdown</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playMechanicalTick("click", soundEnabled);
                      setViewMode("human");
                    }}
                    className="spring-btn inline-flex min-h-[36px] items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3.5 py-1.5 font-mono text-xs font-medium text-[var(--ink-primary)]"
                  >
                    <IconCodeFile className="h-3.5 w-3.5" />
                    <span>Interactive Lab</span>
                  </button>
                </div>
              </div>
              <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 font-mono text-xs leading-relaxed text-[var(--ink-primary)]">
                {markdownContent}
              </pre>
            </section>
          ) : (
            <div>
              <InstrumentCupelX soundEnabled={soundEnabled} />
              <InstrumentMansoub soundEnabled={soundEnabled} theme={theme} />
              <InstrumentForensics soundEnabled={soundEnabled} />
              <InstrumentAmirFlow soundEnabled={soundEnabled} />
            </div>
          )}
        </main>

        {/* Quiet Single-Line Personal Colophon */}
        <footer className="px-4 pt-6 pb-24 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-secondary)]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="font-semibold text-[var(--ink-primary)]">
                {PRINCIPAL_PROFILE.name}
              </span>
              <a
                href={PRINCIPAL_PROFILE.cupelxUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-secondary)] no-underline hover:text-[var(--ink-primary)]"
              >
                <span>CupelX</span>
                <IconArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href={PRINCIPAL_PROFILE.mansoubLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-secondary)] no-underline hover:text-[var(--ink-primary)]"
              >
                <span>Mansoub</span>
                <IconArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href={PRINCIPAL_PROFILE.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-secondary)] no-underline hover:text-[var(--ink-primary)]"
              >
                <span>GitHub</span>
                <IconArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href={PRINCIPAL_PROFILE.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-secondary)] no-underline hover:text-[var(--ink-primary)]"
              >
                <span>LinkedIn</span>
                <IconArrowUpRight className="h-3 w-3" />
              </a>
              <button
                type="button"
                onClick={() => {
                  playMechanicalTick("snap", soundEnabled);
                  void handleCopyText(PRINCIPAL_PROFILE.email, "email");
                }}
                className="inline-flex items-center gap-1 rounded-[5px] font-mono text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <span>{PRINCIPAL_PROFILE.email}</span>
                <IconCopy className="h-3 w-3" />
              </button>
            </div>

            <div className="flex items-center gap-3 font-mono text-[11px]">
              {copiedNotice ? (
                <span className="text-[var(--ink-primary)]">{copiedNotice}</span>
              ) : (
                <>
                  <a
                    href="/llms.txt"
                    className="text-[var(--ink-secondary)] no-underline hover:text-[var(--ink-primary)]"
                  >
                    /llms.txt
                  </a>
                  <a
                    href="/agents.json"
                    className="text-[var(--ink-secondary)] no-underline hover:text-[var(--ink-primary)]"
                  >
                    /agents.json
                  </a>
                  <span data-numeric-readout="true" className="tabular-nums text-[var(--ink-tertiary)]">
                    {commitStamp}
                  </span>
                </>
              )}
            </div>
          </div>
        </footer>
      </div>

      <FloatingDock
        theme={theme}
        viewMode={viewMode}
        soundEnabled={soundEnabled}
        activeInstrument={activeInstrument}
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
