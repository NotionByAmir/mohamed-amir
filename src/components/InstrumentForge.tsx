import { useMemo, useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import { type ForgeScenario, evaluateForgeGate } from "../lib/instruments";
import { SYSTEM_BY_ID } from "../lib/systemsRegistry";

interface InstrumentForgeProps {
  soundEnabled: boolean;
  onOpenNotes: () => void;
}

export function InstrumentForge({ soundEnabled, onOpenNotes }: InstrumentForgeProps) {
  const [scenario, setScenario] = useState<ForgeScenario>("verified");
  const state = useMemo(() => evaluateForgeGate(scenario), [scenario]);
  const quarantined = state.quarantined;
  const sys = SYSTEM_BY_ID.forge;

  return (
    <article
      id={sys.domId}
      aria-labelledby="title-forge"
      className="gallery-card flex flex-col justify-between rounded-[22px] p-3.5 sm:p-4"
    >
      {/* Obsidian Fail-Closed Git Worktree Stage */}
      <div
        data-bento-stage="forge"
        className="relative flex min-h-[248px] w-full flex-col justify-between overflow-hidden rounded-[14px] border border-[var(--hw-border)] bg-[#0b0d11] p-4 text-[#f4f4f6] md:flex-1"
      >
        <div className="flex items-center justify-between gap-2">
          <span
            data-testid="forge-status"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium ${
              quarantined
                ? "border-red-400/35 bg-red-500/15 text-[#fecaca]"
                : "border-emerald-400/35 bg-emerald-500/15 text-[#a7f3d0]"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                quarantined ? "bg-[#f87171]" : "bg-[#34d399]"
              }`}
            />
            <span>{quarantined ? "Quarantined" : "Sealed"}</span>
          </span>

          <button
            type="button"
            role="switch"
            aria-checked={quarantined}
            data-testid="forge-toggle"
            onClick={() => {
              const next: ForgeScenario = quarantined ? "verified" : "breach";
              playMechanicalTick(next === "breach" ? "veto" : "seal", soundEnabled);
              setScenario(next);
            }}
            className="spring-btn inline-flex min-h-[34px] items-center rounded-full border border-white/18 bg-[#151921] px-3.5 font-mono text-[11px] font-medium text-[#f4f4f6] hover:border-white/35"
          >
            {quarantined ? "Breach" : "Verified"}
          </button>
        </div>

        {/* Branching Worktree + 3 Concentric Optical Gates */}
        <svg
          viewBox="0 0 460 152"
          className="my-1.5 h-[142px] w-full overflow-visible"
          role="img"
          aria-label={
            quarantined
              ? "Patch quarantined at concentric twin gates while main branch stays untouched"
              : "Patch passing three concentric twin gates and sealing into main branch"
          }
        >
          {/* Lower Main Rail (always intact) */}
          <line
            x1="24"
            y1="116"
            x2="436"
            y2="116"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="24" cy="116" r="4" fill="#93c5fd" />
          <circle
            cx="436"
            cy="116"
            r="4.5"
            fill={quarantined ? "#64748b" : "#34d399"}
          />

          {/* Upper Sandbox Branch Track */}
          <path
            d="M 48 116 C 72 116, 76 52, 108 52 L 348 52"
            fill="none"
            stroke={quarantined ? "rgba(248,113,113,0.45)" : "rgba(52,211,153,0.45)"}
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Merge Return or Quarantine Hold */}
          {quarantined ? (
            <g>
              <line
                x1="278"
                y1="52"
                x2="348"
                y2="52"
                stroke="#f87171"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
              <line
                x1="348"
                y1="38"
                x2="348"
                y2="66"
                stroke="#f87171"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          ) : (
            <g>
              <path
                d="M 348 52 C 384 52, 390 116, 418 116"
                fill="none"
                stroke="#34d399"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M 48 116 C 72 116, 76 52, 108 52 L 348 52 C 384 52, 390 116, 418 116"
                fill="none"
                stroke="#d1fae5"
                strokeWidth="2.4"
                strokeDasharray="18 56"
                strokeLinecap="round"
                className="optical-beam-pulse"
              />
            </g>
          )}

          {/* 3 Concentric Optical Gates */}
          {state.gates.map((gate, idx) => {
            const cx = 138 + idx * 96;
            const cy = 52;
            const color = gate.passed ? "#34d399" : "#f87171";
            return (
              <g key={gate.id}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="20"
                  fill="#0f1218"
                  stroke={color}
                  strokeOpacity="0.28"
                  strokeWidth="1.25"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r="13"
                  fill="#141820"
                  stroke={color}
                  strokeWidth="1.75"
                />
                <circle cx={cx} cy={cy} r="4.5" fill={color} />
                <text
                  x={cx}
                  y={90}
                  textAnchor="middle"
                  fill="#c2c8d4"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {gate.label}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="flex items-center justify-between font-mono text-[11px] text-[#b4bac6]">
          <span>Sandbox</span>
          <span className={quarantined ? "text-[#fecaca]" : "text-[#a7f3d0]"}>
            {state.mainStatus}
          </span>
        </div>
      </div>

      {/* Gallery Plaque */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2
            id="title-forge"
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
