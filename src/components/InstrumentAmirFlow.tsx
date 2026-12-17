import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import {
  AMIRFLOW_METRICS,
  evaluateAmirFlowStep,
  type AmirFlowStage,
  type GateMode,
  type UiaTargetRef,
} from "../lib/instruments";
import { IconLock, IconMic, IconShieldCheck } from "./Icons";
import { PatternSchematicPanel, PatternSchematicTrigger } from "./PatternSchematic";
import { SpringSegmentedControl } from "./SpringSegmentedControl";

interface InstrumentAmirFlowProps {
  soundEnabled: boolean;
}

export function InstrumentAmirFlow({ soundEnabled }: InstrumentAmirFlowProps) {
  const [mode, setMode] = useState<GateMode>("gate");
  const [stage, setStage] = useState<AmirFlowStage>(2);
  const [targetRef, setTargetRef] = useState<UiaTargetRef>("edit_04");
  const [capsulePos, setCapsulePos] = useState({ x: 16, y: 4 });
  const [schematicOpen, setSchematicOpen] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, originX: 16, originY: 4 });

  const stageAreaRef = useRef<HTMLDivElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastTargetRef = useRef<UiaTargetRef>("edit_04");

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

      const bars = 12;
      const barW = 2.5;
      const gap = (w - bars * barW) / (bars - 1);

      for (let i = 0; i < bars; i++) {
        const amp =
          mode === "gate"
            ? 0.25 + 0.7 * Math.abs(Math.sin(phase * 1.5 + i * 0.55))
            : 0.2 + 0.28 * Math.abs(Math.cos(phase + i * 0.4));
        const bh = Math.max(3, Math.round(amp * (h - 4)));
        const x = i * (barW + gap);
        const y = Math.round((h - bh) / 2);
        ctx.fillStyle =
          targetRef === "pwd_01" && mode === "gate"
            ? "#F87171"
            : i >= 3 && i <= 8 && stage >= 1 && mode === "gate"
              ? "#34D399"
              : "#F3F4F6";
        ctx.fillRect(x, y, barW, bh);
      }
    };

    const tick = () => {
      phase += 0.085;
      renderWave();
      rafId = window.requestAnimationFrame(tick);
    };

    renderWave();
    if (!prefersReduced) {
      rafId = window.requestAnimationFrame(tick);
    }
    return () => window.cancelAnimationFrame(rafId);
  }, [mode, stage, targetRef]);

  const clampCapsulePos = (nextX: number, nextY: number) => {
    const area = stageAreaRef.current;
    const maxX = area ? Math.max(4, area.clientWidth - 104) : 200;
    const maxY = area ? Math.max(4, area.clientHeight - 38) : 140;
    return {
      x: Math.min(maxX, Math.max(4, Math.round(nextX))),
      y: Math.min(maxY, Math.max(4, Math.round(nextY))),
    };
  };

  const syncTargetFromPosition = (posX: number) => {
    const area = stageAreaRef.current;
    if (!area || area.clientWidth <= 0) return;
    const center = posX + 48;
    const nextTarget: UiaTargetRef = center > area.clientWidth * 0.5 ? "pwd_01" : "edit_04";
    if (nextTarget !== lastTargetRef.current) {
      lastTargetRef.current = nextTarget;
      setTargetRef(nextTarget);
      playMechanicalTick(nextTarget === "pwd_01" ? "veto" : "snap", soundEnabled);
    }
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

  const snapToWindow = (target: UiaTargetRef) => {
    const area = stageAreaRef.current;
    const width = area?.clientWidth ?? 640;
    const targetX = target === "edit_04" ? 24 : Math.max(24, width - 140);
    lastTargetRef.current = target;
    setTargetRef(target);
    setCapsulePos((prev) => clampCapsulePos(targetX, prev.y));
    playMechanicalTick(target === "pwd_01" ? "veto" : "snap", soundEnabled);
  };

  const handleCapsulePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    try {
      stageAreaRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failures.
    }
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: capsulePos.x,
      originY: capsulePos.y,
    };
    playMechanicalTick("click", soundEnabled);
  };

  const handleStagePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    if (e.pointerType === "mouse" && (e.buttons & 1) === 0) {
      dragRef.current.active = false;
      return;
    }
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragRef.current.moved = true;
    }
    const nextPos = clampCapsulePos(dragRef.current.originX + dx, dragRef.current.originY + dy);
    setCapsulePos(nextPos);
    syncTargetFromPosition(nextPos.x);
  };

  const handleCapsuleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const step = 24;
    let nextPos: { x: number; y: number } | null = null;
    if (e.key === "ArrowRight") {
      nextPos = clampCapsulePos(capsulePos.x + step, capsulePos.y);
    } else if (e.key === "ArrowLeft") {
      nextPos = clampCapsulePos(capsulePos.x - step, capsulePos.y);
    } else if (e.key === "ArrowDown") {
      nextPos = clampCapsulePos(capsulePos.x, capsulePos.y + step);
    } else if (e.key === "ArrowUp") {
      nextPos = clampCapsulePos(capsulePos.x, capsulePos.y - step);
    }
    if (nextPos) {
      e.preventDefault();
      setCapsulePos(nextPos);
      syncTargetFromPosition(nextPos.x);
    }
  };

  return (
    <section
      id="instrument-04"
      aria-labelledby="heading-instrument-04"
      className="spine-crosshair border-b border-[var(--border-hairline)] px-4 py-7 sm:px-8 sm:py-9"
    >
      {/* Minimal Editorial Top Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-mono text-xs font-semibold text-[var(--ink-tertiary)]">04</span>
          <h2
            id="heading-instrument-04"
            className="m-0 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-xl"
          >
            AmirFlow
          </h2>
          <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
            Rust + Tauri v2 · Headless Windows 11 UIA
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SpringSegmentedControl
            size="sm"
            ariaLabel="AmirFlow pipeline mode"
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
        Native Rust desktop voice capsule combining 10 ms bilingual forced alignment with 21 ms
        headless Windows 11 UIA guards.
      </p>

      {schematicOpen ? <PatternSchematicPanel kind="amirflow" /> : null}

      {/* Full-Width Two-Window Miniature Desktop Stage */}
      <div className="mt-5 overflow-hidden rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
        {/* Desktop Workspace Canvas with Floating Draggable Capsule */}
        <div className="blueprint-dot-bg p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[var(--ink-secondary)]">
            <span>Drag voice capsule across desktop windows (or use arrow keys)</span>
            <span data-numeric-readout="true" className="tabular-nums">
              pos ({capsulePos.x}, {capsulePos.y}) · target @{targetRef}
            </span>
          </div>

          <div
            ref={stageAreaRef}
            onPointerMove={handleStagePointerMove}
            onPointerUp={(e) => {
              dragRef.current.active = false;
              try {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              } catch {
                // Ignore synthetic release errors.
              }
            }}
            onPointerCancel={() => {
              dragRef.current.active = false;
            }}
            className="relative pt-11"
          >
            {/* Floating 100x32 Matte Hardware Voice Capsule */}
            <button
              type="button"
              data-testid="amirflow-capsule"
              aria-label="Draggable AmirFlow voice capsule. Drag over windows or use arrow keys to target controls."
              style={{
                transform: `translate3d(${capsulePos.x}px, ${capsulePos.y}px, 0)`,
                touchAction: "none",
              }}
              onPointerDown={handleCapsulePointerDown}
              onClick={() => {
                if (!dragRef.current.moved && targetRef === "edit_04" && mode === "gate") {
                  setStage((prev) => (prev === 2 ? 0 : ((prev + 1) as AmirFlowStage)));
                }
              }}
              onKeyDown={handleCapsuleKeyDown}
              className="absolute top-0 left-0 z-20 inline-flex h-[32px] w-[100px] cursor-grab items-center justify-between gap-1.5 rounded-full border border-[rgba(255,255,255,0.22)] bg-[#111316] px-2.5 text-[#F3F4F6] shadow-md active:cursor-grabbing"
            >
              <IconMic
                className={`h-3.5 w-3.5 shrink-0 ${
                  targetRef === "pwd_01" && mode === "gate" ? "text-[#F87171]" : "text-[#34D399]"
                }`}
              />
              <canvas
                ref={waveCanvasRef}
                width={56}
                height={18}
                aria-hidden="true"
                className="h-[18px] w-[56px]"
              />
            </button>

            {/* Two Miniature Desktop Windows Side by Side */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Window A: Bilingual Note (@ref:edit_04) */}
            <div
              className={`overflow-hidden rounded-[10px] border bg-[var(--bg-surface)] transition-colors ${
                targetRef === "edit_04"
                  ? "border-[var(--border-strong)] shadow-sm"
                  : "border-[var(--border-hairline)] opacity-85"
              }`}
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-well)] px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex gap-1" aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                    <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                  </span>
                  <span className="font-mono text-[11px] font-medium text-[var(--ink-primary)]">
                    Bilingual Note · @ref:edit_04
                  </span>
                </div>
                <button
                  type="button"
                  aria-pressed={targetRef === "edit_04"}
                  onClick={() => snapToWindow("edit_04")}
                  className={`min-h-[26px] rounded-[5px] border px-2 font-mono text-[10px] font-medium ${
                    targetRef === "edit_04"
                      ? "border-[var(--control-active-bg)] bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                  }`}
                >
                  Target
                </button>
              </div>

              <div className="p-3.5">
                <div className="mb-2 flex flex-wrap gap-1">
                  {([0, 1, 2] as const).map((s) => {
                    const labels = ["0: Raw ASR", "1: 10 ms Align", "2: BiDi Restore"] as const;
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
                        className={`min-h-[28px] rounded-[5px] border px-2 font-mono text-[10px] font-medium ${
                          mode === "naive"
                            ? "cursor-not-allowed border-[var(--border-hairline)] bg-[var(--bg-well)] text-[var(--ink-secondary)] opacity-55"
                            : stage === s
                              ? "border-[var(--control-active-bg)] bg-[var(--control-active-bg)] text-[var(--control-active-ink)]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-well)] text-[var(--ink-primary)]"
                        }`}
                      >
                        {labels[s]}
                      </button>
                    );
                  })}
                </div>

                <div
                  dir="rtl"
                  lang="ar"
                  data-testid="amirflow-bidi-output"
                  className="font-arabic rounded-[7px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-base font-medium text-[var(--ink-primary)]"
                >
                  {flow.arabicLead}{" "}
                  {flow.latinTerm1 ? <bdi dir="ltr">{flow.latinTerm1}</bdi> : null}{" "}
                  {flow.arabicMid}{" "}
                  {flow.latinTerm2 ? <bdi dir="ltr">{flow.latinTerm2}</bdi> : null}
                </div>

                <div className="mt-2 font-mono text-[11px] text-[var(--ink-secondary)]">
                  {flow.spansSummary}
                </div>
              </div>
            </div>

            {/* Window B: Credential Field (@ref:pwd_01) */}
            <div
              className={`overflow-hidden rounded-[10px] border bg-[var(--bg-surface)] transition-colors ${
                targetRef === "pwd_01"
                  ? "border-[var(--signal-crimson-border)] shadow-sm"
                  : "border-[var(--border-hairline)] opacity-85"
              }`}
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-well)] px-3 py-2">
                <div className="flex items-center gap-2">
                  <IconLock className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                  <span className="font-mono text-[11px] font-medium text-[var(--ink-primary)]">
                    Credential Field · @ref:pwd_01
                  </span>
                </div>
                <button
                  type="button"
                  aria-pressed={targetRef === "pwd_01"}
                  onClick={() => snapToWindow("pwd_01")}
                  className={`min-h-[26px] rounded-[5px] border px-2 font-mono text-[10px] font-medium ${
                    targetRef === "pwd_01"
                      ? "border-[var(--signal-crimson-border)] bg-[var(--signal-crimson-bg)] text-[var(--signal-crimson)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
                  }`}
                >
                  Test Shield
                </button>
              </div>

              <div className="space-y-2.5 p-3.5">
                <div className="rounded-[7px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--ink-secondary)]">
                  <div className="text-[10px] uppercase tracking-wider">
                    UIA Property: IsPassword=true
                  </div>
                  <div className="mt-1 tracking-widest text-[var(--ink-primary)]">
                    ••••••••••••
                  </div>
                </div>

                <div
                  className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-[7px] border px-3 py-2 font-mono text-[11px] ${
                    flow.uiaAction === "PASTE_TEXT"
                      ? "border-[var(--border-hairline)] bg-[var(--signal-emerald-bg)] text-[var(--signal-emerald)]"
                      : "border-[var(--signal-crimson-border)] bg-[var(--signal-crimson-bg)] text-[var(--signal-crimson)]"
                  }`}
                >
                  <IconShieldCheck className="h-4 w-4 shrink-0" />
                  <span>{flow.uiaNote}</span>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>

        {/* Bottom Desktop Status Rail */}
        <div
          data-numeric-readout="true"
          className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-well)] px-4 py-2.5 font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]"
        >
          <span>
            &lt; {AMIRFLOW_METRICS.footprintCapMb} MB Rust binary ({AMIRFLOW_METRICS.installerMb} MB
            setup / {AMIRFLOW_METRICS.portableMb} MB portable) · {AMIRFLOW_METRICS.idleRamMb} MB RAM
          </span>
          <span>
            {AMIRFLOW_METRICS.alignmentMs} ms Cohere align · {AMIRFLOW_METRICS.uiaProbeMs} ms UIA ·{" "}
            {AMIRFLOW_METRICS.rustTestsPassed}/{AMIRFLOW_METRICS.rustTestsTotal} Rust tests
          </span>
        </div>
      </div>
    </section>
  );
}
