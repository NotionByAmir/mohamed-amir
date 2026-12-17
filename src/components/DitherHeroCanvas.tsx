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
  const pointerRef = useRef({ x: 0.65, y: 0.42 });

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

      const cell = 6;
      const cols = Math.floor(w / cell);
      const rows = Math.floor(h / cell);
      const px = pointerRef.current.x * cols;
      const py = pointerRef.current.y * rows;

      const inkColor = theme === "dark" ? "rgba(242, 238, 227, 0.16)" : "rgba(27, 36, 35, 0.12)";
      const redColor = "rgba(201, 75, 53, 0.42)";
      const brassColor = "rgba(184, 165, 106, 0.34)";

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const dx = c - px;
          const dy = r - py;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const wave = Math.sin(dist * 0.22 - phase) * 0.5 + 0.5;
          const radial = Math.max(0, 1 - dist / (Math.max(cols, rows) * 0.88));
          const intensity = radial * (0.42 + 0.58 * wave);
          const bayerVal = ((BAYER_4X4[r % 4]?.[c % 4] ?? 0) + 0.5) / 16;

          if (intensity > bayerVal) {
            if (dist < 11 && intensity > 0.72) {
              ctx.fillStyle = redColor;
            } else if (intensity > 0.64) {
              ctx.fillStyle = brassColor;
            } else {
              ctx.fillStyle = inkColor;
            }
            ctx.fillRect(c * cell, r * cell, 3, 3);
          }
        }
      }
    };

    const tick = () => {
      phase += 0.035;
      draw();
      rafId = window.requestAnimationFrame(tick);
    };

    draw();
    if (!prefersReduced) {
      rafId = window.requestAnimationFrame(tick);
    }

    const handleMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      pointerRef.current = { x: nx, y: ny };
    };

    canvas.addEventListener("pointermove", handleMove);
    return () => {
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointermove", handleMove);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      width={360}
      height={168}
      aria-label="Interactive Bayer 4x4 optical dither field"
      className="h-[112px] w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)]"
    />
  );
}
