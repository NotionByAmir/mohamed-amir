import { useEffect, useRef, useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import {
  IconCodeFile,
  IconCommand,
  IconMoon,
  IconSun,
  IconVolumeOff,
  IconVolumeOn,
} from "./Icons";

interface FloatingDockProps {
  theme: "light" | "dark";
  viewMode: "human" | "markdown";
  soundEnabled: boolean;
  activeSection: string;
  hidden?: boolean;
  onToggleTheme: () => void;
  onToggleViewMode: () => void;
  onToggleSound: () => void;
  onOpenPalette: () => void;
  onJumpSection: (id: string) => void;
}

const SECTION_PILLS: readonly { id: string; label: string; aria: string }[] = [
  { id: "work-section", label: "Work", aria: "Jump to Selected Work" },
  { id: "systems-index", label: "Index", aria: "Jump to Systems and Research Index" },
  { id: "craft", label: "Craft", aria: "Jump to Craft and Explorations" },
];

export function FloatingDock({
  theme,
  viewMode,
  soundEnabled,
  activeSection,
  hidden = false,
  onToggleTheme,
  onToggleViewMode,
  onToggleSound,
  onOpenPalette,
  onJumpSection,
}: FloatingDockProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    if (hidden) {
      el.setAttribute("inert", "");
    } else {
      el.removeAttribute("inert");
    }
  }, [hidden]);

  const scaleForIdx = (idx: number) => {
    if (hoveredIdx === null) return "scale(1)";
    const dist = Math.abs(hoveredIdx - idx);
    if (dist === 0) return "scale(1.08) translateY(-2px)";
    if (dist === 1) return "scale(1.03) translateY(-1px)";
    return "scale(1)";
  };

  return (
    <nav
      ref={navRef}
      data-testid="floating-dock"
      aria-label="Gallery quick dock"
      aria-hidden={hidden}
      onMouseLeave={() => setHoveredIdx(null)}
      className={`fixed bottom-3 left-1/2 z-40 max-w-[calc(100vw-16px)] -translate-x-1/2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-1 shadow-lg backdrop-blur-md transition-[opacity,transform] duration-200 ease-[var(--spring-ease)] sm:p-1.5 ${
        hidden ? "pointer-events-none translate-y-3 opacity-0" : "pointer-events-auto translate-y-0 opacity-100"
      }`}
    >
      <div className="flex items-center gap-1 sm:gap-1.5">
        <div className="flex items-center gap-0.5 sm:gap-1">
          {SECTION_PILLS.map((sec, idx) => {
            const isActive = viewMode === "human" && activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onMouseEnter={() => setHoveredIdx(idx)}
                style={{ transform: scaleForIdx(idx) }}
                onClick={() => {
                  playMechanicalTick("click", soundEnabled);
                  onJumpSection(sec.id);
                }}
                className={`inline-flex h-[34px] items-center justify-center rounded-full border px-2 font-mono text-[11px] font-semibold transition-all duration-200 ease-[var(--spring-ease)] sm:h-[38px] sm:px-3 sm:text-xs ${
                  isActive
                    ? "border-[var(--control-active-bg)] bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                    : "border-transparent bg-[var(--bg-well)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                }`}
                aria-label={sec.aria}
              >
                {sec.label}
              </button>
            );
          })}
        </div>

        <span aria-hidden="true" className="mx-0.5 h-5 w-[1px] bg-[var(--border-hairline)]" />

        <div className="flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onMouseEnter={() => setHoveredIdx(3)}
            style={{ transform: scaleForIdx(3) }}
            onClick={() => {
              playMechanicalTick("click", soundEnabled);
              onOpenPalette();
            }}
            aria-label="Open command palette (Ctrl+K)"
            title="Command palette (Ctrl+K)"
            className="inline-flex h-[34px] w-[30px] items-center justify-center gap-1 rounded-full border border-transparent bg-[var(--bg-well)] font-mono text-[11px] font-medium text-[var(--ink-primary)] transition-all duration-200 ease-[var(--spring-ease)] hover:border-[var(--border-strong)] sm:h-[38px] sm:w-auto sm:px-3 sm:text-xs"
          >
            <IconCommand className="h-4 w-4" />
            <span className="hidden sm:inline">K</span>
          </button>

          <button
            type="button"
            aria-pressed={viewMode === "markdown"}
            onMouseEnter={() => setHoveredIdx(4)}
            style={{ transform: scaleForIdx(4) }}
            onClick={() => {
              playMechanicalTick("snap", soundEnabled);
              onToggleViewMode();
            }}
            aria-label={viewMode === "markdown" ? "Switch to Gallery view" : "Switch to Agent .md"}
            title={viewMode === "markdown" ? "Gallery" : "Agent .md"}
            className={`inline-flex h-[34px] w-[30px] items-center justify-center rounded-full border transition-all duration-200 ease-[var(--spring-ease)] sm:h-[38px] sm:w-[38px] ${
              viewMode === "markdown"
                ? "border-[var(--control-active-bg)] bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                : "border-transparent bg-[var(--bg-well)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
            }`}
          >
            <IconCodeFile className="h-4 w-4" />
          </button>

          <button
            type="button"
            aria-pressed={theme === "dark"}
            onMouseEnter={() => setHoveredIdx(5)}
            style={{ transform: scaleForIdx(5) }}
            onClick={() => {
              playMechanicalTick("click", soundEnabled);
              onToggleTheme();
            }}
            aria-label={theme === "dark" ? "Switch to Light mode" : "Switch to Dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            className="inline-flex h-[34px] w-[30px] items-center justify-center rounded-full border border-transparent bg-[var(--bg-well)] text-[var(--ink-primary)] transition-all duration-200 ease-[var(--spring-ease)] hover:border-[var(--border-strong)] sm:h-[38px] sm:w-[38px]"
          >
            {theme === "dark" ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            aria-pressed={soundEnabled}
            onMouseEnter={() => setHoveredIdx(6)}
            style={{ transform: scaleForIdx(6) }}
            onClick={() => onToggleSound()}
            aria-label={soundEnabled ? "Mute sound effects" : "Enable sound effects"}
            title={soundEnabled ? "Sound on" : "Sound off"}
            className={`inline-flex h-[34px] w-[30px] items-center justify-center rounded-full border transition-all duration-200 ease-[var(--spring-ease)] sm:h-[38px] sm:w-[38px] ${
              soundEnabled
                ? "border-[var(--control-active-bg)] bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                : "border-transparent bg-[var(--bg-well)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            }`}
          >
            {soundEnabled ? (
              <IconVolumeOn className="h-4 w-4" />
            ) : (
              <IconVolumeOff className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </nav>
  );
}
