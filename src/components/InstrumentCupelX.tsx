import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import {
  cupelxReducer,
  type CupelxStage,
  type CupelxTrack,
  type GateMode,
} from "../lib/instruments";
import { useSpringNumber } from "../lib/motion";
import { PRINCIPAL_PROFILE } from "../lib/siteConfig";
import { IconArrowUpRight, IconCrosshair, IconShieldCheck } from "./Icons";
import { PatternSchematicPanel, PatternSchematicTrigger } from "./PatternSchematic";
import { SpringSegmentedControl } from "./SpringSegmentedControl";

interface InstrumentCupelXProps {
  soundEnabled: boolean;
}

function formatUsd(value: number): string {
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function stageToScanPct(stage: CupelxStage): number {
  if (stage === 0) return 14;
  if (stage === 1) return 52;
  return 88;
}

function scanPctToStage(pct: number): CupelxStage {
  if (pct < 34) return 0;
  if (pct < 68) return 1;
  return 2;
}

export function InstrumentCupelX({ soundEnabled }: InstrumentCupelXProps) {
  const [mode, setMode] = useState<GateMode>("gate");
  const [track, setTrack] = useState<CupelxTrack>("freight");
  const [stage, setStage] = useState<CupelxStage>(2);
  const [scanPct, setScanPct] = useState<number>(88);
  const [schematicOpen, setSchematicOpen] = useState(false);

  const loupeRailRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const state = cupelxReducer(mode, track, stage);
  const animatedPayable = useSpringNumber(state.netPayableUsd, {
    stiffness: 380,
    damping: 38,
  });

  const applyStage = (next: CupelxStage) => {
    setStage(next);
    setScanPct(stageToScanPct(next));
  };

  const updateScanFromClientX = (clientX: number) => {
    const rail = loupeRailRef.current;
    if (!rail) return;
    const rect = rail.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    setScanPct(pct);
    const nextStage = scanPctToStage(pct);
    if (nextStage !== stage) {
      playMechanicalTick("snap", soundEnabled);
      setStage(nextStage);
    }
  };

  const handleLoupePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (mode === "naive") return;
    draggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failures.
    }
    updateScanFromClientX(e.clientX);
  };

  const handleLoupePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || mode === "naive") return;
    if (e.pointerType === "mouse" && (e.buttons & 1) === 0) {
      draggingRef.current = false;
      return;
    }
    updateScanFromClientX(e.clientX);
  };

  const handleLoupePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore synthetic capture release failures.
    }
  };

  const handleLoupeKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (mode === "naive") return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      const next: CupelxStage = stage === 0 ? 1 : 2;
      playMechanicalTick("snap", soundEnabled);
      applyStage(next);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      const next: CupelxStage = stage === 2 ? 1 : 0;
      playMechanicalTick("click", soundEnabled);
      applyStage(next);
    }
  };

  const stageLabels =
    track === "freight"
      ? (["0: Raw Bill", "1: EIR Free Days", "2: Receipt Audit"] as const)
      : (["0: Raw Packet", "1: Lot Match Hold", "2: MKT + Claim"] as const);

  return (
    <section
      id="instrument-01"
      aria-labelledby="heading-instrument-01"
      className="spine-crosshair border-b border-[var(--border-hairline)] px-4 py-7 sm:px-8 sm:py-9"
    >
      {/* Minimal Editorial Top Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-mono text-xs font-semibold text-[var(--ink-tertiary)]">01</span>
          <h2
            id="heading-instrument-01"
            className="m-0 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-xl"
          >
            CupelX
          </h2>
          <a
            href={PRINCIPAL_PROFILE.cupelxUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-secondary)] no-underline hover:text-[var(--ink-primary)]"
          >
            <span>cupelx.com</span>
            <IconArrowUpRight className="h-3 w-3" />
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SpringSegmentedControl
            size="sm"
            ariaLabel="CupelX verification mode"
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
        Bounding-box OCR feeds deterministic freight detention, receipt, and pharmaceutical CoA
        verification rules before ERP draft generation.
      </p>

      {schematicOpen ? <PatternSchematicPanel kind="cupelx" /> : null}

      {/* Full-Width Direct-Manipulation Optical Loupe & Odometer Stage */}
      <div className="mt-5 overflow-hidden rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
        {/* Specimen Header + Spring Odometer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-well)] px-4 py-3.5">
          <div className="min-w-0 space-y-2">
            <div className="font-mono text-[11px] text-[var(--ink-secondary)]">
              Specimen {state.packetId}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={track === "freight"}
                onClick={() => {
                  playMechanicalTick("click", soundEnabled);
                  setTrack("freight");
                }}
                className={`min-h-[34px] rounded-[7px] border px-3 font-mono text-xs font-medium transition-colors ${
                  track === "freight"
                    ? "border-[var(--control-active-bg)] bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                #MAEU992810 Freight
              </button>
              <button
                type="button"
                aria-pressed={track === "pharma"}
                onClick={() => {
                  playMechanicalTick("click", soundEnabled);
                  setTrack("pharma");
                }}
                className={`min-h-[34px] rounded-[7px] border px-3 font-mono text-xs font-medium transition-colors ${
                  track === "pharma"
                    ? "border-[var(--control-active-bg)] bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                #INV-2604 Pharma CoA
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                Net Approved Payable
              </div>
              <div
                data-testid="cupelx-net-payable"
                data-numeric-readout="true"
                className={`font-mono text-2xl font-bold tracking-tight tabular-nums sm:text-[28px] ${
                  state.heldOrCutUsd > 0 && mode === "gate"
                    ? "text-[var(--signal-crimson)]"
                    : "text-[var(--ink-primary)]"
                }`}
              >
                {formatUsd(animatedPayable)}
              </div>
            </div>

            {state.heldOrCutUsd > 0 && mode === "gate" ? (
              <div
                data-numeric-readout="true"
                className="rounded-[7px] border border-[var(--signal-crimson-border)] bg-[var(--signal-crimson-bg)] px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums text-[var(--signal-crimson)]"
              >
                {track === "pharma"
                  ? `${formatUsd(state.heldOrCutUsd)} hold`
                  : `-${formatUsd(state.heldOrCutUsd)} cut`}
              </div>
            ) : (
              <div
                data-numeric-readout="true"
                className="rounded-[7px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs font-medium tabular-nums text-[var(--ink-secondary)]"
              >
                {mode === "naive" ? "Unchecked" : "Clean"}
              </div>
            )}
          </div>
        </div>

        {/* Optical Reticle Scan Bar (Pointer Drag + Stage Notches) */}
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--ink-secondary)]">
              <IconCrosshair className="h-3.5 w-3.5" />
              <span>Optical verification sweep (drag reticle or step)</span>
            </span>
            <div className="flex flex-wrap gap-1">
              {([0, 1, 2] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={mode === "naive"}
                  aria-pressed={mode === "gate" && stage === s}
                  onClick={() => {
                    playMechanicalTick("snap", soundEnabled);
                    applyStage(s);
                  }}
                  className={`min-h-[30px] rounded-[6px] border px-2.5 font-mono text-[11px] font-medium transition-colors ${
                    mode === "naive"
                      ? "cursor-not-allowed border-[var(--border-hairline)] bg-[var(--bg-well)] text-[var(--ink-secondary)] opacity-55"
                      : stage === s
                        ? "border-[var(--control-active-bg)] bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-well)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {stageLabels[s]}
                </button>
              ))}
            </div>
          </div>

          <div
            ref={loupeRailRef}
            role="slider"
            tabIndex={mode === "naive" ? -1 : 0}
            aria-label="Optical discrepancy sweep stage"
            aria-valuemin={0}
            aria-valuemax={2}
            aria-valuenow={stage}
            aria-valuetext={stageLabels[stage]}
            aria-disabled={mode === "naive"}
            onPointerDown={handleLoupePointerDown}
            onPointerMove={handleLoupePointerMove}
            onPointerUp={handleLoupePointerUp}
            onPointerCancel={() => {
              draggingRef.current = false;
            }}
            onKeyDown={handleLoupeKeyDown}
            style={{ touchAction: "none" }}
            className={`relative flex h-[28px] items-center rounded-[7px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3 ${
              mode === "naive" ? "cursor-not-allowed opacity-55" : "cursor-ew-resize"
            }`}
          >
            <div className="relative h-[4px] w-full rounded-full bg-[var(--border-hairline)]">
              <div
                aria-hidden="true"
                className="absolute inset-y-0 left-0 rounded-full bg-[var(--ink-primary)] transition-all duration-150"
                style={{ width: `${mode === "naive" ? 100 : scanPct}%` }}
              />
              <span
                aria-hidden="true"
                className={`absolute top-1/2 h-[18px] w-[10px] -translate-x-1/2 -translate-y-1/2 rounded-[3px] border border-[var(--bg-surface)] shadow-xs transition-all duration-150 ${
                  mode === "gate" && state.heldOrCutUsd > 0
                    ? "bg-[var(--signal-crimson-border)]"
                    : "bg-[var(--ink-primary)]"
                }`}
                style={{ left: `${mode === "naive" ? 100 : scanPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Document Voucher Lines with Optical Reticle Overlay */}
        <div className="p-4">
          <div className="relative space-y-2">
            {/* Soft Optical Scan Band (scoped strictly to voucher lines) */}
            {mode === "gate" ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 left-0 z-10 h-5 border-y border-[var(--signal-crimson-border)]/45 bg-[var(--signal-crimson-bg)]/45 transition-all duration-200 ease-[var(--spring-ease)]"
                style={{
                  top: `${Math.min(84, Math.max(4, Math.round(scanPct * 0.78)))}%`,
                }}
              />
            ) : null}

            {state.lines.map((line, idx) => {
              const targetStage: CupelxStage = idx === 0 ? 1 : idx === 1 ? 1 : 2;
              return (
                <button
                  key={line.id}
                  type="button"
                  disabled={mode === "naive"}
                  onClick={() => {
                    if (mode === "naive") return;
                    playMechanicalTick("snap", soundEnabled);
                    applyStage(targetStage);
                  }}
                  className={`relative z-20 grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[8px] px-3.5 py-2.5 text-left transition-colors ${
                    line.flagged
                      ? "border-2 border-[var(--signal-crimson-border)] bg-[var(--signal-crimson-bg)]"
                      : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink-primary)]">
                        {line.ruleRef}
                      </span>
                      <span className="text-xs font-semibold text-[var(--ink-primary)]">
                        {line.label}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-[var(--ink-secondary)]">{line.note}</div>
                  </div>

                  <div data-numeric-readout="true" className="text-right font-mono text-xs tabular-nums">
                    <div
                      className={
                        line.flagged
                          ? "text-[var(--ink-secondary)] line-through"
                          : "font-semibold text-[var(--ink-primary)]"
                      }
                    >
                      {formatUsd(line.billedUsd)}
                    </div>
                    {line.flagged ? (
                      <div className="font-bold text-[var(--signal-crimson)]">
                        {formatUsd(line.approvedUsd)}
                      </div>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 3-Way GL Split or Pharma MKT Telemetry */}
          {state.glSplit ? (
            <div className="mt-3 grid grid-cols-1 gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 font-mono text-xs sm:grid-cols-3">
              <div>
                <div className="text-[10px] text-[var(--ink-secondary)]">GRN Clear (2115)</div>
                <div data-numeric-readout="true" className="font-semibold tabular-nums text-[var(--ink-primary)]">
                  {formatUsd(state.glSplit.grnClearUsd)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--ink-secondary)]">Sold COGS (5110)</div>
                <div data-numeric-readout="true" className="font-semibold tabular-nums text-[var(--ink-primary)]">
                  {formatUsd(state.glSplit.soldCogsUsd)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--ink-secondary)]">Open Stock Landed</div>
                <div data-numeric-readout="true" className="font-semibold tabular-nums text-[var(--ink-primary)]">
                  {formatUsd(state.glSplit.openInventoryUsd)}
                </div>
              </div>
            </div>
          ) : null}

          {state.pharmaMetrics ? (
            <div className="mt-3 grid grid-cols-1 gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 font-mono text-xs sm:grid-cols-3">
              <div>
                <div className="text-[10px] text-[var(--ink-secondary)]">Haynes MKT</div>
                <div data-numeric-readout="true" className="font-semibold tabular-nums text-[var(--ink-primary)]">
                  {state.pharmaMetrics.mktCelsius} C (peak {state.pharmaMetrics.peakCelsius} C)
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--ink-secondary)]">Wire Hold</div>
                <div data-numeric-readout="true" className="font-semibold tabular-nums text-[var(--signal-crimson)]">
                  {formatUsd(state.pharmaMetrics.wireHoldUsd)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--ink-secondary)]">ICC-A + Tender</div>
                <div data-numeric-readout="true" className="font-semibold tabular-nums text-[var(--signal-emerald)]">
                  {formatUsd(state.pharmaMetrics.claimUsd)}
                </div>
              </div>
            </div>
          ) : null}

          {/* Layered Emil-Style Verification Toast */}
          <div className="relative mt-3">
            <div
              aria-hidden="true"
              className="mx-3 h-1.5 rounded-b-[8px] border border-t-0 border-[var(--border-hairline)] bg-[var(--bg-well)]"
            />
            <div className="-mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-xs">
              <span
                className={
                  mode === "naive"
                    ? "text-[var(--signal-crimson)]"
                    : state.heldOrCutUsd > 0
                      ? "text-[var(--signal-emerald)]"
                      : "text-[var(--ink-secondary)]"
                }
              >
                <IconShieldCheck className="h-4 w-4" />
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-primary)]">
                {state.toastMessage}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
