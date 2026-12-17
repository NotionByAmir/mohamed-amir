import { useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import { evaluateForensicsProbe, type GateMode } from "../lib/instruments";
import { IconAlertTriangle, IconShieldCheck } from "./Icons";
import { PatternSchematicPanel, PatternSchematicTrigger } from "./PatternSchematic";
import { SpringSegmentedControl } from "./SpringSegmentedControl";

interface InstrumentForensicsProps {
  soundEnabled: boolean;
}

export function InstrumentForensics({ soundEnabled }: InstrumentForensicsProps) {
  const [mode, setMode] = useState<GateMode>("gate");
  const [flipSignatureByte, setFlipSignatureByte] = useState(true);
  const [injectDsmlLeak, setInjectDsmlLeak] = useState(false);
  const [starveThinkingBudget, setStarveThinkingBudget] = useState(false);
  const [schematicOpen, setSchematicOpen] = useState(false);

  const verdict = evaluateForensicsProbe({
    mode,
    flipSignatureByte,
    injectDsmlLeak,
    starveThinkingBudget,
  });

  const switches = [
    {
      id: "sw-sig",
      code: "CH-01",
      label: "1-Byte Signature Tamper",
      detail: "Mutate sig[len/2]",
      active: flipSignatureByte,
      toggle: () => setFlipSignatureByte((v) => !v),
    },
    {
      id: "sw-dsml",
      code: "CH-02",
      label: "<｜DSML｜> Tool-Wire Leak",
      detail: "Inject internal tag",
      active: injectDsmlLeak,
      toggle: () => setInjectDsmlLeak((v) => !v),
    },
    {
      id: "sw-budget",
      code: "CH-03",
      label: "Thinking Budget Starve",
      detail: "Clamp max_tokens=5",
      active: starveThinkingBudget,
      toggle: () => setStarveThinkingBudget((v) => !v),
    },
  ];

  return (
    <section
      id="instrument-03"
      aria-labelledby="heading-instrument-03"
      className="spine-crosshair border-b border-[var(--border-hairline)] px-4 py-7 sm:px-8 sm:py-9"
    >
      {/* Minimal Editorial Top Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-mono text-xs font-semibold text-[var(--ink-tertiary)]">03</span>
          <h2
            id="heading-instrument-03"
            className="m-0 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-xl"
          >
            API-Forensics
          </h2>
          <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
            Dual-Slot Critic &amp; Gateway Probes
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SpringSegmentedControl
            size="sm"
            ariaLabel="API forensics mode"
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
        Cryptographic signature mutation probes, tool-wire leak scanning, and token-budget clamp
        tests that expose downgraded model relays.
      </p>

      {schematicOpen ? <PatternSchematicPanel kind="forensics" /> : null}

      {/* Unified Matte Dark Hardware Protocol Analyzer Console */}
      <div className="mt-5 overflow-hidden rounded-[12px] border border-[var(--border-strong)] bg-[#111316] text-[#F3F4F6]">
        {/* Hardware Top Bezel */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(255,255,255,0.12)] px-4 py-3">
          <div className="flex items-center gap-2.5 font-mono text-xs">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${
                verdict.verdict === "VERIFIED_FRONTIER" ? "bg-[#34D399]" : "bg-[#EF4444]"
              }`}
            />
            <span className="font-semibold tracking-wider text-[#F3F4F6]">
              AF-03 PROTOCOL ANALYZER
            </span>
            <span data-numeric-readout="true" className="tabular-nums text-[#9CA3AF]">
              HTTP {verdict.statusCode}
            </span>
          </div>

          <div
            data-testid="forensics-verdict"
            className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 font-mono text-xs font-semibold ${
              verdict.verdict === "VERIFIED_FRONTIER"
                ? "bg-[#064E3B] text-[#34D399]"
                : "bg-[#B91C1C] text-[#FFFFFF]"
            }`}
          >
            {verdict.verdict === "VERIFIED_FRONTIER" ? (
              <IconShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <IconAlertTriangle className="h-3.5 w-3.5" />
            )}
            <span>{verdict.verdict}</span>
          </div>
        </div>

        {/* 3 Machined Rocker/Pill Fault Switches Mounted on Analyzer Deck */}
        <div className="grid grid-cols-1 gap-2.5 border-b border-[rgba(255,255,255,0.10)] bg-[#16191E] p-4 md:grid-cols-3">
          {switches.map((sw) => (
            <button
              key={sw.id}
              type="button"
              role="switch"
              aria-checked={sw.active}
              onClick={() => {
                playMechanicalTick(sw.active ? "click" : "veto", soundEnabled);
                sw.toggle();
              }}
              className={`grid min-h-[48px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[8px] border px-3.5 py-2.5 text-left transition-colors ${
                sw.active
                  ? "border-[#EF4444] bg-[#1F1215]"
                  : "border-[rgba(255,255,255,0.12)] bg-[#111316] hover:border-[rgba(255,255,255,0.24)]"
              }`}
            >
              <div className="min-w-0">
                <div className="font-mono text-[10px] text-[#9CA3AF]">
                  {sw.code} · {sw.detail}
                </div>
                <div className="mt-0.5 truncate font-mono text-xs font-medium text-[#F3F4F6]">
                  {sw.label}
                </div>
              </div>
              <span
                className={`rounded-[5px] px-2 py-1 font-mono text-[10px] font-bold ${
                  sw.active
                    ? "bg-[#B91C1C] text-[#FFFFFF]"
                    : "border border-[rgba(255,255,255,0.14)] bg-[#16191E] text-[#9CA3AF]"
                }`}
              >
                {sw.active ? "FAULT" : "CLEAN"}
              </span>
            </button>
          ))}
        </div>

        {/* Recessed OLED Screen: Frame Diff + Check Matrix */}
        <div className="grid grid-cols-1 gap-4 bg-[#0A0B0D] p-4 lg:grid-cols-12">
          <div className="min-w-0 rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#111316] p-3.5 font-mono text-xs lg:col-span-7">
            <div className="font-semibold text-[#F3F4F6]">{verdict.headline}</div>
            <div className="mt-2.5 space-y-1.5 text-[11px] leading-relaxed text-[#A0A6B4]">
              {verdict.traceLines.map((line) => (
                <div
                  key={line}
                  className={
                    line.includes("[FAIL]") || line.includes("[WARN]")
                      ? "text-[#F87171]"
                      : "text-[#34D399]"
                  }
                >
                  {line}
                </div>
              ))}
            </div>
            <div className="mt-3 border-t border-[rgba(255,255,255,0.10)] pt-2.5 text-[11px] text-[#D1D5DB]">
              {verdict.criticSummary}
            </div>
          </div>

          <div className="min-w-0 space-y-2 lg:col-span-5">
            {verdict.checks.map((chk) => (
              <div
                key={chk.probeId}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#111316] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-[#F3F4F6]">{chk.label}</div>
                  <div className="mt-0.5 text-[11px] text-[#9CA3AF]">{chk.observed}</div>
                </div>
                <span
                  className={`rounded-[5px] px-2 py-1 font-mono text-[10px] font-bold ${
                    chk.passed
                      ? "bg-[#064E3B] text-[#34D399]"
                      : "bg-[#B91C1C] text-[#FFFFFF]"
                  }`}
                >
                  {chk.passed ? "PASS" : "FAIL"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
