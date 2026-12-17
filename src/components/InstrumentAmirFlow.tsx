import { useEffect, useRef, useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import { evaluateAmirFlowStep } from "../lib/instruments";
import { IconMic } from "./Icons";

interface InstrumentAmirFlowProps {
  soundEnabled: boolean;
  onOpenNotes: () => void;
}

export function InstrumentAmirFlow({
  soundEnabled,
  onOpenNotes,
}: InstrumentAmirFlowProps) {
  const [morphed, setMorphed] = useState(true);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const aligned = evaluateAmirFlowStep("gate", morphed ? 2 : 0, "edit_04");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let phase = 0;

    const renderWave = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = morphed ? "#6ee7b7" : "#93c5fd";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();

      const amp = morphed ? 6.5 : 4.2;
      for (let x = 0; x <= w; x += 2) {
        const t = x / w;
        const env = Math.sin(t * Math.PI);
        const y =
          h / 2 +
          (Math.sin(t * 14 + phase) * 0.65 + Math.sin(t * 25 - phase * 1.4) * 0.35) *
            amp *
            env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (!reduced) {
        phase += 0.08;
        raf = window.requestAnimationFrame(renderWave);
      }
    };

    renderWave();
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [morphed]);

  const toggleMorph = () => {
    playMechanicalTick("harmonic", soundEnabled);
    setMorphed((m) => !m);
  };

  return (
    <article
      id="work-amirflow"
      aria-labelledby="title-amirflow"
      className="gallery-card flex flex-col justify-between rounded-[22px] p-3.5 sm:p-4"
    >
      {/* Frosted Radial Desktop Stage */}
      <div
        className="relative flex min-h-[240px] w-full flex-col justify-between overflow-hidden rounded-[14px] border border-[var(--hw-border)] bg-[#0c0e13] p-5 text-[#f4f4f6]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 24% 22%, rgba(96, 165, 250, 0.2), transparent 54%), radial-gradient(circle at 78% 78%, rgba(52, 211, 153, 0.14), transparent 55%)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-[#b4bac6]">Drag or tap capsule</span>
          <button
            type="button"
            data-testid="amirflow-morph-btn"
            onClick={toggleMorph}
            className="spring-btn inline-flex min-h-[32px] items-center rounded-full border border-white/18 bg-white/10 px-3 font-mono text-[11px] font-medium text-[#f4f4f6] backdrop-blur-md hover:border-white/35"
          >
            {morphed ? "Bilingual Output" : "Raw Speech"}
          </button>
        </div>

        {/* Draggable Frosted Voice Pill */}
        <div className="my-4 flex items-center justify-center">
          <button
            type="button"
            data-testid="amirflow-capsule"
            aria-label="Draggable voice capsule, press to morph bilingual script or use arrow keys to nudge"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              dragRef.current = {
                active: true,
                moved: false,
                startX: e.clientX,
                startY: e.clientY,
                originX: offset.x,
                originY: offset.y,
              };
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.startX;
              const dy = e.clientY - dragRef.current.startY;
              if (Math.hypot(dx, dy) > 4) {
                dragRef.current.moved = true;
              }
              setOffset({
                x: Math.max(-56, Math.min(56, dragRef.current.originX + dx)),
                y: Math.max(-18, Math.min(18, dragRef.current.originY + dy)),
              });
            }}
            onPointerUp={() => {
              const wasDrag = dragRef.current.moved;
              dragRef.current.active = false;
              if (!wasDrag) {
                toggleMorph();
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                setOffset((o) => ({ ...o, x: Math.max(-56, o.x - 10) }));
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                setOffset((o) => ({ ...o, x: Math.min(56, o.x + 10) }));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setOffset((o) => ({ ...o, y: Math.max(-18, o.y - 6) }));
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setOffset((o) => ({ ...o, y: Math.min(18, o.y + 6) }));
              }
            }}
            style={{
              transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
            }}
            className="inline-flex cursor-grab items-center gap-3 rounded-full border border-white/22 bg-[#161a23]/85 px-4 py-2.5 text-[#f4f4f6] shadow-[0_14px_34px_-10px_rgba(0,0,0,0.75)] backdrop-blur-md active:cursor-grabbing"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/12 text-[#6ee7b7]">
              <IconMic className="h-3.5 w-3.5" />
            </span>
            <canvas
              ref={canvasRef}
              width={118}
              height={24}
              aria-hidden="true"
              className="h-[24px] w-[118px]"
            />
            <span className="font-mono text-[11px] text-[#d1d5db]">16 kHz</span>
          </button>
        </div>

        {/* Live Bilingual Script Morph */}
        <div
          dir="rtl"
          lang="ar"
          data-testid="amirflow-script"
          className="rounded-[10px] border border-white/12 bg-black/35 px-4 py-2.5 text-center text-base font-medium text-[#f4f4f6]"
        >
          {morphed ? (
            <span>
              {aligned.arabicLead} <bdi dir="ltr">{aligned.latinTerm1}</bdi> {aligned.arabicMid}{" "}
              <bdi dir="ltr">{aligned.latinTerm2}</bdi>
            </span>
          ) : (
            <span>عندي كوتا في ويسبر فلو</span>
          )}
        </div>
      </div>

      {/* Gallery Plaque */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2
            id="title-amirflow"
            className="m-0 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
          >
            AmirFlow
          </h2>
          <p className="mt-1 mb-0 text-sm text-[var(--ink-secondary)]">
            Lightweight Windows voice capsule built for Arabic-English speech.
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
