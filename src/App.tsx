import { useCallback, useEffect, useMemo, useState } from "react";
import { CommandPalette } from "./components/CommandPalette";
import { CraftExplorations } from "./components/CraftExplorations";
import { EngineeringSheet, type SheetProjectId } from "./components/EngineeringSheet";
import { FloatingDock } from "./components/FloatingDock";
import {
  IconArrowUpRight,
  IconCodeFile,
  IconCommand,
  IconCopy,
  IconMoon,
  IconSun,
  IconVolumeOff,
  IconVolumeOn,
  PersonalCoordinateMark,
} from "./components/Icons";
import { InstrumentAmirFlow } from "./components/InstrumentAmirFlow";
import { InstrumentCupelX } from "./components/InstrumentCupelX";
import { InstrumentForensics } from "./components/InstrumentForensics";
import { InstrumentMansoub } from "./components/InstrumentMansoub";
import { playMechanicalTick } from "./lib/audioFoley";
import { estimateMarkdownTokens, renderPortfolioMarkdown } from "./lib/markdownMirrors";
import { PRINCIPAL_PROFILE, SITE_URL } from "./lib/siteConfig";
import { registerPortfolioWebMcpTools } from "./lib/webmcp";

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
  const [activeSheet, setActiveSheet] = useState<SheetProjectId | null>(null);
  const [copiedNotice, setCopiedNotice] = useState("");
  const [activeSection, setActiveSection] = useState("work-cupelx");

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
    if (viewMode !== "human" || typeof IntersectionObserver === "undefined") return;
    const ids = ["work-cupelx", "work-mansoub", "work-forensics", "work-amirflow"];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: "-30% 0px -45% 0px", threshold: 0.05 },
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
    setActiveSheet(null);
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

  const handleJumpSection = useCallback(
    (id: string) => {
      setActiveSection(id);
      setActiveSheet(null);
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

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <div className="mx-auto max-w-[1040px] px-4 sm:px-8">
        {/* Quiet Minimal Top Bar */}
        <header className="flex items-center justify-between gap-4 pt-4 pb-2">
          <div className="flex items-center gap-3">
            <PersonalCoordinateMark />
            <span className="font-mono text-xs text-[var(--ink-secondary)]">Cairo</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? "Mute tactile clicks" : "Enable tactile clicks"}
              title={soundEnabled ? "Sound on" : "Sound off"}
              className="spring-btn inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              {soundEnabled ? (
                <IconVolumeOn className="h-4 w-4" />
              ) : (
                <IconVolumeOff className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playMechanicalTick("click", soundEnabled);
                handleToggleTheme();
              }}
              aria-label={theme === "dark" ? "Switch to Light mode" : "Switch to Dark mode"}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
              className="spring-btn inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
            >
              {theme === "dark" ? (
                <IconSun className="h-4 w-4" />
              ) : (
                <IconMoon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playMechanicalTick("click", soundEnabled);
                setPaletteOpen(true);
              }}
              aria-label="Open command palette (Ctrl+K)"
              className="spring-btn inline-flex h-[38px] items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 font-mono text-xs text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
            >
              <IconCommand className="h-3.5 w-3.5" />
              <span>K</span>
            </button>
          </div>
        </header>

        {/* Human Sculptural Masthead & Now Pulse */}
        <section aria-labelledby="hero-title" className="pt-4 pb-6 sm:pt-5 sm:pb-7">
          <div className="flex items-center gap-3.5">
            <div className="h-[60px] w-[60px] shrink-0 overflow-hidden rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] p-[2px] shadow-xs">
              <img
                src="/images/founder-portrait.webp"
                alt="Mohamed Amir"
                width={60}
                height={60}
                className="h-full w-full rounded-full object-cover object-[50%_20%]"
              />
            </div>

            <div>
              <h1
                id="hero-title"
                className="m-0 text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[22px]"
              >
                {PRINCIPAL_PROFILE.name}
              </h1>
              <div className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                {PRINCIPAL_PROFILE.role} · Cairo
              </div>
            </div>
          </div>

          <p className="mt-4 mb-0 max-w-[24ch] text-[26px] font-semibold leading-[1.14] tracking-[-0.025em] text-[var(--ink-primary)] sm:text-[36px]">
            Software shaped with{" "}
            <span className="font-display italic font-semibold">editorial clarity</span> and
            calm mechanics.
          </p>

          <p
            data-intro-copy="true"
            className="mt-2.5 mb-0 max-w-[54ch] text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-[15px]"
          >
            Now in Cairo: building trade audit tools at CupelX, sovereign fiscal models, and
            quiet native voice tools.
          </p>
        </section>

        {/* Main Gallery Canvas or Edge Markdown View */}
        <main>
          {viewMode === "markdown" ? (
            <section
              aria-label="Agent Markdown representation"
              className="gallery-card rounded-[22px] p-5 sm:p-7"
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
                    className="spring-btn inline-flex min-h-[38px] items-center gap-2 rounded-full bg-[var(--control-active-bg)] px-4 font-mono text-xs font-medium text-[var(--control-active-ink)]"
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
                    className="spring-btn inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-well)] px-4 font-mono text-xs font-medium text-[var(--ink-primary)]"
                  >
                    <IconCodeFile className="h-3.5 w-3.5" />
                    <span>Back to Gallery</span>
                  </button>
                </div>
              </div>
              <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 font-mono text-xs leading-relaxed text-[var(--ink-primary)]">
                {markdownContent}
              </pre>
            </section>
          ) : (
            <>
              <section aria-labelledby="work-heading">
                <div className="mb-4 flex items-baseline justify-between gap-4">
                  <h2
                    id="work-heading"
                    className="m-0 text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
                  >
                    Selected{" "}
                    <span className="font-display italic font-semibold">Work</span>
                  </h2>
                  <span className="font-mono text-xs text-[var(--ink-secondary)]">
                    Four interactive pieces
                  </span>
                </div>

                {/* Asymmetric Checkerboard Bento (7/5 then 5/7) */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                  <div className="md:col-span-7 flex">
                    <div className="w-full flex [&>article]:w-full">
                      <InstrumentCupelX
                        soundEnabled={soundEnabled}
                        onOpenNotes={() => setActiveSheet("cupelx")}
                      />
                    </div>
                  </div>
                  <div className="md:col-span-5 flex">
                    <div className="w-full flex [&>article]:w-full">
                      <InstrumentMansoub
                        soundEnabled={soundEnabled}
                        theme={theme}
                        onOpenNotes={() => setActiveSheet("mansoub")}
                      />
                    </div>
                  </div>
                  <div className="md:col-span-5 flex">
                    <div className="w-full flex [&>article]:w-full">
                      <InstrumentForensics
                        soundEnabled={soundEnabled}
                        onOpenNotes={() => setActiveSheet("forensics")}
                      />
                    </div>
                  </div>
                  <div className="md:col-span-7 flex">
                    <div className="w-full flex [&>article]:w-full">
                      <InstrumentAmirFlow
                        soundEnabled={soundEnabled}
                        onOpenNotes={() => setActiveSheet("amirflow")}
                      />
                    </div>
                  </div>
                </div>
              </section>

              <CraftExplorations
                onOpenMarkdown={() => {
                  playMechanicalTick("snap", soundEnabled);
                  setViewMode("markdown");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onCopyCurl={() => {
                  playMechanicalTick("click", soundEnabled);
                  void handleCopyText(
                    `curl -H "Accept: text/markdown" ${SITE_URL}/`,
                    "curl command",
                  );
                }}
              />
            </>
          )}
        </main>

        {/* Quiet Single-Line Personal Footer */}
        <footer className="mt-14 border-t border-[var(--border-hairline)] pt-6 pb-24">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-secondary)]">
            <span className="font-medium text-[var(--ink-primary)]">
              {PRINCIPAL_PROFILE.name} · Cairo
            </span>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px]">
              {copiedNotice ? (
                <span className="text-[var(--ink-primary)]">{copiedNotice}</span>
              ) : (
                <>
                  <a
                    href={PRINCIPAL_PROFILE.cupelxUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--ink-secondary)] no-underline hover:text-[var(--ink-primary)]"
                  >
                    <span>CupelX</span>
                    <IconArrowUpRight className="h-3 w-3" />
                  </a>
                  <a
                    href={PRINCIPAL_PROFILE.mansoubLiveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--ink-secondary)] no-underline hover:text-[var(--ink-primary)]"
                  >
                    <span>Mansoub</span>
                    <IconArrowUpRight className="h-3 w-3" />
                  </a>
                  <a
                    href={PRINCIPAL_PROFILE.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--ink-secondary)] no-underline hover:text-[var(--ink-primary)]"
                  >
                    <span>GitHub</span>
                    <IconArrowUpRight className="h-3 w-3" />
                  </a>
                  <a
                    href={PRINCIPAL_PROFILE.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--ink-secondary)] no-underline hover:text-[var(--ink-primary)]"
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
                    className="inline-flex items-center gap-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  >
                    <span>{PRINCIPAL_PROFILE.email}</span>
                    <IconCopy className="h-3 w-3" />
                  </button>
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
        activeSection={activeSection}
        onToggleTheme={handleToggleTheme}
        onToggleViewMode={handleToggleViewMode}
        onToggleSound={handleToggleSound}
        onOpenPalette={() => setPaletteOpen(true)}
        onJumpSection={handleJumpSection}
      />

      <EngineeringSheet
        project={activeSheet}
        paletteOpen={paletteOpen}
        soundEnabled={soundEnabled}
        onClose={() => setActiveSheet(null)}
      />

      <CommandPalette
        open={paletteOpen}
        theme={theme}
        viewMode={viewMode}
        soundEnabled={soundEnabled}
        onClose={() => setPaletteOpen(false)}
        onJumpSection={handleJumpSection}
        onOpenSheet={(p) => setActiveSheet(p)}
        onToggleTheme={handleToggleTheme}
        onToggleViewMode={handleToggleViewMode}
        onToggleSound={handleToggleSound}
        onCopyEmail={() => void handleCopyText(PRINCIPAL_PROFILE.email, "email")}
      />
    </div>
  );
}
