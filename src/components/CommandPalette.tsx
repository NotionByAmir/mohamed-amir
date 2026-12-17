import { useEffect, useMemo, useRef, useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import { PRINCIPAL_PROFILE } from "../lib/siteConfig";
import { IconArrowRight, IconArrowUpRight, IconCopy } from "./Icons";

export interface PaletteAction {
  id: string;
  group: string;
  label: string;
  hint: string;
  external?: boolean;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  theme: "light" | "dark";
  viewMode: "human" | "markdown";
  soundEnabled: boolean;
  onClose: () => void;
  onJumpInstrument: (id: string) => void;
  onToggleTheme: () => void;
  onToggleViewMode: () => void;
  onToggleSound: () => void;
  onCopyEmail: () => void;
}

export function CommandPalette({
  open,
  theme,
  viewMode,
  soundEnabled,
  onClose,
  onJumpInstrument,
  onToggleTheme,
  onToggleViewMode,
  onToggleSound,
  onCopyEmail,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const actions = useMemo<PaletteAction[]>(
    () => [
      {
        id: "jump-01",
        group: "Instruments",
        label: "01 CupelX Optical Discrepancy Loupe",
        hint: "Jump",
        run: () => onJumpInstrument("instrument-01"),
      },
      {
        id: "jump-02",
        group: "Instruments",
        label: "02 Mansoub DEC-03 Fiscal Trajectory Canvas",
        hint: "Jump",
        run: () => onJumpInstrument("instrument-02"),
      },
      {
        id: "jump-03",
        group: "Instruments",
        label: "03 API-Forensics Protocol Analyzer",
        hint: "Jump",
        run: () => onJumpInstrument("instrument-03"),
      },
      {
        id: "jump-04",
        group: "Instruments",
        label: "04 AmirFlow Desktop Capsule & UIA Guard",
        hint: "Jump",
        run: () => onJumpInstrument("instrument-04"),
      },
      {
        id: "copy-email",
        group: "Contact",
        label: `Copy email (${PRINCIPAL_PROFILE.email})`,
        hint: "Clipboard",
        run: () => onCopyEmail(),
      },
      {
        id: "toggle-md",
        group: "Surface",
        label: viewMode === "human" ? "Switch to Agent .md view" : "Switch to Interactive Lab view",
        hint: "Toggle",
        run: () => onToggleViewMode(),
      },
      {
        id: "toggle-theme",
        group: "Surface",
        label: theme === "light" ? "Switch to Dark mode" : "Switch to Light mode",
        hint: "Theme",
        run: () => onToggleTheme(),
      },
      {
        id: "toggle-audio",
        group: "Surface",
        label: soundEnabled ? "Mute tactile mechanical clicks" : "Enable tactile mechanical clicks",
        hint: "Audio",
        run: () => onToggleSound(),
      },
      {
        id: "open-cupelx",
        group: "External",
        label: "Open CupelX (cupelx.com)",
        hint: "External",
        external: true,
        run: () => window.open(PRINCIPAL_PROFILE.cupelxUrl, "_blank", "noopener,noreferrer"),
      },
      {
        id: "open-mansoub",
        group: "External",
        label: "Open Mansoub DEC-03 simulator",
        hint: "External",
        external: true,
        run: () => window.open(PRINCIPAL_PROFILE.mansoubLiveUrl, "_blank", "noopener,noreferrer"),
      },
      {
        id: "open-github",
        group: "External",
        label: "Open GitHub (NotionByAmir)",
        hint: "External",
        external: true,
        run: () => window.open(PRINCIPAL_PROFILE.github, "_blank", "noopener,noreferrer"),
      },
    ],
    [
      onCopyEmail,
      onJumpInstrument,
      onToggleSound,
      onToggleTheme,
      onToggleViewMode,
      soundEnabled,
      theme,
      viewMode,
    ],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        a.hint.toLowerCase().includes(q),
    );
  }, [actions, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 10);
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleGlobalKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleGlobalKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const execute = (action: PaletteAction | undefined) => {
    if (!action) return;
    playMechanicalTick("snap", soundEnabled);
    action.run();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workbench command palette"
      className="fixed inset-0 z-50 grid place-items-start justify-items-center bg-[rgba(11,12,14,0.68)] px-4 pt-20 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[520px] rounded-[14px] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 shadow-2xl">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-[var(--border-hairline)] pb-2.5">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                onClose();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                execute(filtered[activeIndex]);
              }
            }}
            placeholder="Jump to instrument, toggle theme, or copy contact..."
            aria-label="Filter command palette actions"
            className="w-full rounded-[7px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]"
          />
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] rounded-[7px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3 font-mono text-xs text-[var(--ink-secondary)]"
          >
            Esc
          </button>
        </div>

        <div className="mt-2.5 max-h-[320px] space-y-1 overflow-y-auto" role="listbox">
          {filtered.length === 0 ? (
            <div className="rounded-[7px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 text-center font-mono text-xs text-[var(--ink-secondary)]">
              No matching commands for &quot;{query}&quot;.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => execute(item)}
                  className={`grid min-h-[40px] w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[7px] border px-3 py-2 text-left text-xs transition-colors duration-100 ${
                    selected
                      ? "border-[var(--control-active-bg)] bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                      : "border-transparent bg-transparent text-[var(--ink-primary)] hover:bg-[var(--bg-well)]"
                  }`}
                >
                  <span className="truncate font-medium">{item.label}</span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] opacity-75">
                    <span>{item.hint}</span>
                    {item.external ? (
                      <IconArrowUpRight className="h-3.5 w-3.5" />
                    ) : item.id === "copy-email" ? (
                      <IconCopy className="h-3.5 w-3.5" />
                    ) : (
                      <IconArrowRight className="h-3.5 w-3.5" />
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
