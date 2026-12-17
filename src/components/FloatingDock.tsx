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
  onToggleTheme,
  onToggleViewMode,
  onToggleSound,
  onOpenPalette,
  onJumpInstrument,
}: FloatingDockProps) {
  return (
    <nav
      aria-label="Workbench quick dock"
      className="fixed bottom-3 left-1/2 z-40 w-[calc(100vw-24px)] max-w-[660px] -translate-x-1/2 rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-lg"
    >
      <div className="grid grid-cols-[1fr_auto] items-center gap-1.5">
        {/* Instrument Quick-Jump 01..04 */}
        <div className="grid grid-cols-4 gap-1">
          {[
            ["01", "instrument-01"],
            ["02", "instrument-02"],
            ["03", "instrument-03"],
            ["04", "instrument-04"],
          ].map(([num, target]) => (
            <button
              key={num}
              type="button"
              onClick={() => {
                playMechanicalTick("click", soundEnabled);
                onJumpInstrument(target ?? "instrument-01");
              }}
              className="spring-btn inline-flex min-h-[42px] items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-2 font-mono text-xs font-semibold text-[var(--ink-primary)] hover:border-[#C94B35]"
              aria-label={`Jump to instrument ${num}`}
            >
              {num}
            </button>
          ))}
        </div>

        {/* Utility Controls */}
        <div className="grid grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => {
              playMechanicalTick("click", soundEnabled);
              onOpenPalette();
            }}
            aria-label="Open command palette (Ctrl+K)"
            title="Command palette (Ctrl+K)"
            className="spring-btn inline-flex min-h-[42px] min-w-[42px] items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-2.5 font-mono text-xs font-medium text-[var(--ink-primary)]"
          >
            <IconCommand />
            <span className="hidden sm:inline">K</span>
          </button>

          <button
            type="button"
            aria-pressed={viewMode === "markdown"}
            onClick={() => {
              playMechanicalTick("snap", soundEnabled);
              onToggleViewMode();
            }}
            aria-label={viewMode === "markdown" ? "Switch to Human UI" : "Switch to Agent Markdown"}
            title={viewMode === "markdown" ? "Human UI" : "Agent .md"}
            className={`spring-btn inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-[8px] border px-2.5 font-mono text-xs font-medium ${
              viewMode === "markdown"
                ? "border-[#C94B35] bg-[#C94B35] text-[#FAF8F3]"
                : "border-[var(--border-hairline)] bg-[var(--bg-well)] text-[var(--ink-primary)]"
            }`}
          >
            <IconCodeFile />
          </button>

          <button
            type="button"
            aria-pressed={theme === "dark"}
            onClick={() => {
              playMechanicalTick("click", soundEnabled);
              onToggleTheme();
            }}
            aria-label={theme === "dark" ? "Switch to Light Ivory theme" : "Switch to Dark Vault theme"}
            title={theme === "dark" ? "Light Ivory" : "Obsidian Dark"}
            className="spring-btn inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-2.5 text-[var(--ink-primary)]"
          >
            {theme === "dark" ? <IconSun /> : <IconMoon />}
          </button>

          <button
            type="button"
            aria-pressed={soundEnabled}
            onClick={() => onToggleSound()}
            aria-label={soundEnabled ? "Mute tactile mechanical audio" : "Enable tactile mechanical audio"}
            title={soundEnabled ? "Sound on" : "Sound off"}
            className={`spring-btn inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-[8px] border px-2.5 ${
              soundEnabled
                ? "border-[#10B981] bg-[#17201F] text-[#10B981]"
                : "border-[var(--border-hairline)] bg-[var(--bg-well)] text-[var(--ink-secondary)]"
            }`}
          >
            {soundEnabled ? <IconVolumeOn /> : <IconVolumeOff />}
          </button>
        </div>
      </div>
    </nav>
  );
}
