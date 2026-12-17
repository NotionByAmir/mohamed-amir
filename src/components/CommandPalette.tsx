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
        label: "01 CupelX Optical Red-Pen Scanner",
        hint: "Jump",
        run: () => onJumpInstrument("instrument-01"),
      },
      {
        id: "jump-02",
        group: "Instruments",
        label: "02 Mansoub DEC-03 Fiscal Shock Solver",
        hint: "Jump",
        run: () => onJumpInstrument("instrument-02"),
      },
      {
        id: "jump-03",
        group: "Instruments",
        label: "03 API-Forensics Tamper Console",
        hint: "Jump",
        run: () => onJumpInstrument("instrument-03"),
      },
      {
        id: "jump-04",
        group: "Instruments",
        label: "04 AmirFlow Voice Capsule & UIA Tree",
        hint: "Jump",
        run: () => onJumpInstrument("instrument-04"),
      },
      {
        id: "copy-email",
        group: "Contact",
        label: `Copy principal email (${PRINCIPAL_PROFILE.email})`,
        hint: "Clipboard",
        run: () => onCopyEmail(),
      },
      {
        id: "toggle-md",
        group: "Surface",
        label: viewMode === "human" ? "Switch to Agent .md view" : "Switch to Human UI view",
        hint: "Toggle",
        run: () => onToggleViewMode(),
      },
      {
        id: "toggle-theme",
        group: "Surface",
        label: theme === "light" ? "Switch to Obsidian Dark theme" : "Switch to Uncoated Ivory theme",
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
        group: "Live Systems",
        label: "Open CupelX live challenge (#MAEU992810)",
        hint: "External",
        external: true,
        run: () => window.open(PRINCIPAL_PROFILE.cupelxChallengeUrl, "_blank", "noopener,noreferrer"),
      },
      {
        id: "open-mansoub",
        group: "Live Systems",
        label: "Open Mansoub DEC-03 live sandbox",
        hint: "External",
        external: true,
        run: () => window.open(PRINCIPAL_PROFILE.mansoubLiveUrl, "_blank", "noopener,noreferrer"),
      },
      {
        id: "open-github",
        group: "Live Systems",
        label: "Open GitHub profile (NotionByAmir)",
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
      className="fixed inset-0 z-50 grid place-items-start justify-items-center bg-[rgba(23,32,31,0.68)] px-4 pt-20"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[540px] rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-2xl">
        <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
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
              placeholder="Search instruments, actions, or links..."
              aria-label="Filter command palette actions"
              className="w-full rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]"
            />
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3 font-mono text-xs text-[var(--ink-secondary)]"
            >
              Esc
            </button>
          </div>

          <div className="mt-2.5 max-h-[320px] space-y-1.5 overflow-y-auto" role="listbox">
            {filtered.length === 0 ? (
              <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-center font-mono text-xs text-[var(--ink-secondary)]">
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
                    className={`grid min-h-[42px] w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[6px] border px-3 py-2 text-left text-xs ${
                      selected
                        ? "border-[#C94B35] bg-[#17201F] text-[#F2EEE3]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                    }`}
                  >
                    <span className="truncate font-medium">{item.label}</span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] opacity-80">
                      <span>{item.hint}</span>
                      {item.external ? (
                        <IconArrowUpRight />
                      ) : item.id === "copy-email" ? (
                        <IconCopy />
                      ) : (
                        <IconArrowRight />
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
