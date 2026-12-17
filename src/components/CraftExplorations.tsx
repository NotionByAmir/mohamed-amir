import { useEffect, useMemo, useRef, useState } from "react";
import { type FoleyKind, playMechanicalTick } from "../lib/audioFoley";
import { buildZwjKashidaParts, measureArabicBaselineMetrics } from "../lib/kashida";
import { useSpringNumber } from "../lib/motion";
import { PRINCIPAL_PROFILE, SITE_URL } from "../lib/siteConfig";
import { IconArrowUpRight, IconCodeFile, IconCopy } from "./Icons";

interface CraftExplorationsProps {
  onOpenMarkdown: () => void;
  onCopyCurl: () => void;
}

const FOLEY_PADS: readonly { kind: FoleyKind; label: string; tone: string }[] = [
  { kind: "switch", label: "Switch", tone: "1520 Hz" },
  { kind: "detent", label: "Detent", tone: "1180 Hz" },
  { kind: "harmonic", label: "Harmonic", tone: "980 Hz" },
  { kind: "seal", label: "Seal", tone: "420 Hz" },
];

export function CraftExplorations({
  onOpenMarkdown,
  onCopyCurl,
}: CraftExplorationsProps) {
  const [gapTarget, setGapTarget] = useState(28);
  const [hoveringBezier, setHoveringBezier] = useState(false);
  const [activePad, setActivePad] = useState<FoleyKind | null>(null);
  const [curlCopied, setCurlCopied] = useState(false);
  const [metrics, setMetrics] = useState(() => ({ baselineY: 22.8, strokeWidth: 2.5 }));
  const scrubberRef = useRef<HTMLDivElement | null>(null);

  const animatedGap = useSpringNumber(gapTarget, { stiffness: 240, damping: 22 });
  const parts = useMemo(() => buildZwjKashidaParts(), []);

  useEffect(() => {
    let alive = true;
    const updateMetrics = () => {
      if (!alive) return;
      setMetrics(measureArabicBaselineMetrics());
    };
    updateMetrics();
    if (typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(updateMetrics);
    }
    return () => {
      alive = false;
    };
  }, []);

  const updateGapFromPointer = (clientX: number) => {
    const rect = scrubberRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    // RTL reading direction: dragging left widens the calligraphic stretch naturally,
    // and dragging right contracts or also responds intuitively by distance from center/edge.
    const ratio = Math.max(0, Math.min(1, (rect.right - clientX) / rect.width));
    setGapTarget(Math.round(8 + ratio * 84));
  };

  const w = Math.max(8, animatedGap);
  const y = metrics.baselineY;
  const bow = Math.min(4.2, (w - 8) * 0.045);
  const strokePath = `M 0 ${y.toFixed(1)} C ${(w * 0.34).toFixed(1)} ${(y + bow).toFixed(1)}, ${(w * 0.66).toFixed(1)} ${(y + bow).toFixed(1)}, ${w.toFixed(1)} ${y.toFixed(1)}`;

  const handlePadTrigger = (kind: FoleyKind) => {
    playMechanicalTick(kind, true);
    setActivePad(kind);
    window.setTimeout(() => {
      setActivePad((cur) => (cur === kind ? null : cur));
    }, 180);
  };

  return (
    <section id="craft" aria-labelledby="craft-heading" className="mt-14">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2
          id="craft-heading"
          className="m-0 text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
        >
          Craft &amp;{" "}
          <span className="font-display italic font-semibold">Explorations</span>
        </h2>
        <span className="font-mono text-xs text-[var(--ink-secondary)]">Three small studies</span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Study 01: ZWJ Arabic Bezier Kashida Stretcher */}
        <article className="gallery-card flex flex-col justify-between rounded-[20px] p-4">
          <div
            ref={scrubberRef}
            role="slider"
            tabIndex={0}
            data-testid="kashida-scrubber"
            aria-label="Stretch Arabic Bezier kashida"
            aria-valuemin={8}
            aria-valuemax={92}
            aria-valuenow={Math.round(gapTarget)}
            onMouseEnter={() => setHoveringBezier(true)}
            onMouseLeave={() => setHoveringBezier(false)}
            onPointerDown={(e) => {
              setHoveringBezier(true);
              playMechanicalTick("detent", false);
              updateGapFromPointer(e.clientX);
            }}
            onPointerMove={(e) => {
              if (e.buttons === 1) {
                updateGapFromPointer(e.clientX);
              }
            }}
            onPointerUp={() => setHoveringBezier(false)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                e.preventDefault();
                setGapTarget((g) => Math.min(92, g + 12));
              } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                e.preventDefault();
                setGapTarget((g) => Math.max(8, g - 12));
              }
            }}
            className="flex min-h-[144px] cursor-ew-resize flex-col items-center justify-center rounded-[13px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3 py-4 select-none touch-pan-y"
          >
            <div
              dir="rtl"
              lang="ar"
              data-testid="kashida-word"
              className="font-arabic inline-flex items-baseline text-[34px] font-semibold leading-none text-[var(--ink-primary)]"
            >
              <span>{parts.rightSegment}</span>
              <svg
                width={w}
                height={34}
                viewBox={`0 0 ${w.toFixed(1)} 34`}
                className="mx-[-2px] shrink-0 self-center overflow-visible"
                aria-hidden="true"
              >
                <path
                  d={strokePath}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={metrics.strokeWidth}
                  strokeLinecap="round"
                />
                {hoveringBezier ? (
                  <g className="text-[var(--accent-primary)]">
                    <line
                      x1="0"
                      y1={y}
                      x2={(w * 0.34).toFixed(1)}
                      y2={(y + bow + 4).toFixed(1)}
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeOpacity="0.6"
                    />
                    <line
                      x1={w.toFixed(1)}
                      y1={y}
                      x2={(w * 0.66).toFixed(1)}
                      y2={(y + bow + 4).toFixed(1)}
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeOpacity="0.6"
                    />
                    <circle cx="0" cy={y} r="2.2" fill="currentColor" />
                    <circle cx={w} cy={y} r="2.2" fill="currentColor" />
                  </g>
                ) : null}
              </svg>
              <span>{parts.leftSegment}</span>
              <bdi
                dir="ltr"
                data-numeric-readout="true"
                className="ms-2.5 font-mono text-xs font-medium text-[var(--ink-secondary)] tabular-nums"
              >
                {parts.year}
              </bdi>
            </div>

            <div className="mt-3 font-mono text-[11px] text-[var(--ink-secondary)]">
              Drag or arrow to stretch
            </div>
          </div>

          <div className="mt-3.5 px-0.5">
            <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)]">
              ZWJ Arabic Kashida
            </h3>
            <p className="mt-1 mb-0 text-xs text-[var(--ink-secondary)]">
              Zero-width joiner shaping with a canvas-measured Bezier stroke.
            </p>
          </div>
        </article>

        {/* Study 02: Tactile Watchmaker Sound Pad */}
        <article className="gallery-card flex flex-col justify-between rounded-[20px] p-4">
          <div className="grid min-h-[144px] grid-cols-2 gap-2 rounded-[13px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-2.5">
            {FOLEY_PADS.map((pad) => {
              const pressed = activePad === pad.kind;
              return (
                <button
                  key={pad.kind}
                  type="button"
                  data-testid={`foley-pad-${pad.kind}`}
                  onClick={() => handlePadTrigger(pad.kind)}
                  className={`spring-btn flex flex-col items-start justify-between rounded-[9px] border px-3 py-2 text-left transition-colors ${
                    pressed
                      ? "border-[var(--control-active-bg)] bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <span className="text-xs font-semibold">{pad.label}</span>
                  <span
                    data-numeric-readout="true"
                    className={`font-mono text-[10px] tabular-nums ${
                      pressed ? "opacity-85" : "text-[var(--ink-secondary)]"
                    }`}
                  >
                    {pad.tone}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3.5 px-0.5">
            <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)]">
              Watchmaker Foley
            </h3>
            <p className="mt-1 mb-0 text-xs text-[var(--ink-secondary)]">
              Synthesized sub-20 ms mechanical clicks on user gesture.
            </p>
          </div>
        </article>

        {/* Study 03: Machine-Readable Soul (Agent .md) */}
        <article className="gallery-card flex flex-col justify-between rounded-[20px] p-4">
          <div className="flex min-h-[144px] flex-col justify-between rounded-[13px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-3">
            <div className="space-y-1 font-mono text-[11px] leading-relaxed text-[var(--ink-secondary)]">
              <div className="font-semibold text-[var(--ink-primary)]"># {PRINCIPAL_PROFILE.name}</div>
              <div>&gt; {PRINCIPAL_PROFILE.role}</div>
              <div className="truncate">GET /llms.txt · Accept: text/markdown</div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="craft-open-md"
                onClick={onOpenMarkdown}
                className="spring-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[var(--control-active-bg)] px-3 font-mono text-[11px] font-medium text-[var(--control-active-ink)]"
              >
                <IconCodeFile className="h-3.5 w-3.5" />
                <span>Open .md</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onCopyCurl();
                  setCurlCopied(true);
                  window.setTimeout(() => setCurlCopied(false), 1800);
                }}
                className="spring-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 font-mono text-[11px] font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
              >
                <IconCopy className="h-3.5 w-3.5" />
                <span>{curlCopied ? "Copied" : "Copy curl"}</span>
              </button>

              <a
                href="/llms.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[34px] items-center gap-1 px-1.5 font-mono text-[11px] text-[var(--ink-secondary)] no-underline hover:text-[var(--ink-primary)]"
                aria-label="Open raw llms.txt"
              >
                <span>/llms.txt</span>
                <IconArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="mt-3.5 px-0.5">
            <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)]">
              Agent Markdown
            </h3>
            <p className="mt-1 mb-0 text-xs text-[var(--ink-secondary)]">
              Edge content negotiation serving {SITE_URL.replace(/^https?:\/\//, "")}.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
