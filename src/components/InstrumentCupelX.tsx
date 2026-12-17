import { useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import {
  cupelxReducer,
  type CupelxStage,
  type CupelxTrack,
  type GateMode,
} from "../lib/instruments";
import { PRINCIPAL_PROFILE, SUPPORTED_ERPS } from "../lib/siteConfig";
import { CupelXMonogramBadge, IconArrowUpRight, IconShieldCheck } from "./Icons";
import { PatternSchematic } from "./PatternSchematic";

interface InstrumentCupelXProps {
  soundEnabled: boolean;
}

function formatUsd(value: number): string {
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function InstrumentCupelX({ soundEnabled }: InstrumentCupelXProps) {
  const [mode, setMode] = useState<GateMode>("gate");
  const [track, setTrack] = useState<CupelxTrack>("freight");
  const [stage, setStage] = useState<CupelxStage>(2);

  const state = cupelxReducer(mode, track, stage);

  return (
    <section
      id="instrument-01"
      aria-labelledby="heading-instrument-01"
      className="crop-frame rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:p-6"
    >
      <span className="crop-mark crop-tl" aria-hidden="true" />
      <span className="crop-mark crop-tr" aria-hidden="true" />
      <span className="crop-mark crop-bl" aria-hidden="true" />
      <span className="crop-mark crop-br" aria-hidden="true" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left 60-Second Architecture Brief */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
            <CupelXMonogramBadge />
            <div className="min-w-0">
              <div className="font-mono text-xs uppercase tracking-widest text-[var(--accent-brass-text)]">
                01 / CupelX
              </div>
              <h2
                id="heading-instrument-01"
                className="font-display m-0 text-2xl leading-tight text-[var(--ink-primary)]"
              >
                Pre-payment optical invoice and CoA gate
              </h2>
            </div>
          </div>

          <p className="m-0 text-sm text-[var(--ink-secondary)]">
            Freight forwarder surcharges, container detention inside terminal free days, and
            invoice-to-CoA lot mismatches drain cash before AP notices. CupelX extracts line items
            by bounding box and delegates every deduction and ERP entry to deterministic rules.
          </p>

          <div className="space-y-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-3 text-xs">
            <div>
              <span className="font-mono font-semibold text-[var(--ink-primary)]">
                Refusal boundary:
              </span>{" "}
              <span className="text-[var(--ink-secondary)]">
                Holds wire release on Lot 2604B1 vs CoA 260481 ($48,000.00) and never posts raw
                journal overrides to locked GL 1410.
              </span>
            </div>
            <div>
              <span className="font-mono font-semibold text-[var(--ink-primary)]">
                Supported ERPs:
              </span>{" "}
              <span className="text-[var(--ink-secondary)]">
                {SUPPORTED_ERPS.join(", ")}
              </span>
            </div>
          </div>

          {/* [Naive LLM | Deterministic Gate] Mode Toggle */}
          <div className="space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
              Verification mode
            </div>
            <div
              role="group"
              aria-label="CupelX verification mode"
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
          </div>

          <PatternSchematic kind="cupelx" soundEnabled={soundEnabled} />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <a
              href={PRINCIPAL_PROFILE.cupelxChallengeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="spring-btn inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[8px] bg-[#C94B35] px-3.5 py-2 text-xs font-semibold text-[#FAF8F3] no-underline"
            >
              <span>Try live #MAEU992810 challenge</span>
              <IconArrowUpRight />
            </a>
            <a
              href={PRINCIPAL_PROFILE.cupelxUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="spring-btn inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] no-underline"
            >
              <span>Inspect CupelX platform</span>
              <IconArrowUpRight />
            </a>
          </div>
        </div>

        {/* Right Playable Instrument: Uncoated Ivory Archival Paper Specimen */}
        <div className="min-w-0 space-y-3 lg:col-span-7">
          <div className="rounded-[8px] border border-[#D6D1C4] bg-[#F3F0E8] p-4 text-[#1B2423]">
            {/* Specimen Top Controls */}
            <div className="grid grid-cols-1 gap-3 border-b border-[#D6D1C4] pb-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#4A5452]">
                  Archival specimen | {state.packetId}
                </div>
                <div className="mt-1 flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={track === "freight"}
                    onClick={() => {
                      playMechanicalTick("click", soundEnabled);
                      setTrack("freight");
                    }}
                    className={`min-h-[36px] rounded-[6px] border px-3 py-1.5 font-mono text-xs font-medium ${
                      track === "freight"
                        ? "border-[#17201F] bg-[#17201F] text-[#F2EEE3]"
                        : "border-[#D6D1C4] bg-[#FAF8F3] text-[#1B2423]"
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
                    className={`min-h-[36px] rounded-[6px] border px-3 py-1.5 font-mono text-xs font-medium ${
                      track === "pharma"
                        ? "border-[#17201F] bg-[#17201F] text-[#F2EEE3]"
                        : "border-[#D6D1C4] bg-[#FAF8F3] text-[#1B2423]"
                    }`}
                  >
                    #INV-2604 Pharma CoA
                  </button>
                </div>
              </div>

              <div className="rounded-[8px] border border-[#D6D1C4] bg-[#FAF8F3] px-3.5 py-2 text-right">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#4A5452]">
                  Net approved payable
                </div>
                <div
                  data-testid="cupelx-net-payable"
                  className="font-mono text-2xl font-bold tabular-nums text-[#C94B35]"
                >
                  {formatUsd(state.netPayableUsd)}
                </div>
              </div>
            </div>

            {/* Scrub Stage Buttons */}
            <div className="mt-3 space-y-2">
              <div className="grid grid-cols-3 gap-2">
                {([0, 1, 2] as const).map((s) => {
                  const labels =
                    track === "freight"
                      ? ["0: Raw Bill", "1: EIR Free Days", "2: Receipt Audit"]
                      : ["0: Raw Packet", "1: Lot Match Hold", "2: MKT + Claim"];
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={mode === "naive"}
                      aria-pressed={mode === "gate" && stage === s}
                      onClick={() => {
                        playMechanicalTick("snap", soundEnabled);
                        setStage(s);
                      }}
                      className={`min-h-[38px] rounded-[6px] border px-2.5 py-2 font-mono text-[11px] font-medium ${
                        mode === "naive"
                          ? "cursor-not-allowed border-[#D6D1C4] bg-[#EAE5D9] text-[#4A5452] opacity-60"
                          : stage === s
                            ? "border-[#C94B35] bg-[#C94B35] text-[#FAF8F3]"
                            : "border-[#D6D1C4] bg-[#FAF8F3] text-[#1B2423] hover:border-[#1B2423]"
                      }`}
                    >
                      {labels[s]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optical Red-Pen Line Items */}
            <div className="mt-3 space-y-2">
              {state.lines.map((line) => (
                <div
                  key={line.id}
                  className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[8px] px-3 py-2.5 ${
                    line.flagged
                      ? "border-2 border-[#C94B35] bg-[#FAEDEB]"
                      : "border border-[#D6D1C4] bg-[#FAF8F3]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-[6px] border border-[#D6D1C4] bg-[#F3F0E8] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1B2423]">
                        {line.ruleRef}
                      </span>
                      <span className="text-xs font-semibold text-[#1B2423]">
                        {line.label}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-[#4A5452]">{line.note}</div>
                  </div>
                  <div className="text-right font-mono text-xs tabular-nums">
                    <div className={line.flagged ? "text-[#4A5452] line-through" : "text-[#1B2423] font-semibold"}>
                      {formatUsd(line.billedUsd)}
                    </div>
                    {line.flagged ? (
                      <div className="font-bold text-[#C94B35]">
                        {formatUsd(line.approvedUsd)}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            {/* GL Split / Pharma MKT Footer */}
            {state.glSplit ? (
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-[8px] border border-[#D6D1C4] bg-[#FAF8F3] p-3 font-mono text-xs">
                <div>
                  <div className="text-[10px] text-[#4A5452]">GRN Clear (2115)</div>
                  <div className="font-semibold text-[#1B2423]">
                    {formatUsd(state.glSplit.grnClearUsd)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#4A5452]">Sold COGS (5110)</div>
                  <div className="font-semibold text-[#1B2423]">
                    {formatUsd(state.glSplit.soldCogsUsd)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#4A5452]">Open Stock Landed</div>
                  <div className="font-semibold text-[#1B2423]">
                    {formatUsd(state.glSplit.openInventoryUsd)}
                  </div>
                </div>
              </div>
            ) : null}

            {state.pharmaMetrics ? (
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-[8px] border border-[#D6D1C4] bg-[#FAF8F3] p-3 font-mono text-xs">
                <div>
                  <div className="text-[10px] text-[#4A5452]">Haynes MKT</div>
                  <div className="font-semibold text-[#1B2423]">
                    {state.pharmaMetrics.mktCelsius} C (peak {state.pharmaMetrics.peakCelsius} C)
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#4A5452]">Wire Hold</div>
                  <div className="font-semibold text-[#C94B35]">
                    {formatUsd(state.pharmaMetrics.wireHoldUsd)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#4A5452]">ICC-A + Tender</div>
                  <div className="font-semibold text-[#0F766E]">
                    {formatUsd(state.pharmaMetrics.claimUsd)}
                  </div>
                </div>
              </div>
            ) : null}

            {/* Verification Toast Strip */}
            <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-[8px] border border-[#D6D1C4] bg-[#17201F] px-3 py-2.5 text-xs text-[#F2EEE3]">
              <span className={mode === "naive" ? "text-[#F0715B]" : "text-[#10B981]"}>
                <IconShieldCheck />
              </span>
              <span className="font-mono text-[11px]">{state.toastMessage}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
