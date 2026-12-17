import { useEffect, useRef } from "react";

interface DitherHeroCanvasProps {
  theme: "light" | "dark";
}

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export function DitherHeroCanvas({ theme }: DitherHeroCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.78, y: 0.36 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let phase = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const cell = 10;
      const cols = Math.floor(w / cell);
      const rows = Math.floor(h / cell);
      const px = pointerRef.current.x * cols;
      const py = pointerRef.current.y * rows;

      const baseInk = theme === "dark" ? "rgba(243, 244, 246, 0.08)" : "rgba(17, 19, 21, 0.065)";
      const focalInk = theme === "dark" ? "rgba(243, 244, 246, 0.16)" : "rgba(17, 19, 21, 0.12)";

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const dx = c - px;
          const dy = r - py;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const wave = Math.sin(dist * 0.18 - phase) * 0.5 + 0.5;
          const radial = Math.max(0, 1 - dist / (cols * 0.72));
          const intensity = radial * (0.28 + 0.52 * wave);
          const bayerVal = ((BAYER_4X4[r % 4]?.[c % 4] ?? 0) + 0.5) / 16;

          if (intensity > bayerVal) {
            ctx.fillStyle = dist < 12 && intensity > 0.65 ? focalInk : baseInk;
            ctx.fillRect(c * cell, r * cell, 2, 2);
          }
        }
      }
    };

    const tick = () => {
      phase += 0.025;
      draw();
      rafId = window.requestAnimationFrame(tick);
    };

    draw();
    if (!prefersReduced) {
      rafId = window.requestAnimationFrame(tick);
    }

    const handleMove = (e: PointerEvent) => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      pointerRef.current = { x: nx, y: ny };
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handleMove);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      width={920}
      height={260}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
    />
  );
}
