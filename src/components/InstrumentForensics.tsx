import { useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import { evaluateForensicsProbe, type GateMode } from "../lib/instruments";
import { IconAlertTriangle, IconShieldCheck } from "./Icons";
import { PatternSchematic } from "./PatternSchematic";

interface InstrumentForensicsProps {
  soundEnabled: boolean;
}

export function InstrumentForensics({ soundEnabled }: InstrumentForensicsProps) {
  const [mode, setMode] = useState<GateMode>("gate");
  const [flipSignatureByte, setFlipSignatureByte] = useState(true);
  const [injectDsmlLeak, setInjectDsmlLeak] = useState(false);
  const [starveThinkingBudget, setStarveThinkingBudget] = useState(false);

  const verdict = evaluateForensicsProbe({
    mode,
    flipSignatureByte,
    injectDsmlLeak,
    starveThinkingBudget,
  });

  return (
    <section
      id="instrument-03"
      aria-labelledby="heading-instrument-03"
      className="crop-frame rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:p-6"
    >
      <span className="crop-mark crop-tl" aria-hidden="true" />
      <span className="crop-mark crop-tr" aria-hidden="true" />
      <span className="crop-mark crop-bl" aria-hidden="true" />
      <span className="crop-mark crop-br" aria-hidden="true" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-[var(--accent-brass-text)]">
              03 / API-Forensics &amp; Dual-Slot Critic
            </div>
            <h2
              id="heading-instrument-03"
              className="font-display mt-1 mb-0 text-2xl leading-tight text-[var(--ink-primary)]"
            >
              Cryptographic gateway tamper console
            </h2>
          </div>

          <p className="m-0 text-sm text-[var(--ink-secondary)]">
            Shallow availability pings pass spoofed or silently downgraded model gateways. Flip the
            hardware fault switches below to test cryptographic thinking signatures, wire-delimiter
            leaks, and token-budget billing clamps alongside independent dual-slot diff criticism.
          </p>

          {/* [Naive LLM | Deterministic Gate] Switch */}
          <div
            role="group"
            aria-label="API forensics mode"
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

          {/* 3 Hardware Fault Switches */}
          <div className="space-y-2">
            {[
              {
                id: "sw-sig",
                label: "Flip 1 byte in thinking.signature",
                active: flipSignatureByte,
                toggle: () => setFlipSignatureByte((v) => !v),
              },
              {
                id: "sw-dsml",
                label: "Inject <｜DSML｜> tool-wire leak",
                active: injectDsmlLeak,
                toggle: () => setInjectDsmlLeak((v) => !v),
              },
              {
                id: "sw-budget",
                label: "Starve thinking token budget",
                active: starveThinkingBudget,
                toggle: () => setStarveThinkingBudget((v) => !v),
              },
            ].map((sw) => (
              <button
                key={sw.id}
                type="button"
                role="switch"
                aria-checked={sw.active}
                onClick={() => {
                  playMechanicalTick(sw.active ? "click" : "veto", soundEnabled);
                  sw.toggle();
                }}
                className={`grid min-h-[44px] w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[8px] border px-3.5 py-2.5 text-left ${
                  sw.active
                    ? "border-[#C94B35] bg-[var(--bg-well)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-well)]"
                }`}
              >
                <span className="font-mono text-xs font-medium text-[var(--ink-primary)]">
                  {sw.label}
                </span>
                <span
                  className={`rounded-[6px] px-2.5 py-1 font-mono text-[11px] font-semibold ${
                    sw.active
                      ? "bg-[#C94B35] text-[#FAF8F3]"
                      : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {sw.active ? "FAULT ON" : "CLEAN"}
                </span>
              </button>
            ))}
          </div>

          <PatternSchematic kind="forensics" soundEnabled={soundEnabled} />
        </div>

        {/* Obsidian Vault Protocol Trace Console */}
        <div className="min-w-0 lg:col-span-7">
          <div className="rounded-[8px] border border-[rgba(242,238,227,0.16)] bg-[#17201F] p-4 text-[#F2EEE3]">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-[rgba(242,238,227,0.16)] pb-3">
              <div className="font-mono text-xs uppercase tracking-wider text-[#B0B8B5]">
                Protocol Trace | HTTP {verdict.statusCode}
              </div>
              <div
                data-testid="forensics-verdict"
                className={`inline-flex items-center gap-2 rounded-[6px] px-3 py-1.5 font-mono text-xs font-semibold ${
                  verdict.verdict === "VERIFIED_FRONTIER"
                    ? "bg-[#10B981] text-[#141C1B]"
                    : "bg-[#C94B35] text-[#FAF8F3]"
                }`}
              >
                {verdict.verdict === "VERIFIED_FRONTIER" ? (
                  <IconShieldCheck />
                ) : (
                  <IconAlertTriangle />
                )}
                <span>{verdict.verdict}</span>
              </div>
            </div>

            <div className="mt-3 rounded-[6px] border border-[rgba(242,238,227,0.16)] bg-[#141C1B] p-3 font-mono text-xs">
              <div className="text-[#F2EEE3]">{verdict.headline}</div>
              <div className="mt-2 space-y-1 text-[11px] text-[#B0B8B5]">
                {verdict.traceLines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {verdict.checks.map((chk) => (
                <div
                  key={chk.probeId}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[6px] border border-[rgba(242,238,227,0.16)] bg-[#1C2726] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-semibold text-[#F2EEE3]">
                      {chk.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#B0B8B5]">{chk.observed}</div>
                  </div>
                  <span
                    className={`rounded-[6px] px-2.5 py-1 font-mono text-[10px] font-bold ${
                      chk.passed
                        ? "bg-[#141C1B] text-[#10B981]"
                        : "bg-[#C94B35] text-[#FAF8F3]"
                    }`}
                  >
                    {chk.passed ? "PASS" : "FAIL"}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-[6px] border border-[rgba(242,238,227,0.16)] bg-[#141C1B] px-3 py-2.5 font-mono text-xs text-[#B8A56A]">
              {verdict.criticSummary}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
