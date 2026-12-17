import { useEffect, useRef, useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import { PRINCIPAL_PROFILE } from "../lib/siteConfig";
import { IconArrowUpRight, IconPause, IconPlay } from "./Icons";

interface InstrumentCupelXProps {
  soundEnabled: boolean;
  onOpenNotes: () => void;
}

export function InstrumentCupelX({ soundEnabled, onOpenNotes }: InstrumentCupelXProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      video.pause();
      setPaused(true);
      return;
    }
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Autoplay may be deferred on low-power policies; poster frame remains crisp.
      });
    }
  }, []);

  const togglePlayback = () => {
    const video = videoRef.current;
    playMechanicalTick("click", soundEnabled);
    if (!video) return;
    if (video.paused) {
      video.muted = true;
      void video.play().catch(() => {});
      setPaused(false);
    } else {
      video.pause();
      setPaused(true);
    }
  };

  return (
    <article
      id="work-cupelx"
      aria-labelledby="title-cupelx"
      className="gallery-card flex flex-col justify-between rounded-[22px] p-3.5 sm:p-4"
    >
      {/* Obsidian Cinema Stage */}
      <div
        data-bento-stage="cupelx"
        className="relative aspect-[16/10] w-full overflow-hidden rounded-[14px] border border-[var(--hw-border)] bg-[#08090c]"
      >
        <video
          ref={videoRef}
          src="/media/cupelx-cinema-loop.mp4"
          poster="/media/cupelx-cinema-poster.webp"
          muted
          loop
          playsInline
          autoPlay
          preload="metadata"
          aria-label="CupelX pre-payment trade audit cinema loop"
          className="h-full w-full object-cover"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[14px] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
        />

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/15 bg-[#0e1014]/85 px-2.5 py-1 font-mono text-[11px] font-medium text-[#f4f4f6] backdrop-blur-sm">
            60fps Loop
          </span>
          <button
            type="button"
            onClick={togglePlayback}
            aria-label={paused ? "Play cinema loop" : "Pause cinema loop"}
            className="spring-btn pointer-events-auto inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-white/18 bg-[#0e1014]/88 px-3 py-1 font-mono text-[11px] font-medium text-[#f4f4f6] backdrop-blur-sm hover:border-white/35"
          >
            {paused ? <IconPlay className="h-3 w-3" /> : <IconPause className="h-3 w-3" />}
            <span>{paused ? "Play" : "Pause"}</span>
          </button>
        </div>
      </div>

      {/* Gallery Plaque */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2
            id="title-cupelx"
            className="m-0 text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
          >
            CupelX
          </h2>
          <p className="mt-1 mb-0 text-sm text-[var(--ink-secondary)]">
            Catches freight overbilling and lab lot mismatches before money leaves.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={PRINCIPAL_PROFILE.cupelxUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="spring-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-well)] px-3.5 text-xs font-medium text-[var(--ink-primary)] no-underline hover:border-[var(--border-strong)]"
          >
            <span>cupelx.com</span>
            <IconArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={() => {
              playMechanicalTick("snap", soundEnabled);
              onOpenNotes();
            }}
            className="spring-btn inline-flex min-h-[36px] items-center rounded-full border border-[var(--border-hairline)] bg-transparent px-3.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            Field notes
          </button>
        </div>
      </div>
    </article>
  );
}
