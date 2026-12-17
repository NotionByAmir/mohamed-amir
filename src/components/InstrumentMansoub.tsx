import { useMemo, useRef, useState, type PointerEvent } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import {
  MANSOUB_PRESETS,
  MANSOUB_VERIFIED_METRICS,
  runMansoubSimulation,
  type GateMode,
  type MansoubPresetKey,
  type MansoubScenarioInput,
} from "../lib/instruments";
import { useSpringArray } from "../lib/motion";
import { PRINCIPAL_PROFILE } from "../lib/siteConfig";
import { IconArrowUpRight } from "./Icons";
import { PatternSchematicPanel, PatternSchematicTrigger } from "./PatternSchematic";
import { SpringSegmentedControl } from "./SpringSegmentedControl";
import { VernierTrack } from "./VernierTrack";

interface InstrumentMansoubProps {
  soundEnabled: boolean;
  theme: "light" | "dark";
}

const SVG_W = 760;
const SVG_H = 264;
const PAD_L = 48;
const PAD_R = 24;
const PAD_T = 26;
const PAD_B = 34;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;
const NAIVE_PATH = [81.2, 77.0, 73.1, 69.5, 66.2] as const;

export function InstrumentMansoub({ soundEnabled, theme }: InstrumentMansoubProps) {
  const [mode, setMode] = useState<GateMode>("gate");
  const [activePreset, setActivePreset] = useState<MansoubPresetKey>("post_imf");
  const [scenario, setScenario] = useState<MansoubScenarioInput>({
    ...MANSOUB_PRESETS.post_imf,
    pbDeltaPct: 0,
  });
  const [hoverIdx, setHoverIdx] = useState<number>(4);
  const [schematicOpen, setSchematicOpen] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const { sim, solveUs } = useMemo(() => {
    const t0 = typeof performance !== "undefined" ? performance.now() : 0;
    const result = runMansoubSimulation(scenario);
    const t1 = typeof performance !== "undefined" ? performance.now() : 0;
    return { sim: result, solveUs: Math.max(120, Math.round((t1 - t0) * 1000)) };
  }, [scenario]);

  const targetDebtSeries = useMemo(() => sim.rows.map((r) => r.debtPctGdp), [sim.rows]);
  const targetDarSeries = useMemo(() => sim.rows.map((r) => r.dar95PctGdp), [sim.rows]);

  const animatedDebt = useSpringArray(targetDebtSeries, { stiffness: 220, damping: 24 });
  const animatedDar = useSpringArray(targetDarSeries, { stiffness: 220, damping: 24 });

  const minY = 58;
  const maxY = Math.max(94, Math.ceil((sim.fy30Dar95Pct + 4) / 5) * 5);

  const toX = (idx: number) => PAD_L + (idx / 4) * PLOT_W;
  const toY = (val: number) => PAD_T + ((maxY - val) / (maxY - minY)) * PLOT_H;

  const debtLinePath = animatedDebt
    .map((val, idx) => `${idx === 0 ? "M" : "L"} ${toX(idx).toFixed(1)} ${toY(val).toFixed(1)}`)
    .join(" ");

  const darLinePath = animatedDar
    .map((val, idx) => `${idx === 0 ? "M" : "L"} ${toX(idx).toFixed(1)} ${toY(val).toFixed(1)}`)
    .join(" ");

  const darFanPolygon = [
    ...animatedDar.map((val, idx) => `${toX(idx).toFixed(1)},${toY(val).toFixed(1)}`),
    ...animatedDebt
      .slice()
      .reverse()
      .map((val, revIdx) => {
        const idx = animatedDebt.length - 1 - revIdx;
        return `${toX(idx).toFixed(1)},${toY(val).toFixed(1)}`;
      }),
  ].join(" ");

  const naiveLinePath = NAIVE_PATH.map(
    (val, idx) => `${idx === 0 ? "M" : "L"} ${toX(idx).toFixed(1)} ${toY(val).toFixed(1)}`,
  ).join(" ");

  const ceilY = toY(sim.debtCeilingPct);
  const activeRow = sim.rows[hoverIdx] ?? sim.rows[4];
  const activeX = toX(hoverIdx);
  const activeDebtY = toY(
    mode === "naive" ? (NAIVE_PATH[hoverIdx] ?? 66.2) : (animatedDebt[hoverIdx] ?? sim.fy30DebtPct),
  );

  const handleSvgPointer = (e: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = ((e.clientX - rect.left) / rect.width) * SVG_W;
    const norm = Math.min(1, Math.max(0, (relX - PAD_L) / PLOT_W));
    const idx = Math.min(4, Math.max(0, Math.round(norm * 4)));
    if (idx !== hoverIdx) {
      setHoverIdx(idx);
    }
  };

  const applyPreset = (key: MansoubPresetKey) => {
    playMechanicalTick("snap", soundEnabled);
    setActivePreset(key);
    setScenario({ ...MANSOUB_PRESETS[key], pbDeltaPct: 0 });
  };

  const yTicks: number[] = [];
  for (let y = 60; y <= maxY; y += 10) {
    yTicks.push(y);
  }

  const pbDisplay = (5.0 + (scenario.pbDeltaPct ?? 0)).toFixed(1);
  const lineInk = theme === "dark" ? "#F3F4F6" : "#111315";
  const gridInk = theme === "dark" ? "rgba(255,255,255,0.10)" : "rgba(17,19,21,0.10)";
  const labelInk = theme === "dark" ? "#A0A6B4" : "#525866";

  const tooltipLeftSide = hoverIdx >= 3;
  const tooltipX = tooltipLeftSide ? activeX - 188 : activeX + 14;

  return (
    <section
      id="instrument-02"
      aria-labelledby="heading-instrument-02"
      className="spine-crosshair border-b border-[var(--border-hairline)] px-4 py-7 sm:px-8 sm:py-9"
    >
      {/* Minimal Editorial Top Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-mono text-xs font-semibold text-[var(--ink-tertiary)]">02</span>
          <h2
            id="heading-instrument-02"
            className="m-0 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-xl"
          >
            Mansoub (DEC-03)
          </h2>
          <a
            href={PRINCIPAL_PROFILE.mansoubLiveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-secondary)] no-underline hover:text-[var(--ink-primary)]"
          >
            <span>Live simulator</span>
            <IconArrowUpRight className="h-3 w-3" />
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SpringSegmentedControl
            size="sm"
            ariaLabel="Mansoub solver mode"
            value={mode}
            options={[
              { value: "naive", label: "Naive LLM" },
              { value: "gate", label: "Deterministic Gate" },
            ]}
            onChange={(next) => {
              playMechanicalTick(next === "naive" ? "veto" : "snap", soundEnabled);
              setMode(next);
            }}
          />
          <PatternSchematicTrigger
            open={schematicOpen}
            onToggle={() => setSchematicOpen((o) => !o)}
            soundEnabled={soundEnabled}
          />
        </div>
      </div>

      <p data-intro-copy="true" className="mt-2.5 mb-0 max-w-[68ch] text-sm text-[var(--ink-secondary)]">
        Seven-parameter sovereign debt solver pairing six macroeconomic equations with HiGHS
        optimization and Skewed-t tail risk bounds.
      </p>

      {schematicOpen ? <PatternSchematicPanel kind="mansoub" /> : null}

      {/* Full-Width Direct-Manipulation Trajectory & Vernier Stage */}
      <div className="mt-5 overflow-hidden rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
        {/* Top Bezel: Presets + Live Telemetry */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-well)] px-4 py-3.5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["baseline", "Baseline"],
                ["post_imf", "Post-IMF"],
                ["oil_rate", "Oil + Rate"],
                ["severe", "Severe"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={activePreset === key}
                onClick={() => applyPreset(key)}
                className={`min-h-[32px] rounded-[7px] border px-3 font-mono text-[11px] font-medium transition-colors ${
                  activePreset === key
                    ? "border-[var(--control-active-bg)] bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                FY30 Debt / GDP
              </div>
              <div
                data-testid="mansoub-fy30-debt"
                data-numeric-readout="true"
                className={`font-mono text-lg font-bold tabular-nums ${
                  mode === "gate" && sim.exceedsCeiling
                    ? "text-[var(--signal-crimson)]"
                    : "text-[var(--signal-emerald)]"
                }`}
              >
                {mode === "naive" ? "66.20%" : `${sim.fy30DebtPct.toFixed(2)}%`}
              </div>
            </div>

            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                Skewed-t DaR95
              </div>
              <div
                data-numeric-readout="true"
                className="font-mono text-lg font-bold tabular-nums text-[var(--ink-primary)]"
              >
                {mode === "naive" ? "Unbounded" : `${sim.fy30Dar95Pct.toFixed(2)}%`}
              </div>
            </div>

            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                Primary Bal
              </div>
              <div
                data-numeric-readout="true"
                className="font-mono text-lg font-bold tabular-nums text-[var(--ink-primary)]"
              >
                {pbDisplay}%
              </div>
            </div>

            <div className="hidden sm:block">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                Solve Telemetry
              </div>
              <div
                data-numeric-readout="true"
                className="font-mono text-xs font-semibold tabular-nums text-[var(--ink-secondary)]"
              >
                {MANSOUB_VERIFIED_METRICS.solveTimeMs} ms HiGHS · {solveUs} us
              </div>
            </div>
          </div>
        </div>

        {/* Magnetic Crosshair Morphing SVG Fan Canvas */}
        <div className="bg-[var(--bg-surface)] px-3 pt-3 pb-2 sm:px-4">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            onPointerMove={handleSvgPointer}
            onPointerDown={handleSvgPointer}
            role="img"
            aria-label="Mansoub DEC-03 FY26 to FY30 Debt-to-GDP trajectory and Skewed-t DaR95 fan"
            className="h-auto w-full cursor-crosshair select-none"
          >
            {/* Horizontal Reference Hairlines */}
            {yTicks.map((yVal) => {
              const y = toY(yVal);
              return (
                <g key={yVal}>
                  <line x1={PAD_L} y1={y} x2={SVG_W - PAD_R} y2={y} stroke={gridInk} strokeWidth="1" />
                  <text
                    x={8}
                    y={y + 4}
                    fill={labelInk}
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {`${yVal}%`}
                  </text>
                </g>
              );
            })}

            {/* 69.5% FY30 Ceiling Dashed Reference */}
            <line
              x1={PAD_L}
              y1={ceilY}
              x2={SVG_W - PAD_R}
              y2={ceilY}
              stroke={labelInk}
              strokeWidth="1.25"
              strokeDasharray="5 4"
            />
            <text
              x={PAD_L + 6}
              y={ceilY - 6}
              fill={labelInk}
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              69.5% FY30 CEILING
            </text>

            {mode === "naive" ? (
              <path
                d={naiveLinePath}
                fill="none"
                stroke="var(--signal-crimson-border)"
                strokeWidth="2.5"
                strokeDasharray="4 4"
              />
            ) : (
              <>
                <polygon points={darFanPolygon} fill="rgba(220, 38, 38, 0.13)" />
                <path
                  d={darLinePath}
                  fill="none"
                  stroke="var(--signal-crimson-border)"
                  strokeWidth="1.5"
                />
                <path d={debtLinePath} fill="none" stroke={lineInk} strokeWidth="2.5" />

                {sim.rows.map((row, idx) => {
                  const cx = toX(idx);
                  const cy = toY(animatedDebt[idx] ?? row.debtPctGdp);
                  const above = row.debtPctGdp > sim.debtCeilingPct;
                  return (
                    <circle
                      key={row.fiscalYear}
                      cx={cx}
                      cy={cy}
                      r={idx === hoverIdx ? 5.5 : 4}
                      fill={above ? "var(--signal-crimson-border)" : "var(--signal-emerald)"}
                      stroke="var(--bg-surface)"
                      strokeWidth="1.5"
                    />
                  );
                })}
              </>
            )}

            {/* Magnetic Year Crosshair */}
            <line
              x1={activeX}
              y1={PAD_T}
              x2={activeX}
              y2={SVG_H - PAD_B}
              stroke={labelInk}
              strokeWidth="1"
              strokeDasharray="2 3"
            />
            <circle
              cx={activeX}
              cy={activeDebtY}
              r={7}
              fill="none"
              stroke={lineInk}
              strokeWidth="1.25"
              strokeOpacity="0.45"
            />

            {/* Precision Inline Crosshair Readout Pill */}
            {activeRow ? (
              <g transform={`translate(${tooltipX}, ${PAD_T + 4})`}>
                <rect
                  x="0"
                  y="0"
                  width="174"
                  height="56"
                  rx="7"
                  fill="var(--bg-canvas)"
                  stroke="var(--border-strong)"
                  strokeWidth="1"
                />
                <text
                  x="10"
                  y="17"
                  fill="var(--ink-primary)"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {mode === "naive"
                    ? `${activeRow.fiscalYear} Naive: ${(NAIVE_PATH[hoverIdx] ?? 66.2).toFixed(1)}%`
                    : `${activeRow.fiscalYear}: ${activeRow.debtPctGdp.toFixed(2)}% GDP`}
                </text>
                <text
                  x="10"
                  y="33"
                  fill="var(--ink-secondary)"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {mode === "naive"
                    ? "DaR95 & SFA omitted"
                    : `DaR95 ${activeRow.dar95PctGdp.toFixed(1)}% · ${
                        activeRow.debtPctGdp > sim.debtCeilingPct ? "+" : ""
                      }${(activeRow.debtPctGdp - sim.debtCeilingPct).toFixed(1)}pp`}
                </text>
                <text
                  x="10"
                  y="47"
                  fill="var(--ink-secondary)"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`Space ${activeRow.fiscalSpaceEgpB.toFixed(0)} B EGP`}
                </text>
              </g>
            ) : null}

            {/* X-Axis Fiscal Years */}
            {sim.rows.map((row, idx) => (
              <text
                key={row.fiscalYear}
                x={toX(idx)}
                y={SVG_H - 10}
                textAnchor="middle"
                fill={idx === hoverIdx ? lineInk : labelInk}
                fontWeight={idx === hoverIdx ? "700" : "500"}
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                {row.fiscalYear}
              </text>
            ))}
          </svg>
        </div>

        {/* Bottom Bezel Vernier Tracks (Zero raw HTML range inputs) */}
        <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-well)] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <VernierTrack
            id="mansoub-fx"
            label="FX Shock"
            min={0}
            max={20}
            step={1}
            value={scenario.fxPct}
            formatValue={(v) => `+${v}%`}
            onInteract={() => playMechanicalTick("click", soundEnabled)}
            onChange={(fxPct) => setScenario((prev) => ({ ...prev, fxPct }))}
          />
          <VernierTrack
            id="mansoub-rate"
            label="Policy Rate"
            min={0}
            max={200}
            step={5}
            value={scenario.rateBps}
            formatValue={(v) => `+${v} bps`}
            onInteract={() => playMechanicalTick("click", soundEnabled)}
            onChange={(rateBps) => setScenario((prev) => ({ ...prev, rateBps }))}
          />
          <VernierTrack
            id="mansoub-pb"
            label="Primary Balance"
            min={-2}
            max={2}
            step={0.2}
            value={scenario.pbDeltaPct ?? 0}
            formatValue={(v) => `${(5.0 + v).toFixed(1)}%`}
            onInteract={() => playMechanicalTick("click", soundEnabled)}
            onChange={(pbDeltaPct) => setScenario((prev) => ({ ...prev, pbDeltaPct }))}
          />
          <VernierTrack
            id="mansoub-brent"
            label="Brent Oil"
            min={0}
            max={40}
            step={1}
            value={scenario.brent}
            formatValue={(v) => `+$${v}/bbl`}
            onInteract={() => playMechanicalTick("click", soundEnabled)}
            onChange={(brent) => setScenario((prev) => ({ ...prev, brent }))}
          />
        </div>

        {/* Deterministic Grounding Strip */}
        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 font-mono text-[11px] text-[var(--ink-secondary)]">
          {mode === "naive"
            ? sim.naiveNarrative
            : `FY30 Debt ${sim.fy30DebtPct.toFixed(2)}% (${
                sim.exceedsCeiling ? "ABOVE" : "BELOW"
              } 69.5% ceiling) · ${MANSOUB_VERIFIED_METRICS.officialDocuments} official docs · ${
                MANSOUB_VERIFIED_METRICS.institutions
              } institutions · ${MANSOUB_VERIFIED_METRICS.coreInvariants} invariants.`}
        </div>
      </div>
    </section>
  );
}
