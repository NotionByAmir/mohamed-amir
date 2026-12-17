import { useEffect, useMemo, useRef, useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import {
  AMIRFLOW_METRICS,
  type CupelxStage,
  type CupelxTrack,
  type ForgeScenario,
  MANSOUB_PRESETS,
  MANSOUB_VERIFIED_METRICS,
  type MansoubPresetKey,
  type QuantRegime,
  type StudioMode,
  type UiaTargetRef,
  cupelxReducer,
  evaluateAmirFlowStep,
  evaluateForensicsProbe,
  evaluateForgeGate,
  evaluateQuantMicrostructure,
  evaluateStudioTimeline,
  runMansoubSimulation,
} from "../lib/instruments";
import { useSpringNumber } from "../lib/motion";
import { SUPPORTED_ERPS } from "../lib/siteConfig";
import { SYSTEM_BY_ID, type SystemId } from "../lib/systemsRegistry";
import { IconArrowUpRight, IconClose } from "./Icons";
import { ForensicsPrismStage } from "./InstrumentForensics";
import { PatternSchematicPanel } from "./PatternSchematic";

export type SheetProjectId = SystemId;

interface EngineeringSheetProps {
  project: SheetProjectId | null;
  paletteOpen: boolean;
  soundEnabled: boolean;
  onClose: () => void;
}

function formatCurrency(usd: number): string {
  return `$${usd.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function EngineeringSheet({
  project,
  paletteOpen,
  soundEnabled,
  onClose,
}: EngineeringSheetProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const [cupelxTrack, setCupelxTrack] = useState<CupelxTrack>("freight");
  const [cupelxStage, setCupelxStage] = useState<CupelxStage>(2);
  const [mansoubPreset, setMansoubPreset] = useState<MansoubPresetKey>("post_imf");
  const [quantRegime, setQuantRegime] = useState<QuantRegime>("pocket");
  const [forgeScenario, setForgeScenario] = useState<ForgeScenario>("verified");
  const [studioMode, setStudioMode] = useState<StudioMode>("cinema");
  const [flipSig, setFlipSig] = useState(true);
  const [dsmlLeak, setDsmlLeak] = useState(false);
  const [tokenClamp, setTokenClamp] = useState(false);
  const [uiaTarget, setUiaTarget] = useState<UiaTargetRef>("edit_04");

  useEffect(() => {
    if (!project) return;
    openerRef.current = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => closeBtnRef.current?.focus(), 10);

    const onKeyDown = (e: KeyboardEvent) => {
      if (paletteOpen) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'button, a[href], input, [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => !el.hasAttribute("disabled"));
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      openerRef.current?.focus?.();
    };
  }, [project, paletteOpen, onClose]);

  const cupelxState = useMemo(
    () => cupelxReducer("gate", cupelxTrack, cupelxStage),
    [cupelxTrack, cupelxStage],
  );
  const animatedPayable = useSpringNumber(cupelxState.netPayableUsd, {
    stiffness: 260,
    damping: 26,
  });

  const mansoubSim = useMemo(
    () => runMansoubSimulation(MANSOUB_PRESETS[mansoubPreset]),
    [mansoubPreset],
  );

  const quantSim = useMemo(
    () => evaluateQuantMicrostructure(quantRegime, 0.46),
    [quantRegime],
  );

  const forgeSim = useMemo(() => evaluateForgeGate(forgeScenario), [forgeScenario]);
  const studioSim = useMemo(() => evaluateStudioTimeline(0.62, studioMode), [studioMode]);

  const forensicsVerdict = useMemo(
    () =>
      evaluateForensicsProbe({
        mode: "gate",
        flipSignatureByte: flipSig,
        injectDsmlLeak: dsmlLeak,
        starveThinkingBudget: tokenClamp,
      }),
    [flipSig, dsmlLeak, tokenClamp],
  );

  const amirFlowState = useMemo(
    () => evaluateAmirFlowStep("gate", 2, uiaTarget),
    [uiaTarget],
  );

  if (!project) return null;

  const meta = SYSTEM_BY_ID[project];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-title"
      data-testid="engineering-sheet"
      data-sheet-project={project}
      className="fixed inset-0 z-[45] flex justify-end bg-[rgba(10,11,13,0.62)] backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="sheet-panel-enter flex h-full w-full max-w-[560px] flex-col overflow-y-auto border-l border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
              Engineering Field Notes · {meta.num}
            </div>
            <h2
              id="sheet-title"
              className="mt-1 mb-0 text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
            >
              {meta.sheetTitle}
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            data-testid="sheet-close-btn"
            onClick={() => {
              playMechanicalTick("click", soundEnabled);
              onClose();
            }}
            aria-label="Close engineering sheet"
            className="spring-btn inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-well)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 mb-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {meta.sheetSummary}
        </p>

        {/* Bespoke Vector SVG Architecture Schematic */}
        <PatternSchematicPanel kind={project} />

        {/* Verified Telemetry & Architectural Specs */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {meta.specs.map((spec) => (
            <div
              key={spec.label}
              className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2"
            >
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                {spec.label}
              </div>
              <div
                data-numeric-readout="true"
                className="mt-0.5 font-mono text-xs font-semibold text-[var(--ink-primary)] tabular-nums"
              >
                {spec.value}
              </div>
            </div>
          ))}
        </div>

        {/* Project-Specific Deterministic Workbench */}
        <div className="mt-4 rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
          {project === "cupelx" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium text-[var(--ink-primary)]">
                  Deterministic Voucher Check
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playMechanicalTick("click", soundEnabled);
                      setCupelxTrack("freight");
                      setCupelxStage(2);
                    }}
                    className={`min-h-[32px] rounded-full px-3 font-mono text-[11px] font-medium ${
                      cupelxTrack === "freight"
                        ? "bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                        : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    #MAEU992810
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playMechanicalTick("veto", soundEnabled);
                      setCupelxTrack("pharma");
                      setCupelxStage(2);
                    }}
                    className={`min-h-[32px] rounded-full px-3 font-mono text-[11px] font-medium ${
                      cupelxTrack === "pharma"
                        ? "bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                        : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    #INV-2604
                  </button>
                </div>
              </div>

              <div className="flex items-baseline justify-between rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5">
                <span className="font-mono text-xs text-[var(--ink-secondary)]">Net Approved</span>
                <span
                  data-testid="cupelx-net-payable"
                  data-numeric-readout="true"
                  className="font-mono text-lg font-semibold text-[var(--ink-primary)] tabular-nums"
                >
                  {formatCurrency(animatedPayable)}
                </span>
              </div>

              <div className="space-y-1.5">
                {cupelxState.lines.map((line) => (
                  <div
                    key={line.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[var(--ink-primary)]">{line.label}</div>
                      <div className="truncate font-mono text-[11px] text-[var(--ink-secondary)]">
                        {line.note}
                      </div>
                    </div>
                    <div
                      data-numeric-readout="true"
                      className="font-mono text-xs font-semibold text-[var(--ink-primary)] tabular-nums"
                    >
                      {formatCurrency(line.approvedUsd)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="font-mono text-[11px] text-[var(--ink-secondary)]">
                Supported ERPs: {SUPPORTED_ERPS.join(" · ")}
              </div>
            </div>
          ) : null}

          {project === "mansoub" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["baseline", "Baseline"],
                    ["post_imf", "Post-IMF"],
                    ["oil_rate", "Oil & Rates"],
                    ["severe", "Severe"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      playMechanicalTick("click", soundEnabled);
                      setMansoubPreset(key);
                    }}
                    className={`min-h-[32px] rounded-full px-3 font-mono text-[11px] font-medium ${
                      mansoubPreset === key
                        ? "bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                        : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2">
                  <div className="text-[10px] text-[var(--ink-secondary)]">FY30 Debt</div>
                  <div data-numeric-readout="true" className="mt-0.5 font-semibold tabular-nums">
                    {mansoubSim.fy30DebtPct.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2">
                  <div className="text-[10px] text-[var(--ink-secondary)]">DaR95 Tail</div>
                  <div data-numeric-readout="true" className="mt-0.5 font-semibold tabular-nums">
                    {mansoubSim.fy30Dar95Pct.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2">
                  <div className="text-[10px] text-[var(--ink-secondary)]">Core Solve</div>
                  <div data-numeric-readout="true" className="mt-0.5 font-semibold tabular-nums">
                    {MANSOUB_VERIFIED_METRICS.solveTimeMs} ms
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {project === "quant" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["pocket", "HVN Pocket"],
                    ["sweep", "Stoikov Lift"],
                    ["veto", "VPIN / Hawkes Veto"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      playMechanicalTick(key === "veto" ? "veto" : "click", soundEnabled);
                      setQuantRegime(key);
                    }}
                    className={`min-h-[32px] rounded-full px-3 font-mono text-[11px] font-medium ${
                      quantRegime === key
                        ? "bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                        : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2">
                  <div className="text-[10px] text-[var(--ink-secondary)]">OBI Balance</div>
                  <div data-numeric-readout="true" className="mt-0.5 font-semibold tabular-nums">
                    {quantSim.orderImbalancePct > 0 ? "+" : ""}
                    {quantSim.orderImbalancePct}%
                  </div>
                </div>
                <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2">
                  <div className="text-[10px] text-[var(--ink-secondary)]">VPIN Toxicity</div>
                  <div data-numeric-readout="true" className="mt-0.5 font-semibold tabular-nums">
                    {quantSim.flowToxicityPct}%
                  </div>
                </div>
                <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2">
                  <div className="text-[10px] text-[var(--ink-secondary)]">Gate State</div>
                  <div className="mt-0.5 font-semibold">
                    {quantSim.vetoActive ? "VETO" : "OPEN"}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {project === "forge" ? (
            <div className="space-y-3">
              <div className="flex gap-1.5">
                {(
                  [
                    ["verified", "Verified Patch"],
                    ["breach", "Boundary Breach"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      playMechanicalTick(key === "breach" ? "veto" : "seal", soundEnabled);
                      setForgeScenario(key);
                    }}
                    className={`min-h-[32px] rounded-full px-3 font-mono text-[11px] font-medium ${
                      forgeScenario === key
                        ? "bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                        : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 font-mono text-xs text-[var(--ink-primary)]">
                {forgeSim.verdictCode}: {forgeSim.mainStatus}
              </div>
            </div>
          ) : null}

          {project === "studio" ? (
            <div className="space-y-3">
              <div className="flex gap-1.5">
                {(
                  [
                    ["cinema", "60fps Cinema Seeker"],
                    ["voice", "Voice-Diff Pass"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      playMechanicalTick("harmonic", soundEnabled);
                      setStudioMode(key);
                    }}
                    className={`min-h-[32px] rounded-full px-3 font-mono text-[11px] font-medium ${
                      studioMode === key
                        ? "bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                        : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div
                data-numeric-readout="true"
                className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 font-mono text-xs text-[var(--ink-primary)] tabular-nums"
              >
                {studioSim.activePassLabel} · Frame {studioSim.frameNumber} ({studioSim.timecode}) ·{" "}
                {studioSim.voiceRulesCount} voice / {studioSim.visualRulesCount} visual rules
              </div>
            </div>
          ) : null}

          {project === "forensics" ? (
            <div className="space-y-4">
              <ForensicsPrismStage soundEnabled={soundEnabled} />

              <div className="flex flex-wrap gap-2">
                {[
                  ["Signature Tamper", flipSig, () => setFlipSig((v) => !v)],
                  ["Wire Leak", dsmlLeak, () => setDsmlLeak((v) => !v)],
                  ["Token Clamp", tokenClamp, () => setTokenClamp((v) => !v)],
                ].map(([label, active, toggle]) => (
                  <button
                    key={String(label)}
                    type="button"
                    role="switch"
                    aria-checked={Boolean(active)}
                    onClick={() => {
                      playMechanicalTick("switch", soundEnabled);
                      (toggle as () => void)();
                    }}
                    className={`min-h-[32px] rounded-full px-3 font-mono text-[11px] font-medium ${
                      active
                        ? "bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                        : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {String(label)}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs">
                <span className="text-[var(--ink-secondary)]">Verdict</span>
                <span
                  data-testid="forensics-verdict"
                  data-numeric-readout="true"
                  className="font-semibold text-[var(--ink-primary)] tabular-nums"
                >
                  {forensicsVerdict.verdict} (HTTP {forensicsVerdict.statusCode})
                </span>
              </div>

              <div className="space-y-1.5">
                {forensicsVerdict.checks.map((c) => (
                  <div
                    key={c.probeId}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-[11px]"
                  >
                    <div className="min-w-0 truncate text-[var(--ink-secondary)]">
                      <span className="font-semibold text-[var(--ink-primary)]">{c.label}:</span>{" "}
                      {c.observed}
                    </div>
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {c.passed ? "PASS" : "BLOCKED"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {project === "amirflow" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playMechanicalTick("click", soundEnabled);
                    setUiaTarget("edit_04");
                  }}
                  className={`min-h-[32px] rounded-full px-3 font-mono text-[11px] font-medium ${
                    uiaTarget === "edit_04"
                      ? "bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                      : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                  }`}
                >
                  Standard Editor (@ref:edit_04)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playMechanicalTick("veto", soundEnabled);
                    setUiaTarget("pwd_01");
                  }}
                  className={`min-h-[32px] rounded-full px-3 font-mono text-[11px] font-medium ${
                    uiaTarget === "pwd_01"
                      ? "bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                      : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                  }`}
                >
                  Password Input (IsPassword=true)
                </button>
              </div>

              <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 font-mono text-xs text-[var(--ink-primary)]">
                {amirFlowState.uiaAction}: {amirFlowState.uiaNote}
              </div>

              <div className="font-mono text-[11px] text-[var(--ink-secondary)]">
                {AMIRFLOW_METRICS.installerMb} MB installer · {AMIRFLOW_METRICS.idleRamMb} MB RAM ·{" "}
                {AMIRFLOW_METRICS.alignmentMs} ms alignment · {AMIRFLOW_METRICS.rustTestsPassed}/
                {AMIRFLOW_METRICS.rustTestsTotal} Rust tests
              </div>
            </div>
          ) : null}

          {project === "dialect" || project === "ocr" || project === "distiller" ? (
            <div className="space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
                Deterministic Verification Invariants
              </div>
              {meta.invariants.map((inv) => (
                <div
                  key={inv}
                  className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-[11px] text-[var(--ink-primary)]"
                >
                  {inv}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* Invariants Footer for Bento items */}
        {project !== "dialect" && project !== "ocr" && project !== "distiller" ? (
          <div className="mt-4 space-y-1.5">
            {meta.invariants.map((inv) => (
              <div
                key={inv}
                className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3 py-2 font-mono text-[11px] text-[var(--ink-secondary)]"
              >
                {inv}
              </div>
            ))}
          </div>
        ) : null}

        {meta.externalUrl ? (
          <div className="mt-5 flex justify-end">
            <a
              href={meta.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="spring-btn inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[var(--control-active-bg)] px-4 text-xs font-medium text-[var(--control-active-ink)] no-underline"
            >
              <span>{meta.externalLabel}</span>
              <IconArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        ) : null}
      </div>
    </div>
  );
}
