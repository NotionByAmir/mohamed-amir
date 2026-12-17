import { useEffect, useRef, useState } from "react";

export interface SpringState {
  value: number;
  velocity: number;
}

export interface SpringStepResult extends SpringState {
  settled: boolean;
}

/**
 * Deterministic semi-implicit Euler spring integrator.
 * Clamps dtSec to <= 0.05s to remain unconditionally stable across frame drops.
 */
export function stepSpring(
  current: SpringState,
  target: number,
  dtSec: number,
  stiffness = 260,
  damping = 28,
): SpringStepResult {
  const dt = Math.min(0.05, Math.max(0.001, dtSec));
  const displacement = current.value - target;
  const accel = -stiffness * displacement - damping * current.velocity;
  const nextVel = current.velocity + accel * dt;
  const nextVal = current.value + nextVel * dt;

  const precision = Math.max(0.25, Math.abs(target) * 0.0005);
  const settled =
    Math.abs(nextVal - target) <= precision && Math.abs(nextVel) <= precision * 4;

  if (settled) {
    return { value: target, velocity: 0, settled: true };
  }
  return { value: nextVal, velocity: nextVel, settled: false };
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useSpringNumber(
  target: number,
  config?: { stiffness?: number; damping?: number },
): number {
  const stiffness = config?.stiffness ?? 260;
  const damping = config?.damping ?? 28;
  const [display, setDisplay] = useState(target);
  const stateRef = useRef<SpringState>({ value: target, velocity: 0 });
  const targetRef = useRef(target);
  targetRef.current = target;

  useEffect(() => {
    if (prefersReducedMotion()) {
      stateRef.current = { value: target, velocity: 0 };
      setDisplay(target);
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const next = stepSpring(stateRef.current, targetRef.current, dt, stiffness, damping);
      stateRef.current = { value: next.value, velocity: next.velocity };
      setDisplay(next.value);
      if (!next.settled) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, stiffness, damping]);

  return display;
}

export function useSpringArray(
  targets: readonly number[],
  config?: { stiffness?: number; damping?: number },
): number[] {
  const stiffness = config?.stiffness ?? 240;
  const damping = config?.damping ?? 26;
  const [display, setDisplay] = useState<number[]>(() => [...targets]);
  const statesRef = useRef<SpringState[]>(targets.map((v) => ({ value: v, velocity: 0 })));
  const targetKey = targets.map((n) => n.toFixed(4)).join(",");

  useEffect(() => {
    if (prefersReducedMotion() || statesRef.current.length !== targets.length) {
      statesRef.current = targets.map((v) => ({ value: v, velocity: 0 }));
      setDisplay([...targets]);
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      let allSettled = true;
      const nextStates: SpringState[] = [];
      const nextVals: number[] = [];

      for (let i = 0; i < targets.length; i++) {
        const cur = statesRef.current[i] ?? { value: targets[i] ?? 0, velocity: 0 };
        const tgt = targets[i] ?? 0;
        const step = stepSpring(cur, tgt, dt, stiffness, damping);
        if (!step.settled) allSettled = false;
        nextStates.push({ value: step.value, velocity: step.velocity });
        nextVals.push(step.value);
      }

      statesRef.current = nextStates;
      setDisplay(nextVals);

      if (!allSettled) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey, stiffness, damping]);

  return display;
}
