import { useMemo, useRef, useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import {
  type QuantRegime,
  QUANT_VERIFIED_METRICS,
  evaluateQuantMicrostructure,
} from "../lib/instruments";
import { useSpringArray } from "../lib/motion";
import { SYSTEM_BY_ID } from "../lib/systemsRegistry";

interface InstrumentQuantProps {
  soundEnabled: boolean;
  theme: "light" | "dark";
  onOpenNotes: () => void;
}

const REGIME_OPTIONS: readonly { id: QuantRegime; label: string }[] = [
  { id: "pocket", label: "Pocket" },
  { id: "sweep", label: "Sweep" },
  { id: "veto", label: "Veto" },
];

export function InstrumentQuant({
  soundEnabled,
  theme,
  onOpenNotes,
}: InstrumentQuantProps) {
  const [regime, setRegime] = useState<QuantRegime>("pocket");
  const [pointerRatio, setPointerRatio] = useState(0.46);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const state = useMemo(
    () => evaluateQuantMicrostructure(regime, pointerRatio),
    [regime, pointerRatio],
  );

  const animatedBins = useSpringArray(state.liquidityBins, { stiffness: 250, damping: 25 });
  const animatedWave = useSpringArray(state.micropricePath, { stiffness: 260, damping: 26 });

  const w = 360;
  const h = 176;
  const padX = 24;
  const padY = 16;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;

  const updateFromClientX = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const plotLeft = rect.left + (padX / w) * rect.width;
    const plotWidth = (innerW / w) * rect.width;
    const ratio = Math.max(0, Math.min(1, (clientX - plotLeft) / Math.max(1, plotWidth)));
    setPointerRatio(ratio);
  };

  const isLight = theme === "light";
  const veto = state.vetoActive;
  const sys = SYSTEM_BY_ID.quant;

  const wavePoints = animatedWave.map((val, idx) => ({
    x: padX + (idx / Math.max(1, animatedWave.length - 1)) * innerW,
    y: padY + (1 - val) * innerH,
  }));

  const waveD = wavePoints.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    const prev = wavePoints[idx - 1]!;
    const cx = ((prev.x + pt.x) / 2).toFixed(1);
    return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }, "");

  const ribbonTopD = `${waveD} L ${wavePoints[wavePoints.length - 1]!.x.toFixed(1)} ${h - padY} L ${wavePoints[0]!.x.toFixed(1)} ${h - padY} Z`;

  const focalIdx = Math.min(
    wavePoints.length - 1,
    Math.max(0, Math.round(pointerRatio * (wavePoints.length - 1))),
  );
  const focalPt = wavePoints[focalIdx] ?? { x: w / 2, y: h / 2 };

  const waveStroke = veto
    ? isLight
      ? "#b91c1c"
      : "#f87171"
    : regime === "sweep"
      ? isLight
        ? "#047857"
        : "#34d399"
      : isLight
        ? "#1d4ed8"
        : "#60a5fa";

  const barFill = veto
    ? isLight
      ? "rgba(185, 28, 28, 0.24)"
      : "rgba(248, 113, 113, 0.28)"
    : isLight
      ? "rgba(18, 19, 22, 0.14)"
      : "rgba(244, 244, 246, 0.16)";

  return (
    <article
      id={sys.domId}
      aria-labelledby="title-quant"
      className="gallery-card flex flex-col justify-between rounded-[22px] p-3.5 sm:p-4"
    >
      {/* Light Drafting Stage / Dark Velvet in Dark Mode */}
      <div
        role="slider"
        tabIndex={0}
        data-bento-stage="quant"
        data-testid="quant-stage-slider"
        aria-label="Glide across liquidity distribution and flow regimes"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pointerRatio * 100)}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          playMechanicalTick("detent", soundEnabled);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          if (e.buttons === 1 || e.pointerType === "mouse") {
            updateFromClientX(e.clientX);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            playMechanicalTick("click", soundEnabled);
            setPointerRatio((r) => Math.max(0, Number((r - 0.1).toFixed(2))));
          } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            playMechanicalTick("click", soundEnabled);
            setPointerRatio((r) => Math.min(1, Number((r + 0.1).toFixed(2))));
          }
        }}
        className={`relative flex min-h-[248px] w-full cursor-ew-resize flex-col justify-between overflow-hidden rounded-[14px] border p-4 select-none touch-pan-y md:flex-1 ${
          isLight
            ? "border-[var(--border-hairline)] bg-[#f1f0ec] text-[#121316]"
            : "border-white/12 bg-[#14171d] text-[#f4f4f6]"
        }`}
      >
        {/* 3 Calm Regime Pills */}
        <div className="relative z-10 flex flex-wrap items-center gap-1.5">
          {REGIME_OPTIONS.map((opt) => {
            const active = regime === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`quant-regime-${opt.id}`}
                aria-pressed={active}
                onClick={(e) => {
                  e.stopPropagation();
                  playMechanicalTick(opt.id === "veto" ? "veto" : "click", soundEnabled);
                  setRegime(opt.id);
                }}
                className={`spring-btn inline-flex min-h-[30px] items-center rounded-full border px-2.5 font-mono text-[11px] font-medium ${
                  active
                    ? isLight
                      ? "border-[#121316] bg-[#121316] text-[#f8f8f6]"
                      : "border-[#f4f4f6] bg-[#f4f4f6] text-[#0a0b0d]"
                    : isLight
                      ? "border-[#d4d2cb] bg-white/75 text-[#4b505a] hover:border-[#9ca0aa]"
                      : "border-white/14 bg-white/6 text-[#b4bac6] hover:border-white/30"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Horizontal Liquidity Profile + Microprice Ribbon */}
        <svg
          ref={svgRef}
          viewBox={`0 0 ${w} ${h}`}
          className="my-1 h-[156px] w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="quantRibbonGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={waveStroke} stopOpacity={isLight ? 0.18 : 0.24} />
              <stop offset="100%" stopColor={waveStroke} stopOpacity={0} />
            </linearGradient>
          </defs>

          {/* Subtle Flow-Hold Band when Veto is active */}
          {veto ? (
            <rect
              x={padX}
              y={padY + 6}
              width={innerW}
              height={innerH - 12}
              rx={8}
              fill={isLight ? "rgba(185, 28, 28, 0.08)" : "rgba(248, 113, 113, 0.12)"}
              stroke={isLight ? "rgba(185, 28, 28, 0.35)" : "rgba(248, 113, 113, 0.4)"}
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          ) : null}

          {/* Horizontal Left-Anchored Liquidity Distribution Bars */}
          {animatedBins.map((val, idx) => {
            const rowH = innerH / animatedBins.length;
            const y = padY + idx * rowH + 2;
            const barW = Math.max(12, val * (innerW * 0.68));
            const isPeak = val > 0.62;
            return (
              <rect
                key={idx}
                x={padX}
                y={y}
                width={barW}
                height={Math.max(4, rowH - 4)}
                rx={3}
                fill={
                  isPeak
                    ? veto
                      ? waveStroke
                      : isLight
                        ? "rgba(29, 78, 216, 0.26)"
                        : "rgba(96, 165, 250, 0.3)"
                    : barFill
                }
                fillOpacity={isPeak ? 0.72 : 0.85}
              />
            );
          })}

          {/* Microprice & Order-Flow Ribbon */}
          <path d={ribbonTopD} fill="url(#quantRibbonGrad)" />
          <path
            d={waveD}
            fill="none"
            stroke={waveStroke}
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Pointer Reticle Bead */}
          <line
            x1={focalPt.x}
            y1={padY}
            x2={focalPt.x}
            y2={h - padY}
            stroke={waveStroke}
            strokeOpacity="0.28"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
          <circle cx={focalPt.x} cy={focalPt.y} r="7" fill={waveStroke} fillOpacity="0.18" />
          <circle
            cx={focalPt.x}
            cy={focalPt.y}
            r="4"
            fill={waveStroke}
            stroke={isLight ? "#f1f0ec" : "#14171d"}
            strokeWidth="1.75"
          />
        </svg>

        {/* Quiet Stage Footer */}
        <div
          className={`relative z-10 flex items-center justify-between font-mono text-[11px] ${
            isLight ? "text-[#4b505a]" : "text-[#a5abb8]"
          }`}
        >
          <span>{QUANT_VERIFIED_METRICS.assetProfiles} Profiles</span>
          <span
            data-testid="quant-status"
            className={`font-medium ${
              veto
                ? isLight
                  ? "text-[#b91c1c]"
                  : "text-[#fca5a5]"
                : isLight
                  ? "text-[#121316]"
                  : "text-[#e5e7eb]"
            }`}
          >
            {state.statusLabel}
          </span>
        </div>
      </div>

      {/* Gallery Plaque */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2
            id="title-quant"
            className="m-0 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
          >
            {sys.title}
          </h2>
          <p className="mt-1 mb-0 text-sm text-[var(--ink-secondary)]">{sys.surfaceBlurb}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            playMechanicalTick("snap", soundEnabled);
            onOpenNotes();
          }}
          className="spring-btn inline-flex min-h-[36px] shrink-0 items-center rounded-full border border-[var(--border-hairline)] bg-transparent px-3.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
        >
          Field notes
        </button>
      </div>
    </article>
  );
}
