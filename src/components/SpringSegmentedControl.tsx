import type { KeyboardEvent } from "react";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SpringSegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  size?: "sm" | "md";
  tone?: "surface" | "hardware";
}

export function SpringSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = "md",
  tone = "surface",
}: SpringSegmentedControlProps<T>) {
  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const count = Math.max(1, options.length);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = options[(idx + 1) % count];
      if (next) onChange(next.value);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const next = options[(idx - 1 + count) % count];
      if (next) onChange(next.value);
    }
  };

  const trackBg =
    tone === "hardware"
      ? "border-[rgba(255,255,255,0.12)] bg-[#16191E]"
      : "border-[var(--border-hairline)] bg-[var(--bg-well)]";

  const thumbBg =
    tone === "hardware" ? "bg-[#F3F4F6]" : "bg-[var(--control-active-bg)]";

  const heightCls = size === "sm" ? "min-h-[32px] px-2.5 text-[11px]" : "min-h-[36px] px-3 text-xs";

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`relative grid rounded-[8px] border p-[3px] ${trackBg}`}
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-[3px] bottom-[3px] left-[3px] rounded-[6px] shadow-xs transition-transform duration-250 ease-[var(--spring-ease)] ${thumbBg}`}
        style={{
          width: `calc((100% - 6px) / ${count})`,
          transform: `translate3d(${activeIdx * 100}%, 0, 0)`,
        }}
      />
      {options.map((option, idx) => {
        const selected = option.value === value;
        const textCls = selected
          ? tone === "hardware"
            ? "text-[#0B0C0E]"
            : "text-[var(--control-active-ink)]"
          : tone === "hardware"
            ? "text-[#A0A6B4] hover:text-[#F3F4F6]"
            : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]";

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative z-10 inline-flex items-center justify-center whitespace-nowrap rounded-[6px] font-mono font-medium leading-none transition-colors duration-150 ${heightCls} ${textCls}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
