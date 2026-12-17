export type FoleyKind = "click" | "snap" | "veto";

let sharedAudioCtx: AudioContext | null = null;

function ensureContextFromGesture(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Gesture-safe Web Audio micro-foley (< 15ms mechanical click).
 * Must ONLY be called inside explicit pointer/keyboard user event handlers when enabled === true.
 */
export function playMechanicalTick(kind: FoleyKind, enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = ensureContextFromGesture();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = "bandpass";
    filter.Q.setValueAtTime(3.2, now);

    if (kind === "veto") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(310, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.014);
      filter.frequency.setValueAtTime(620, now);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);
    } else if (kind === "snap") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.011);
      filter.frequency.setValueAtTime(1600, now);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.009);
      filter.frequency.setValueAtTime(1200, now);
      gain.gain.setValueAtTime(0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.01);
    }

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.015);
  } catch {
    // Never block interaction if audio context is unavailable.
  }
}
