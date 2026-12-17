import { useRef, type KeyboardEvent, type PointerEvent } from "react";

interface VernierTrackProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  formatValue: (v: number) => string;
  onChange: (next: number) => void;
  onInteract?: () => void;
}

function quantize(val: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, val));
  const steps = Math.round((clamped - min) / step);
  const next = min + steps * step;
  return Number(Math.min(max, Math.max(min, next)).toFixed(4));
}

export function VernierTrack({
  id,
  label,
  value,
  min,
  max,
  step,
  formatValue,
  onChange,
  onInteract,
}: VernierTrackProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const ratio = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
  const pct = (ratio * 100).toFixed(2);

  const updateFromClientX = (clientX: number) => {
    const rail = railRef.current;
    if (!rail) return;
    const rect = rail.getBoundingClientRect();
    if (rect.width <= 0) return;
    const norm = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const next = quantize(min + norm * (max - min), min, max, step);
    if (next !== value) {
      onChange(next);
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failures.
    }
    onInteract?.();
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    if (e.pointerType === "mouse" && (e.buttons & 1) === 0) {
      draggingRef.current = false;
      return;
    }
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore synthetic capture release failures.
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      next = quantize(value + step, min, max, step);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      next = quantize(value - step, min, max, step);
    } else if (e.key === "PageUp") {
      next = quantize(value + step * 5, min, max, step);
    } else if (e.key === "PageDown") {
      next = quantize(value - step * 5, min, max, step);
    } else if (e.key === "Home") {
      next = min;
    } else if (e.key === "End") {
      next = max;
    }

    if (next !== null) {
      e.preventDefault();
      onInteract?.();
      if (next !== value) onChange(next);
    }
  };

  return (
    <div className="min-w-0 select-none">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span id={`${id}-label`} className="font-mono text-[11px] font-medium text-[var(--ink-secondary)]">
          {label}
        </span>
        <span
          data-numeric-readout="true"
          className="font-mono text-xs font-semibold tabular-nums text-[var(--ink-primary)]"
        >
          {formatValue(value)}
        </span>
      </div>

      <div
        ref={railRef}
        id={id}
        role="slider"
        tabIndex={0}
        aria-labelledby={`${id}-label`}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={formatValue(value)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        onKeyDown={handleKeyDown}
        style={{ touchAction: "none" }}
        className="relative flex min-h-[36px] cursor-ew-resize items-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5"
      >
        {/* Etched Vernier Ticks */}
        <div className="relative h-[6px] w-full rounded-full bg-[var(--bg-well)]">
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 rounded-full bg-[var(--ink-primary)] opacity-85"
            style={{ width: `${pct}%` }}
          />
          {[0, 25, 50, 75, 100].map((tick) => (
            <span
              key={tick}
              aria-hidden="true"
              className="pointer-events-none absolute top-[-4px] h-[14px] w-[1px] bg-[var(--border-strong)] opacity-55"
              style={{ left: `${tick}%` }}
            />
          ))}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 h-[16px] w-[8px] -translate-x-1/2 -translate-y-1/2 rounded-[3px] border border-[var(--bg-surface)] bg-[var(--ink-primary)] shadow-xs"
            style={{ left: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
