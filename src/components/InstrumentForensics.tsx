import { useMemo, useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import { evaluateForensicsProbe } from "../lib/instruments";

interface InstrumentForensicsProps {
  soundEnabled: boolean;
  onOpenNotes: () => void;
}

export function InstrumentForensics({
  soundEnabled,
  onOpenNotes,
}: InstrumentForensicsProps) {
  const [spoofed, setSpoofed] = useState(false);

  const probe = useMemo(
    () =>
      evaluateForensicsProbe({
        mode: "gate",
        flipSignatureByte: spoofed,
        injectDsmlLeak: false,
        starveThinkingBudget: false,
      }),
    [spoofed],
  );

  const blocked = probe.verdict === "BLOCKED_TAMPER_FAIL";

  return (
    <article
      id="work-forensics"
      aria-labelledby="title-forensics"
      className="gallery-card flex flex-col justify-between rounded-[22px] p-3.5 sm:p-4"
    >
      {/* Sculptural Optical Signature Prism Stage */}
      <div className="relative flex min-h-[240px] w-full flex-col justify-between overflow-hidden rounded-[14px] border border-[var(--hw-border)] bg-[#0b0d11] p-4 text-[#f4f4f6]">
        <div className="flex items-center justify-between gap-2">
          <span
            data-testid="forensics-surface-status"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium ${
              blocked
                ? "border-red-400/35 bg-red-500/15 text-[#fecaca]"
                : "border-emerald-400/35 bg-emerald-500/15 text-[#a7f3d0]"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                blocked ? "bg-[#f87171]" : "bg-[#34d399]"
              }`}
            />
            <span>{blocked ? "Tamper Blocked" : "Authentic"}</span>
          </span>

          <button
            type="button"
            role="switch"
            aria-checked={spoofed}
            data-testid="forensics-prism-toggle"
            onClick={() => {
              const next = !spoofed;
              playMechanicalTick(next ? "veto" : "seal", soundEnabled);
              setSpoofed(next);
            }}
            className="spring-btn inline-flex min-h-[34px] items-center rounded-full border border-white/18 bg-[#151921] px-3.5 font-mono text-[11px] font-medium text-[#f4f4f6] hover:border-white/35"
          >
            {spoofed ? "Spoofed Proxy" : "Authentic Model"}
          </button>
        </div>

        {/* Geometric Light-Path Refraction Sculpture */}
        <svg
          viewBox="0 0 340 132"
          className="my-2 h-[126px] w-full overflow-visible"
          role="img"
          aria-label={
            blocked
              ? "Optical beam fractured at cryptographic prism node"
              : "Coherent optical beam passing through cryptographic prism"
          }
        >
          <defs>
            <radialGradient id="prismGlow" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={blocked ? "rgba(248,113,113,0.34)" : "rgba(52,211,153,0.3)"}
              />
              <stop offset="100%" stopColor="rgba(11,13,17,0)" />
            </radialGradient>
          </defs>

          <circle cx="170" cy="66" r="56" fill="url(#prismGlow)" />

          {/* Incoming Beam */}
          <line
            x1="20"
            y1="66"
            x2="142"
            y2="66"
            stroke="#93c5fd"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="20" cy="66" r="3.5" fill="#93c5fd" />

          {/* Outgoing Beam(s) */}
          {blocked ? (
            <g stroke="#f87171" strokeLinecap="round">
              <line x1="196" y1="66" x2="294" y2="28" strokeWidth="2.2" strokeDasharray="5 4" />
              <line x1="196" y1="66" x2="314" y2="66" strokeWidth="1.4" strokeOpacity="0.45" strokeDasharray="3 5" />
              <line x1="196" y1="66" x2="288" y2="108" strokeWidth="2" strokeDasharray="5 4" />
              <circle cx="294" cy="28" r="3" fill="#f87171" />
            </g>
          ) : (
            <g>
              <line
                x1="198"
                y1="66"
                x2="318"
                y2="66"
                stroke="#34d399"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <circle cx="318" cy="66" r="4" fill="#34d399" />
            </g>
          )}

          {/* Central Faceted Prism */}
          <polygon
            points="170,28 202,66 170,104 138,66"
            fill="#141820"
            stroke={blocked ? "#f87171" : "#6ee7b7"}
            strokeWidth="1.8"
          />
          <polygon
            points="170,40 190,66 170,92 150,66"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
          />
        </svg>

        <div className="flex items-center justify-between font-mono text-[11px] text-[#b4bac6]">
          <span>Signature Prism</span>
          <span className="text-[#e5e7eb]">{blocked ? "Beam fractured" : "Seal intact"}</span>
        </div>
      </div>

      {/* Gallery Plaque */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2
            id="title-forensics"
            className="m-0 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
          >
            API-Forensics
          </h2>
          <p className="mt-1 mb-0 text-sm text-[var(--ink-secondary)]">
            Spots spoofed proxy models by probing signature integrity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            playMechanicalTick("snap", soundEnabled);
            onOpenNotes();
          }}
          className="spring-btn inline-flex min-h-[38px] shrink-0 items-center rounded-full bg-[var(--control-active-bg)] px-4 text-xs font-medium text-[var(--control-active-ink)]"
        >
          Field Notes
        </button>
      </div>
    </article>
  );
}
