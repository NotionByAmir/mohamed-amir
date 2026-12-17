import { useMemo, useRef, useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import {
  MANSOUB_PRESETS,
  type MansoubScenarioInput,
  runMansoubSimulation,
} from "../lib/instruments";
import { useSpringArray } from "../lib/motion";
import { PRINCIPAL_PROFILE } from "../lib/siteConfig";
import { IconArrowUpRight } from "./Icons";

interface InstrumentMansoubProps {
  soundEnabled: boolean;
  theme: "light" | "dark";
  onOpenNotes: () => void;
}

const FISCAL_YEARS = ["FY26", "FY27", "FY28", "FY29", "FY30"] as const;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function buildScenarioFromStress(stress: number): MansoubScenarioInput {
  const clamped = Math.max(0, Math.min(1, stress));
  const a = clamped <= 0.5 ? MANSOUB_PRESETS.baseline : MANSOUB_PRESETS.post_imf;
  const b = clamped <= 0.5 ? MANSOUB_PRESETS.post_imf : MANSOUB_PRESETS.severe;
  const u = clamped <= 0.5 ? clamped * 2 : (clamped - 0.5) * 2;
  return {
    brent: Number(lerp(a.brent, b.brent, u).toFixed(1)),
    wheat: Number(lerp(a.wheat, b.wheat, u).toFixed(1)),
    rateBps: Math.round(lerp(a.rateBps, b.rateBps, u)),
    fxPct: Number(lerp(a.fxPct, b.fxPct, u).toFixed(1)),
    tau: Number(lerp(a.tau, b.tau, u).toFixed(2)),
    fci: Number(lerp(a.fci, b.fci, u).toFixed(2)),
    renewGw: Number(lerp(a.renewGw, b.renewGw, u).toFixed(1)),
    pbDeltaPct: Number(lerp(a.pbDeltaPct ?? 0, b.pbDeltaPct ?? 0, u).toFixed(2)),
  };
}

export function InstrumentMansoub({
  soundEnabled,
  theme,
  onOpenNotes,
}: InstrumentMansoubProps) {
  const [stress, setStress] = useState(0.14);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const scenario = useMemo(() => buildScenarioFromStress(stress), [stress]);
  const sim = useMemo(() => runMansoubSimulation(scenario), [scenario]);

  const targetCurve = useMemo(() => sim.rows.map((r) => r.debtPctGdp), [sim.rows]);
  const animatedCurve = useSpringArray(targetCurve, { stiffness: 260, damping: 26 });

  const updateFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setStress(ratio);
  };

  // Map FY26..FY30 into SVG coordinates (54..94% range)
  const w = 360;
  const h = 190;
  const padX = 24;
  const padTop = 34;
  const padBottom = 26;
  const yMin = 54;
  const yMax = 94;
  const xFor = (idx: number) => padX + (idx / 4) * (w - padX * 2);
  const yFor = (val: number) => {
    const clamped = Math.max(yMin, Math.min(yMax, val));
    return h - padBottom - ((clamped - yMin) / (yMax - yMin)) * (h - padTop - padBottom);
  };

  const ceilingY = yFor(sim.debtCeilingPct);
  const points = animatedCurve.map((val, i) => ({ x: xFor(i), y: yFor(val) }));
  const pathD = points.reduce((acc, pt, i) => {
    if (i === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    const prev = points[i - 1]!;
    const cx = ((prev.x + pt.x) / 2).toFixed(1);
    return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }, "");
  const areaD = `${pathD} L ${points[points.length - 1]!.x.toFixed(1)} ${h - padBottom} L ${points[0]!.x.toFixed(1)} ${h - padBottom} Z`;
  const thresholdBandD = `${pathD} L ${points[points.length - 1]!.x.toFixed(1)} ${ceilingY.toFixed(1)} L ${points[0]!.x.toFixed(1)} ${ceilingY.toFixed(1)} Z`;

  // Magnetic pointer node interpolating continuously along the curve for the current stress ratio
  const segFloat = Math.max(0, Math.min(4, stress * 4));
  const segIdx = Math.min(3, Math.floor(segFloat));
  const segT = segFloat - segIdx;
  const p0 = points[segIdx] ?? { x: padX, y: ceilingY };
  const p1 = points[segIdx + 1] ?? p0;
  // Evaluate the matching cubic Bezier (C cx p0.y, cx p1.y, p1.x p1.y) at parameter segT
  const u = 1 - segT;
  const cx = (p0.x + p1.x) / 2;
  const magneticX =
    u * u * u * p0.x +
    3 * u * u * segT * cx +
    3 * u * segT * segT * cx +
    segT * segT * segT * p1.x;
  const magneticY =
    u * u * u * p0.y +
    3 * u * u * segT * p0.y +
    3 * u * segT * segT * p1.y +
    segT * segT * segT * p1.y;

  const isLight = theme === "light";
  const breach = sim.exceedsCeiling;
  const marginPct = Number((sim.debtCeilingPct - sim.fy30DebtPct).toFixed(1));
  const strokeColor = breach
    ? isLight
      ? "#b91c1c"
      : "#f87171"
    : isLight
      ? "#1d4ed8"
      : "#60a5fa";
  const fillStop = breach
    ? isLight
      ? "rgba(185, 28, 28, 0.16)"
      : "rgba(248, 113, 113, 0.24)"
    : isLight
      ? "rgba(29, 78, 216, 0.15)"
      : "rgba(56, 189, 248, 0.22)";
  const thresholdFill = breach
    ? isLight
      ? "rgba(185, 28, 28, 0.14)"
      : "rgba(248, 113, 113, 0.18)"
    : isLight
      ? "rgba(4, 120, 87, 0.10)"
      : "rgba(52, 211, 153, 0.14)";

  return (
    <article
      id="work-mansoub"
      aria-labelledby="title-mansoub"
      className="gallery-card flex flex-col justify-between rounded-[22px] p-3.5 sm:p-4"
    >
      {/* Checkerboard Architectural Frosted-Stone / Drafting-Glass Stage */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        data-bento-stage="mansoub"
        aria-label="Glide across fiscal stress scenarios"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(stress * 100)}
        onPointerDown={(e) => {
          playMechanicalTick("detent", soundEnabled);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1 || e.pointerType === "mouse") {
            updateFromClientX(e.clientX);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            playMechanicalTick("click", soundEnabled);
            setStress((s) => Math.max(0, Number((s - 0.12).toFixed(2))));
          } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            playMechanicalTick("click", soundEnabled);
            setStress((s) => Math.min(1, Number((s + 0.12).toFixed(2))));
          }
        }}
        className={`relative flex aspect-[4/3] w-full cursor-ew-resize flex-col justify-between overflow-hidden rounded-[14px] border p-4 select-none touch-pan-y md:aspect-auto md:min-h-[250px] md:flex-1 ${
          isLight
            ? "border-[var(--border-hairline)] bg-[#f1f0ec] text-[#121316]"
            : "border-white/12 bg-[#14171d] text-[#f4f4f6]"
        }`}
      >
        {/* 3 Clean Floating Numbers Only */}
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div>
            <div
              className={`font-mono text-[11px] ${
                isLight ? "text-[#4b505a]" : "text-[#a5abb8]"
              }`}
            >
              FY30 Debt
            </div>
            <div
              data-testid="mansoub-fy30-debt"
              data-numeric-readout="true"
              className={`mt-0.5 text-2xl font-semibold tracking-[-0.02em] tabular-nums ${
                isLight ? "text-[#121316]" : "text-[#f4f4f6]"
              }`}
            >
              {sim.fy30DebtPct.toFixed(1)}%
            </div>
          </div>

          <div className="text-right">
            <div
              className={`font-mono text-[11px] ${
                isLight ? "text-[#4b505a]" : "text-[#a5abb8]"
              }`}
            >
              Ceiling 69.5%
            </div>
            <div
              data-numeric-readout="true"
              className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                breach
                  ? isLight
                    ? "text-[#b91c1c]"
                    : "text-[#fca5a5]"
                  : isLight
                    ? "text-[#065f46]"
                    : "text-[#6ee7b7]"
              }`}
            >
              {marginPct >= 0 ? `+${marginPct.toFixed(1)}%` : `${marginPct.toFixed(1)}%`}
            </div>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="mt-1 h-[155px] w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="mansoubWash" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={fillStop} />
              <stop
                offset="100%"
                stopColor={isLight ? "rgba(241,240,236,0)" : "rgba(20,23,29,0)"}
              />
            </linearGradient>
          </defs>

          {/* FY26..FY30 Architectural Grid Hairlines */}
          {FISCAL_YEARS.map((fy, idx) => {
            const gx = xFor(idx);
            return (
              <g key={fy}>
                <line
                  x1={gx}
                  y1={padTop - 8}
                  x2={gx}
                  y2={h - padBottom}
                  stroke={isLight ? "#121316" : "#f4f4f6"}
                  strokeOpacity={isLight ? 0.08 : 0.09}
                  strokeWidth="1"
                />
                <text
                  x={gx}
                  y={h - 8}
                  textAnchor="middle"
                  fill={isLight ? "#525660" : "#9ea5b3"}
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {fy}
                </text>
              </g>
            );
          })}

          {/* Soft Threshold Headroom / Breach Band */}
          <path d={thresholdBandD} fill={thresholdFill} />

          <line
            x1={padX}
            y1={ceilingY}
            x2={w - padX}
            y2={ceilingY}
            stroke={isLight ? "rgba(18,19,22,0.34)" : "rgba(244,244,246,0.34)"}
            strokeWidth="1.25"
            strokeDasharray="4 4"
          />

          <path d={areaD} fill="url(#mansoubWash)" />
          <path
            d={pathD}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Magnetic Pointer Guide & Node */}
          <line
            x1={magneticX}
            y1={padTop - 4}
            x2={magneticX}
            y2={h - padBottom}
            stroke={strokeColor}
            strokeOpacity="0.28"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
          <circle
            cx={magneticX}
            cy={magneticY}
            r="7"
            fill={strokeColor}
            fillOpacity="0.18"
          />
          <circle
            cx={magneticX}
            cy={magneticY}
            r="4"
            fill={strokeColor}
            stroke={isLight ? "#f1f0ec" : "#14171d"}
            strokeWidth="1.75"
          />

          {points[points.length - 1] ? (
            <circle
              cx={points[points.length - 1]!.x}
              cy={points[points.length - 1]!.y}
              r="3.5"
              fill={strokeColor}
              stroke={isLight ? "#f1f0ec" : "#14171d"}
              strokeWidth="1.5"
            />
          ) : null}
        </svg>

        <div
          className={`relative z-10 flex items-center justify-between font-mono text-[11px] ${
            isLight ? "text-[#4b505a]" : "text-[#a5abb8]"
          }`}
        >
          <span>Glide horizon</span>
          <span
            data-numeric-readout="true"
            className={`tabular-nums ${isLight ? "text-[#121316]" : "text-[#e5e7eb]"}`}
          >
            {Math.round(stress * 100)}% stress
          </span>
        </div>
      </div>

      {/* Gallery Plaque */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2
            id="title-mansoub"
            className="m-0 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
          >
            Mansoub
          </h2>
          <p className="mt-1 mb-0 text-sm text-[var(--ink-secondary)]">
            Sovereign debt paths tested against Egypt&apos;s FY2030 ceiling.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={PRINCIPAL_PROFILE.mansoubLiveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="spring-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3.5 text-xs font-medium text-[var(--ink-primary)] no-underline hover:border-[var(--border-strong)]"
          >
            <span>Simulator</span>
            <IconArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={() => {
              playMechanicalTick("snap", soundEnabled);
              onOpenNotes();
            }}
            className="spring-btn inline-flex min-h-[36px] items-center rounded-full border border-[var(--border-hairline)] bg-transparent px-3.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            Field notes
          </button>
        </div>
      </div>
    </article>
  );
}
