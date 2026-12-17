import { useMemo, useRef, useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import { type StudioMode, evaluateStudioTimeline } from "../lib/instruments";
import { useSpringArray } from "../lib/motion";
import { SYSTEM_BY_ID } from "../lib/systemsRegistry";

interface InstrumentStudioProps {
  soundEnabled: boolean;
  onOpenNotes: () => void;
}

export function InstrumentStudio({ soundEnabled, onOpenNotes }: InstrumentStudioProps) {
  const [mode, setMode] = useState<StudioMode>("cinema");
  const [frameRatio, setFrameRatio] = useState(0.62);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const state = useMemo(
    () => evaluateStudioTimeline(frameRatio, mode),
    [frameRatio, mode],
  );
  const animatedPulses = useSpringArray(state.pulseHeights, { stiffness: 250, damping: 24 });

  const updateFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setFrameRatio(ratio);
  };

  const sys = SYSTEM_BY_ID.studio;
  const isCinema = mode === "cinema";

  return (
    <article
      id={sys.domId}
      aria-labelledby="title-studio"
      className="gallery-card flex flex-col justify-between rounded-[22px] p-3.5 sm:p-4"
    >
      {/* Obsidian Voice-to-60fps Keyframe Stage */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        data-bento-stage="studio"
        data-testid="studio-scrubber"
        aria-label="Scrub voice-to-frame timeline"
        aria-valuemin={1}
        aria-valuemax={240}
        aria-valuenow={state.frameNumber}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          playMechanicalTick("detent", soundEnabled);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          if (e.buttons === 1 || e.pointerType === "mouse") {
            updateFromClientX(e.clientX);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            playMechanicalTick("click", soundEnabled);
            setFrameRatio((r) => Math.max(0, Number((r - 0.1).toFixed(2))));
          } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            playMechanicalTick("click", soundEnabled);
            setFrameRatio((r) => Math.min(1, Number((r + 0.1).toFixed(2))));
          }
        }}
        className="relative flex min-h-[248px] w-full cursor-ew-resize flex-col justify-between overflow-hidden rounded-[14px] border border-[var(--hw-border)] bg-[#0b0d11] p-4 text-[#f4f4f6] select-none touch-pan-y md:flex-1"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-[#b4bac6]">60fps Stage</span>
          <button
            type="button"
            data-testid="studio-mode-btn"
            onClick={(e) => {
              e.stopPropagation();
              playMechanicalTick("harmonic", soundEnabled);
              setMode((m) => (m === "cinema" ? "voice" : "cinema"));
            }}
            className="spring-btn inline-flex min-h-[32px] items-center rounded-full border border-white/18 bg-[#151921] px-3 font-mono text-[11px] font-medium text-[#f4f4f6] hover:border-white/35"
          >
            {isCinema ? "Cinema" : "Voice"}
          </button>
        </div>

        {/* Spoken Rhythm Morph -> Locked 16:10 Frame + Critic Badges */}
        <svg
          viewBox="0 0 340 144"
          className="my-1.5 h-[136px] w-full overflow-visible"
          aria-hidden="true"
        >
          {/* Left: Voice Pulse Bars */}
          {animatedPulses.map((amp, idx) => {
            const x = 18 + idx * 10;
            const barH = Math.max(10, amp * 74);
            const y = 66 - barH / 2;
            return (
              <rect
                key={idx}
                x={x}
                y={y}
                width="5.5"
                height={barH}
                rx="2.75"
                fill={isCinema ? "#60a5fa" : "#34d399"}
                fillOpacity={0.35 + amp * 0.55}
              />
            );
          })}

          {/* Optical Transition Arc */}
          <path
            d={`M 142 66 C 162 ${isCinema ? 44 : 84}, 172 ${isCinema ? 44 : 84}, 188 66`}
            fill="none"
            stroke="rgba(255,255,255,0.3)"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />

          {/* Right: 16:10 Keyframe Frame + Bezier Calligraphy Arc */}
          <rect
            x="192"
            y="22"
            width="130"
            height="82"
            rx="9"
            fill="#131720"
            stroke={isCinema ? "#60a5fa" : "rgba(255,255,255,0.22)"}
            strokeWidth={isCinema ? "1.75" : "1.25"}
          />
          <path
            d={`M 212 76 C 236 ${76 - frameRatio * 34}, 274 ${36 + frameRatio * 24}, 302 52`}
            fill="none"
            stroke="#6ee7b7"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle
            cx={212 + frameRatio * 90}
            cy={66 - Math.sin(frameRatio * Math.PI) * 14}
            r="3.5"
            fill="#93c5fd"
          />

          {/* Two Compounding Critic Pills inside SVG */}
          <g transform="translate(18, 114)">
            <rect
              x="0"
              y="0"
              width="86"
              height="22"
              rx="11"
              fill="rgba(255,255,255,0.06)"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1"
            />
            <text
              x="43"
              y="14.5"
              textAnchor="middle"
              fill="#e5e7eb"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              153 voice
            </text>
          </g>
          <g transform="translate(114, 114)">
            <rect
              x="0"
              y="0"
              width="92"
              height="22"
              rx="11"
              fill="rgba(255,255,255,0.06)"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1"
            />
            <text
              x="46"
              y="14.5"
              textAnchor="middle"
              fill="#e5e7eb"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              178 visual
            </text>
          </g>
        </svg>

        <div className="flex items-center justify-between font-mono text-[11px] text-[#b4bac6]">
          <span>Scrub</span>
          <span
            data-testid="studio-frame-readout"
            data-numeric-readout="true"
            className="text-[#e5e7eb] tabular-nums"
          >
            Frame {state.frameNumber} · {state.activePassLabel}
          </span>
        </div>
      </div>

      {/* Gallery Plaque */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2
            id="title-studio"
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
