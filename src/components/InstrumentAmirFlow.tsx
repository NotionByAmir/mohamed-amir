import { useEffect, useRef, useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import {
  AMIRFLOW_METRICS,
  evaluateAmirFlowStep,
  type AmirFlowStage,
  type GateMode,
  type UiaTargetRef,
} from "../lib/instruments";
import { IconMic, IconShieldCheck } from "./Icons";
import { PatternSchematic } from "./PatternSchematic";

interface InstrumentAmirFlowProps {
  soundEnabled: boolean;
}

export function InstrumentAmirFlow({ soundEnabled }: InstrumentAmirFlowProps) {
  const [mode, setMode] = useState<GateMode>("gate");
  const [stage, setStage] = useState<AmirFlowStage>(2);
  const [targetRef, setTargetRef] = useState<UiaTargetRef>("edit_04");
  const [capsulePos, setCapsulePos] = useState({ x: 24, y: 20 });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, startX: 0, startY: 0, originX: 24, originY: 20 });
  const stageAreaRef = useRef<HTMLDivElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const flow = evaluateAmirFlowStep(mode, stage, targetRef);

  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let phase = 0;

    const renderWave = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const bars = 24;
      const barW = 4;
      const gap = (w - bars * barW) / (bars - 1);

      for (let i = 0; i < bars; i++) {
        const amp =
          mode === "gate"
            ? 0.28 + 0.68 * Math.abs(Math.sin(phase * 1.4 + i * 0.45))
            : 0.22 + 0.25 * Math.abs(Math.cos(phase + i * 0.3));
        const bh = Math.max(4, Math.round(amp * (h - 6)));
        const x = i * (barW + gap);
        const y = Math.round((h - bh) / 2);
        ctx.fillStyle = i >= 6 && i <= 15 && stage >= 1 && mode === "gate" ? "#C94B35" : "#F2EEE3";
        ctx.fillRect(x, y, barW, bh);
      }
    };

    const tick = () => {
      phase += 0.08;
      renderWave();
      rafId = window.requestAnimationFrame(tick);
    };

    renderWave();
    if (!prefersReduced) {
      rafId = window.requestAnimationFrame(tick);
    }
    return () => window.cancelAnimationFrame(rafId);
  }, [mode, stage]);

  const clampCapsulePos = (nextX: number, nextY: number) => {
    const area = stageAreaRef.current;
    const maxX = area ? Math.max(8, area.clientWidth - 260) : 180;
    const maxY = area ? Math.max(8, area.clientHeight - 76) : 56;
    return {
      x: Math.min(maxX, Math.max(8, Math.round(nextX))),
      y: Math.min(maxY, Math.max(8, Math.round(nextY))),
    };
  };

  useEffect(() => {
    const handleStop = () => {
      dragRef.current.active = false;
    };
    const handleResize = () => {
      setCapsulePos((prev) => clampCapsulePos(prev.x, prev.y));
    };
    window.addEventListener("pointerup", handleStop);
    window.addEventListener("pointercancel", handleStop);
    window.addEventListener("blur", handleStop);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("pointerup", handleStop);
      window.removeEventListener("pointercancel", handleStop);
      window.removeEventListener("blur", handleStop);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <section
      id="instrument-04"
      aria-labelledby="heading-instrument-04"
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
              04 / AmirFlow &amp; Headless Windows 11 UIA
            </div>
            <h2
              id="heading-instrument-04"
              className="font-display mt-1 mb-0 text-2xl leading-tight text-[var(--ink-primary)]"
            >
              10 ms bilingual code-switch capsule &amp; UIA tree guard
            </h2>
          </div>

          <p className="m-0 text-sm text-[var(--ink-secondary)]">
            Native Rust + Tauri v2 desktop binary under {AMIRFLOW_METRICS.footprintCapMb} MB (
            {AMIRFLOW_METRICS.installerMb} MB installer, {AMIRFLOW_METRICS.portableMb} MB portable,{" "}
            {AMIRFLOW_METRICS.idleRamMb} MB RAM, {AMIRFLOW_METRICS.rustTestsPassed}/
            {AMIRFLOW_METRICS.rustTestsTotal} Rust unit tests). Restores mixed Egyptian Arabic and
            English speech via {AMIRFLOW_METRICS.alignmentMs} ms Cohere forced alignment and
            targets Windows 11 controls via {AMIRFLOW_METRICS.uiaProbeMs} ms UIA tree lookups with
            zero mouse hijacking.
          </p>

          {/* [Naive LLM | Deterministic Gate] Switch */}
          <div
            role="group"
            aria-label="AmirFlow pipeline mode"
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

          {/* 3-Step Forced Alignment Stepper */}
          <div className="grid grid-cols-3 gap-2">
            {([0, 1, 2] as const).map((s) => {
              const titles = ["0: Raw ASR", "1: 10 ms Align", "2: Code-Switch"];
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
                      ? "cursor-not-allowed border-[var(--border-hairline)] bg-[var(--bg-well)] text-[var(--ink-secondary)] opacity-60"
                      : stage === s
                        ? "border-[#C94B35] bg-[#C94B35] text-[#FAF8F3]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-well)] text-[var(--ink-primary)]"
                  }`}
                >
                  {titles[s]}
                </button>
              );
            })}
          </div>

          <PatternSchematic kind="amirflow" soundEnabled={soundEnabled} />
        </div>

        {/* Right Interactive Workbench: Pointer-Draggable Capsule + RTL BiDi + UIA Ref Tree */}
        <div className="min-w-0 space-y-3 lg:col-span-7">
          {/* Draggable Hardware Pill Arena */}
          <div
            ref={stageAreaRef}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              if (e.pointerType === "mouse" && (e.buttons & 1) === 0) {
                dragRef.current.active = false;
                return;
              }
              const dx = e.clientX - dragRef.current.startX;
              const dy = e.clientY - dragRef.current.startY;
              setCapsulePos(
                clampCapsulePos(dragRef.current.originX + dx, dragRef.current.originY + dy),
              );
            }}
            onPointerUp={(e) => {
              dragRef.current.active = false;
              try {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              } catch {
                // Ignore synthetic pointer release errors.
              }
            }}
            onPointerCancel={() => {
              dragRef.current.active = false;
            }}
            className="relative h-[138px] w-full overflow-hidden rounded-[8px] border border-[rgba(242,238,227,0.16)] bg-[#17201F] p-3"
          >
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#B0B8B5]">
              Drag capsule (pointer or arrow keys) | pos ({capsulePos.x}, {capsulePos.y})
            </div>

            <button
              type="button"
              data-testid="amirflow-capsule"
              aria-label="Draggable AmirFlow voice capsule. Use pointer drag or arrow keys to reposition."
              style={{
                transform: `translate3d(${capsulePos.x}px, ${capsulePos.y}px, 0)`,
                touchAction: "none",
              }}
              onPointerDown={(e) => {
                try {
                  stageAreaRef.current?.setPointerCapture(e.pointerId);
                } catch {
                  // Ignore synthetic pointer capture errors.
                }
                dragRef.current = {
                  active: true,
                  startX: e.clientX,
                  startY: e.clientY,
                  originX: capsulePos.x,
                  originY: capsulePos.y,
                };
                playMechanicalTick("click", soundEnabled);
              }}
              onKeyDown={(e) => {
                const step = 12;
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  setCapsulePos((p) => clampCapsulePos(p.x + step, p.y));
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  setCapsulePos((p) => clampCapsulePos(p.x - step, p.y));
                } else if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setCapsulePos((p) => clampCapsulePos(p.x, p.y + step));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setCapsulePos((p) => clampCapsulePos(p.x, p.y - step));
                }
              }}
              className="absolute top-6 left-0 grid min-h-[46px] cursor-grab grid-cols-[auto_auto_auto] items-center gap-3 rounded-[8px] border border-[rgba(242,238,227,0.28)] bg-[#141C1B] px-3.5 py-2 text-[#F2EEE3] active:cursor-grabbing"
            >
              <span className="text-[#F0715B]">
                <IconMic />
              </span>
              <canvas
                ref={waveCanvasRef}
                width={136}
                height={26}
                aria-hidden="true"
                className="h-[26px] w-[136px]"
              />
              <span className="font-mono text-[10px] font-semibold text-[#10B981]">
                16 kHz
              </span>
            </button>
          </div>

          {/* Arabic BiDi Code-Switch Output Box */}
          <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-4">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
              {flow.stageLabel}
            </div>
            <div
              dir="rtl"
              lang="ar"
              data-testid="amirflow-bidi-output"
              className="font-arabic mt-2 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-lg font-medium text-[var(--ink-primary)]"
            >
              {flow.arabicLead}{" "}
              {flow.latinTerm1 ? <bdi dir="ltr">{flow.latinTerm1}</bdi> : null}{" "}
              {flow.arabicMid}{" "}
              {flow.latinTerm2 ? <bdi dir="ltr">{flow.latinTerm2}</bdi> : null}
            </div>
            <p className="mt-2 mb-0 font-mono text-xs text-[var(--ink-secondary)]">
              {flow.spansSummary}
            </p>
          </div>

          {/* Headless Windows 11 UIA Target Inspector */}
          <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={targetRef === "edit_04"}
                onClick={() => {
                  playMechanicalTick("snap", soundEnabled);
                  setTargetRef("edit_04");
                }}
                className={`min-h-[40px] rounded-[6px] border px-3 py-2 font-mono text-xs font-medium ${
                  targetRef === "edit_04"
                    ? "border-[#10B981] bg-[#17201F] text-[#10B981]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                }`}
              >
                Target @ref:edit_04 (Editable)
              </button>
              <button
                type="button"
                aria-pressed={targetRef === "pwd_01"}
                onClick={() => {
                  playMechanicalTick("veto", soundEnabled);
                  setTargetRef("pwd_01");
                }}
                className={`min-h-[40px] rounded-[6px] border px-3 py-2 font-mono text-xs font-medium ${
                  targetRef === "pwd_01"
                    ? "border-[#C94B35] bg-[#C94B35] text-[#FAF8F3]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                }`}
              >
                Target @ref:pwd_01 (IsPassword)
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs">
              <span
                className={
                  flow.uiaAction === "PASTE_TEXT"
                    ? "text-[var(--accent-emerald-text)]"
                    : "text-[#C94B35]"
                }
              >
                <IconShieldCheck />
              </span>
              <span className="text-[var(--ink-primary)]">{flow.uiaNote}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
