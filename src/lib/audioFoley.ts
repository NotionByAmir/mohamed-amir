export type FoleyKind =
  | "click"
  | "snap"
  | "veto"
  | "switch"
  | "detent"
  | "harmonic"
  | "seal";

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
 * Gesture-safe Web Audio watchmaker micro-foley (< 20ms transient).
 * Must ONLY be invoked inside explicit pointer/keyboard user event handlers when enabled === true.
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
    filter.Q.setValueAtTime(3.6, now);

    if (kind === "veto") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(310, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.014);
      filter.frequency.setValueAtTime(620, now);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
    } else if (kind === "snap" || kind === "switch") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(1520, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.011);
      filter.frequency.setValueAtTime(1680, now);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
    } else if (kind === "detent") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.009);
      filter.frequency.setValueAtTime(1400, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.011);
    } else if (kind === "harmonic") {
      const overtone = ctx.createOscillator();
      overtone.type = "sine";
      overtone.frequency.setValueAtTime(1960, now);
      overtone.frequency.exponentialRampToValueAtTime(1760, now + 0.018);
      overtone.connect(filter);
      overtone.start(now);
      overtone.stop(now + 0.019);

      osc.type = "sine";
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.018);
      filter.frequency.setValueAtTime(1450, now);
      gain.gain.setValueAtTime(0.036, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.019);
    } else if (kind === "seal") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(145, now + 0.016);
      filter.frequency.setValueAtTime(500, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.017);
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
    osc.stop(now + 0.019);
  } catch {
    // Never block interaction if audio context is unavailable.
  }
}
