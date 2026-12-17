import { useEffect, useMemo, useRef, useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import {
  MANSOUB_PRESETS,
  MANSOUB_VERIFIED_METRICS,
  runMansoubSimulation,
  type GateMode,
  type MansoubPresetKey,
  type MansoubScenarioInput,
} from "../lib/instruments";
import { PRINCIPAL_PROFILE } from "../lib/siteConfig";
import { IconArrowUpRight } from "./Icons";
import { PatternSchematic } from "./PatternSchematic";

interface InstrumentMansoubProps {
  soundEnabled: boolean;
  theme: "light" | "dark";
}

export function InstrumentMansoub({ soundEnabled, theme }: InstrumentMansoubProps) {
  const [mode, setMode] = useState<GateMode>("gate");
  const [activePreset, setActivePreset] = useState<MansoubPresetKey>("post_imf");
  const [scenario, setScenario] = useState<MansoubScenarioInput>(MANSOUB_PRESETS.post_imf);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const { sim, solveUs } = useMemo(() => {
    const t0 = typeof performance !== "undefined" ? performance.now() : 0;
    const result = runMansoubSimulation(scenario);
    const t1 = typeof performance !== "undefined" ? performance.now() : 0;
    return { sim: result, solveUs: Math.max(120, Math.round((t1 - t0) * 1000)) };
  }, [scenario]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const padL = 44;
    const padR = 20;
    const padT = 22;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const minY = 58;
    const maxY = Math.max(94, Math.ceil((sim.fy30Dar95Pct + 4) / 5) * 5);

    const toX = (idx: number) => padL + (idx / 4) * plotW;
    const toY = (val: number) => padT + ((maxY - val) / (maxY - minY)) * plotH;

    const gridInk = theme === "dark" ? "rgba(242, 238, 227, 0.14)" : "rgba(27, 36, 35, 0.14)";
    const labelInk = theme === "dark" ? "#B0B8B5" : "#4A5452";
    const lineInk = theme === "dark" ? "#F2EEE3" : "#1B2423";

    // Horizontal reference ticks
    ctx.font = "11px 'JetBrains Mono', monospace";
    for (let yVal = 60; yVal <= maxY; yVal += 10) {
      const y = toY(yVal);
      ctx.strokeStyle = gridInk;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();

      ctx.fillStyle = labelInk;
      ctx.fillText(`${yVal}%`, 6, y + 4);
    }

    // 69.5% FY30 Ceiling Dashed Line
    const ceilY = toY(sim.debtCeilingPct);
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "#B8A56A";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, ceilY);
    ctx.lineTo(w - padR, ceilY);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = theme === "dark" ? "#B8A56A" : "#856318";
    ctx.fillText("69.5% FY30 CEILING", padL + 6, ceilY - 6);

    if (mode === "naive") {
      // Naive LLM flat optimistic line
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = "#C94B35";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      [81.2, 77.0, 73.1, 69.5, 66.2].forEach((val, idx) => {
        const x = toX(idx);
        const y = toY(val);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    } else {
      // Skewed-t DaR95 Tail Band
      ctx.fillStyle = "rgba(201, 75, 53, 0.16)";
      ctx.beginPath();
      sim.rows.forEach((row, idx) => {
        const x = toX(idx);
        const y = toY(row.dar95PctGdp);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      for (let i = sim.rows.length - 1; i >= 0; i--) {
        const row = sim.rows[i];
        if (!row) continue;
        ctx.lineTo(toX(i), toY(row.debtPctGdp));
      }
      ctx.closePath();
      ctx.fill();

      // DaR95 upper boundary
      ctx.strokeStyle = "#C94B35";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      sim.rows.forEach((row, idx) => {
        const x = toX(idx);
        const y = toY(row.dar95PctGdp);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Deterministic Debt Path
      ctx.strokeStyle = lineInk;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      sim.rows.forEach((row, idx) => {
        const x = toX(idx);
        const y = toY(row.debtPctGdp);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Points
      sim.rows.forEach((row, idx) => {
        const x = toX(idx);
        const y = toY(row.debtPctGdp);
        ctx.fillStyle = row.debtPctGdp > sim.debtCeilingPct ? "#C94B35" : "#10B981";
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // X-Axis Fiscal Years
    ctx.fillStyle = labelInk;
    sim.rows.forEach((row, idx) => {
      ctx.fillText(row.fiscalYear, toX(idx) - 14, h - 10);
    });
  }, [sim, mode, theme]);

  const applyPreset = (key: MansoubPresetKey) => {
    playMechanicalTick("snap", soundEnabled);
    setActivePreset(key);
    setScenario(MANSOUB_PRESETS[key]);
  };

  return (
    <section
      id="instrument-02"
      aria-labelledby="heading-instrument-02"
      className="crop-frame rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:p-6"
    >
      <span className="crop-mark crop-tl" aria-hidden="true" />
      <span className="crop-mark crop-tr" aria-hidden="true" />
      <span className="crop-mark crop-bl" aria-hidden="true" />
      <span className="crop-mark crop-br" aria-hidden="true" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Right/Top Narrative + Controls */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-[var(--accent-brass-text)]">
              02 / Mansoub (DEC-03)
            </div>
            <h2
              id="heading-instrument-02"
              className="font-display mt-1 mb-0 text-2xl leading-tight text-[var(--ink-primary)]"
            >
              Post-IMF sovereign fiscal shock &amp; 69.5% debt solver
            </h2>
          </div>

          <p className="m-0 text-sm text-[var(--ink-secondary)]">
            Free-text macro commentary drops Stock-Flow Adjustments and FX debt revaluation.
            Mansoub enforces {MANSOUB_VERIFIED_METRICS.equationsCount} deterministic equations and{" "}
            {MANSOUB_VERIFIED_METRICS.solverEngine} ({MANSOUB_VERIFIED_METRICS.solveTimeMs} ms core
            solve) grounded in {MANSOUB_VERIFIED_METRICS.officialDocuments} official documents across{" "}
            {MANSOUB_VERIFIED_METRICS.institutions} institutions and{" "}
            {MANSOUB_VERIFIED_METRICS.pdfProofs} visual PDF proofs.
          </p>

          {/* [Naive LLM | Deterministic Gate] Switch */}
          <div
            role="group"
            aria-label="Mansoub solver mode"
            className="grid grid-cols-2 gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-1.5"
          >
            <button
              type="button"
              aria-pressed={mode === "naive"}
              onClick={() => {
                playMechanicalTick("veto", soundEnabled);
                setMode("naive");
              }}
              className={`min-h-[40px] rounded-[6px] px-3 py-2 font-mono text-xs font-medium ${
                mode === "naive"
                  ? "bg-[var(--vault-bg)] text-[var(--vault-ink)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              Naive LLM
            </button>
            <button
              type="button"
              aria-pressed={mode === "gate"}
              onClick={() => {
                playMechanicalTick("snap", soundEnabled);
                setMode("gate");
              }}
              className={`min-h-[40px] rounded-[6px] px-3 py-2 font-mono text-xs font-semibold ${
                mode === "gate"
                  ? "bg-[#C94B35] text-[#FAF8F3]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              Deterministic Gate
            </button>
          </div>

          {/* Preset Selector */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                className={`min-h-[38px] rounded-[6px] border px-2.5 py-2 font-mono text-[11px] font-medium ${
                  activePreset === key
                    ? "border-[#C94B35] bg-[#C94B35] text-[#FAF8F3]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-well)] text-[var(--ink-primary)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Interactive Shock Sliders */}
          <div className="space-y-3 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-3.5">
            <div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center text-xs">
                <label htmlFor="mansoub-brent" className="font-medium text-[var(--ink-primary)]">
                  Brent crude shock
                </label>
                <span className="font-mono font-semibold text-[var(--ink-primary)]">
                  +${scenario.brent}/bbl
                </span>
              </div>
              <input
                id="mansoub-brent"
                type="range"
                min={0}
                max={40}
                step={1}
                value={scenario.brent}
                onChange={(e) =>
                  setScenario((prev) => ({ ...prev, brent: Number(e.target.value) }))
                }
                className="ledger-range mt-2"
              />
            </div>

            <div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center text-xs">
                <label htmlFor="mansoub-rate" className="font-medium text-[var(--ink-primary)]">
                  Global policy rate
                </label>
                <span className="font-mono font-semibold text-[var(--ink-primary)]">
                  +{scenario.rateBps} bps
                </span>
              </div>
              <input
                id="mansoub-rate"
                type="range"
                min={0}
                max={200}
                step={5}
                value={scenario.rateBps}
                onChange={(e) =>
                  setScenario((prev) => ({ ...prev, rateBps: Number(e.target.value) }))
                }
                className="ledger-range mt-2"
              />
            </div>

            <div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center text-xs">
                <label htmlFor="mansoub-fx" className="font-medium text-[var(--ink-primary)]">
                  FX depreciation pulse
                </label>
                <span className="font-mono font-semibold text-[var(--ink-primary)]">
                  +{scenario.fxPct}%
                </span>
              </div>
              <input
                id="mansoub-fx"
                type="range"
                min={0}
                max={20}
                step={1}
                value={scenario.fxPct}
                onChange={(e) =>
                  setScenario((prev) => ({ ...prev, fxPct: Number(e.target.value) }))
                }
                className="ledger-range mt-2"
              />
            </div>

            <div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center text-xs">
                <label htmlFor="mansoub-gw" className="font-medium text-[var(--ink-primary)]">
                  Renewables offset ($200M/GW)
                </label>
                <span className="font-mono font-semibold text-[var(--ink-primary)]">
                  +{scenario.renewGw} GW
                </span>
              </div>
              <input
                id="mansoub-gw"
                type="range"
                min={0}
                max={10}
                step={1}
                value={scenario.renewGw}
                onChange={(e) =>
                  setScenario((prev) => ({ ...prev, renewGw: Number(e.target.value) }))
                }
                className="ledger-range mt-2"
              />
            </div>
          </div>

          <PatternSchematic kind="mansoub" soundEnabled={soundEnabled} />

          <a
            href={PRINCIPAL_PROFILE.mansoubLiveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="spring-btn inline-flex min-h-[40px] items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] no-underline"
          >
            <span>Open Mansoub DEC-03 sandbox</span>
            <IconArrowUpRight />
          </a>
        </div>

        {/* Left/Bottom Live Trajectory Canvas & Telemetry */}
        <div className="min-w-0 space-y-3 lg:col-span-7">
          <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-4">
            <div className="grid grid-cols-2 gap-3 pb-3 sm:grid-cols-4">
              <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                <div className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                  FY30 Debt / GDP
                </div>
                <div
                  data-testid="mansoub-fy30-debt"
                  className={`font-mono text-xl font-bold tabular-nums ${
                    mode === "gate" && sim.exceedsCeiling
                      ? "text-[#C94B35]"
                      : "text-[var(--accent-emerald-text)]"
                  }`}
                >
                  {mode === "naive" ? "66.20%" : `${sim.fy30DebtPct.toFixed(2)}%`}
                </div>
              </div>
              <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                <div className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                  Skewed-t DaR95
                </div>
                <div className="font-mono text-xl font-bold tabular-nums text-[var(--ink-primary)]">
                  {mode === "naive" ? "Unbounded" : `${sim.fy30Dar95Pct.toFixed(2)}%`}
                </div>
              </div>
              <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                <div className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                  FY27 Fiscal Space
                </div>
                <div className="font-mono text-xl font-bold tabular-nums text-[var(--ink-primary)]">
                  {sim.fy27FiscalSpaceEgpB.toFixed(0)} B
                </div>
              </div>
              <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                <div className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                  Browser Solve
                </div>
                <div className="font-mono text-xl font-bold tabular-nums text-[var(--accent-brass-text)]">
                  {solveUs} us
                </div>
              </div>
            </div>

            <canvas
              ref={canvasRef}
              width={620}
              height={260}
              aria-label="Mansoub DEC-03 5-year Debt-to-GDP trajectory and DaR95 tail band"
              className="h-[230px] w-full rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            />

            <div className="mt-3 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 font-mono text-xs text-[var(--ink-secondary)]">
              {mode === "naive"
                ? sim.naiveNarrative
                : `Deterministic verdict: FY30 Debt ${sim.fy30DebtPct.toFixed(2)}% (${
                    sim.exceedsCeiling ? "ABOVE" : "BELOW"
                  } 69.5% ceiling) across ${MANSOUB_VERIFIED_METRICS.coreInvariants} invariants and ${
                    MANSOUB_VERIFIED_METRICS.reconciledDivergences
                  } reconciled divergences.`}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
