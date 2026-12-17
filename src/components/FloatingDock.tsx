import { useState } from "react";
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
  activeInstrument: string;
  onToggleTheme: () => void;
  onToggleViewMode: () => void;
  onToggleSound: () => void;
  onOpenPalette: () => void;
  onJumpInstrument: (id: string) => void;
}

export function FloatingDock({
  theme,
  viewMode,
  soundEnabled,
  activeInstrument,
  onToggleTheme,
  onToggleViewMode,
  onToggleSound,
  onOpenPalette,
  onJumpInstrument,
}: FloatingDockProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const scaleForIdx = (idx: number) => {
    if (hoveredIdx === null) return "scale(1)";
    const dist = Math.abs(hoveredIdx - idx);
    if (dist === 0) return "scale(1.1) translateY(-2px)";
    if (dist === 1) return "scale(1.04) translateY(-1px)";
    return "scale(1)";
  };

  return (
    <nav
      aria-label="Workbench quick dock"
      onMouseLeave={() => setHoveredIdx(null)}
      className="fixed bottom-3 left-1/2 z-40 max-w-[calc(100vw-16px)] -translate-x-1/2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-1.5 shadow-lg backdrop-blur-md"
    >
      <div className="flex items-center gap-1 sm:gap-1.5">
        {/* Instrument Quick-Jump 01..04 */}
        <div className="flex items-center gap-1">
          {[
            ["01", "instrument-01"],
            ["02", "instrument-02"],
            ["03", "instrument-03"],
            ["04", "instrument-04"],
          ].map(([num, target], idx) => {
            const isActive = viewMode === "human" && activeInstrument === target;
            return (
              <button
                key={num}
                type="button"
                onMouseEnter={() => setHoveredIdx(idx)}
                style={{ transform: scaleForIdx(idx) }}
                onClick={() => {
                  playMechanicalTick("click", soundEnabled);
                  onJumpInstrument(target ?? "instrument-01");
                }}
                className={`inline-flex h-[36px] w-[32px] items-center justify-center rounded-full border font-mono text-[11px] font-semibold transition-all duration-200 ease-[var(--spring-ease)] sm:h-[38px] sm:w-[38px] sm:text-xs ${
                  isActive
                    ? "border-[var(--control-active-bg)] bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                    : "border-transparent bg-[var(--bg-well)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                }`}
                aria-label={`Jump to instrument ${num}`}
              >
                {num}
              </button>
            );
          })}
        </div>

        <span aria-hidden="true" className="mx-0.5 h-5 w-[1px] bg-[var(--border-hairline)]" />

        {/* Utility Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onMouseEnter={() => setHoveredIdx(4)}
            style={{ transform: scaleForIdx(4) }}
            onClick={() => {
              playMechanicalTick("click", soundEnabled);
              onOpenPalette();
            }}
            aria-label="Open command palette (Ctrl+K)"
            title="Command palette (Ctrl+K)"
            className="inline-flex h-[36px] min-w-[32px] items-center justify-center gap-1 rounded-full border border-transparent bg-[var(--bg-well)] px-2 font-mono text-[11px] font-medium text-[var(--ink-primary)] transition-all duration-200 ease-[var(--spring-ease)] hover:border-[var(--border-strong)] sm:h-[38px] sm:px-3 sm:text-xs"
          >
            <IconCommand className="h-4 w-4" />
            <span className="hidden sm:inline">K</span>
          </button>

          <button
            type="button"
            aria-pressed={viewMode === "markdown"}
            onMouseEnter={() => setHoveredIdx(5)}
            style={{ transform: scaleForIdx(5) }}
            onClick={() => {
              playMechanicalTick("snap", soundEnabled);
              onToggleViewMode();
            }}
            aria-label={viewMode === "markdown" ? "Switch to Interactive Lab" : "Switch to Agent .md"}
            title={viewMode === "markdown" ? "Interactive Lab" : "Agent .md"}
            className={`inline-flex h-[36px] w-[32px] items-center justify-center rounded-full border transition-all duration-200 ease-[var(--spring-ease)] sm:h-[38px] sm:w-[38px] ${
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
            onMouseEnter={() => setHoveredIdx(6)}
            style={{ transform: scaleForIdx(6) }}
            onClick={() => {
              playMechanicalTick("click", soundEnabled);
              onToggleTheme();
            }}
            aria-label={theme === "dark" ? "Switch to Light mode" : "Switch to Dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            className="inline-flex h-[36px] w-[32px] items-center justify-center rounded-full border border-transparent bg-[var(--bg-well)] text-[var(--ink-primary)] transition-all duration-200 ease-[var(--spring-ease)] hover:border-[var(--border-strong)] sm:h-[38px] sm:w-[38px]"
          >
            {theme === "dark" ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            aria-pressed={soundEnabled}
            onMouseEnter={() => setHoveredIdx(7)}
            style={{ transform: scaleForIdx(7) }}
            onClick={() => onToggleSound()}
            aria-label={soundEnabled ? "Mute tactile clicks" : "Enable tactile clicks"}
            title={soundEnabled ? "Sound on" : "Sound off"}
            className={`inline-flex h-[36px] w-[32px] items-center justify-center rounded-full border transition-all duration-200 ease-[var(--spring-ease)] sm:h-[38px] sm:w-[38px] ${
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
