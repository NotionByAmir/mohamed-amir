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
      {/* Obsidian Optical Signature Prism Stage */}
      <div
        data-bento-stage="forensics"
        className="relative flex min-h-[240px] w-full flex-col justify-between overflow-hidden rounded-[14px] border border-[var(--hw-border)] bg-[#0b0d11] p-4 text-[#f4f4f6]"
      >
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

        {/* Multi-Layered Glass Refraction Sculpture */}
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
            <linearGradient id="prismGlassGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="rgba(255,255,255,0.14)" />
              <stop offset="50%" stopColor="rgba(147,197,253,0.06)" />
              <stop offset="100%" stopColor="rgba(11,13,17,0.72)" />
            </linearGradient>
          </defs>

          {/* Subtle Optical Bench Reference Hairlines */}
          <line x1="20" y1="22" x2="20" y2="110" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <line x1="318" y1="22" x2="318" y2="110" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <line
            x1="20"
            y1="66"
            x2="318"
            y2="66"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
            strokeDasharray="2 4"
          />

          <circle cx="170" cy="66" r="56" fill="url(#prismGlow)" />

          {/* Incoming Beam + Traveling Light Pulse */}
          <line
            x1="20"
            y1="66"
            x2="138"
            y2="66"
            stroke="#93c5fd"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <line
            x1="20"
            y1="66"
            x2="138"
            y2="66"
            stroke="#e0f2fe"
            strokeWidth="2.4"
            strokeDasharray="16 58"
            strokeLinecap="round"
            className="optical-beam-pulse"
          />
          <circle cx="20" cy="66" r="3.5" fill="#93c5fd" />

          {/* Outgoing Beam(s) */}
          {blocked ? (
            <g strokeLinecap="round">
              <line x1="196" y1="66" x2="294" y2="26" stroke="#f87171" strokeWidth="2.2" strokeDasharray="5 4" />
              <line
                x1="196"
                y1="66"
                x2="294"
                y2="26"
                stroke="#fecaca"
                strokeWidth="2"
                strokeDasharray="12 50"
                className="optical-beam-pulse"
              />
              <line x1="196" y1="66" x2="314" y2="66" stroke="#f87171" strokeWidth="1.3" strokeOpacity="0.4" strokeDasharray="3 5" />
              <line x1="196" y1="66" x2="290" y2="108" stroke="#f87171" strokeWidth="2" strokeDasharray="5 4" />
              <circle cx="294" cy="26" r="3" fill="#f87171" />
              <circle cx="290" cy="108" r="2.5" fill="#f87171" fillOpacity="0.8" />
            </g>
          ) : (
            <g strokeLinecap="round">
              <line
                x1="202"
                y1="66"
                x2="318"
                y2="66"
                stroke="#34d399"
                strokeWidth="2.6"
              />
              <line
                x1="202"
                y1="66"
                x2="318"
                y2="66"
                stroke="#d1fae5"
                strokeWidth="2.6"
                strokeDasharray="18 56"
                className="optical-beam-pulse"
              />
              <circle cx="318" cy="66" r="6.5" fill="none" stroke="#34d399" strokeOpacity="0.35" strokeWidth="1.2" />
              <circle cx="318" cy="66" r="3.8" fill="#34d399" />
            </g>
          )}

          {/* Multi-Plane Glass Refraction Prism */}
          <polygon
            points={blocked ? "165,24 198,62 165,100 132,62" : "170,24 204,66 170,108 136,66"}
            fill="rgba(255,255,255,0.03)"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
          />
          <polygon
            points={blocked ? "175,30 206,68 175,104 143,68" : "170,30 200,66 170,102 140,66"}
            fill="url(#prismGlassGrad)"
            stroke={blocked ? "#f87171" : "#6ee7b7"}
            strokeWidth="1.75"
          />
          <polygon
            points="170,42 189,66 170,90 151,66"
            fill="none"
            stroke="rgba(255,255,255,0.24)"
            strokeWidth="1"
          />
          <line
            x1="152"
            y1="52"
            x2="170"
            y2="32"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.2"
            strokeLinecap="round"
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
          className="spring-btn inline-flex min-h-[36px] shrink-0 items-center rounded-full border border-[var(--border-hairline)] bg-transparent px-3.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
        >
          Field notes
        </button>
      </div>
    </article>
  );
}
