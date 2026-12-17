import { playMechanicalTick } from "../lib/audioFoley";
import { INDEX_SYSTEMS, type SystemId } from "../lib/systemsRegistry";
import { IconArrowRight } from "./Icons";

interface SystemsIndexProps {
  soundEnabled: boolean;
  onOpenNotes: (id: SystemId) => void;
}

export function SystemsIndex({ soundEnabled, onOpenNotes }: SystemsIndexProps) {
  return (
    <section id="systems-index" aria-labelledby="index-heading" className="mt-14">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2
          id="index-heading"
          className="m-0 text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
        >
          Systems &amp;{" "}
          <span className="font-display italic font-semibold">Research Index</span>
        </h2>
        <span className="font-mono text-xs text-[var(--ink-secondary)]">Four archive notes</span>
      </div>

      <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
        {INDEX_SYSTEMS.map((sys) => (
          <button
            key={sys.id}
            id={sys.domId}
            type="button"
            data-testid={`index-row-${sys.id}`}
            onClick={() => {
              playMechanicalTick("snap", soundEnabled);
              onOpenNotes(sys.id);
            }}
            className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3.5 px-2 py-4 text-left transition-colors duration-150 hover:bg-[var(--bg-surface)]/70 sm:gap-5 sm:px-3"
          >
            <span
              data-numeric-readout="true"
              className="font-mono text-xs font-medium text-[var(--ink-secondary)] tabular-nums"
            >
              {sys.num}
            </span>

            <div className="min-w-0">
              <div className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
                {sys.title}
              </div>
              <p className="mt-0.5 mb-0 text-sm text-[var(--ink-secondary)]">{sys.surfaceBlurb}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {sys.indexBadge ? (
                <span
                  data-numeric-readout="true"
                  className="hidden rounded-full border border-[var(--border-hairline)] bg-[var(--bg-well)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink-secondary)] tabular-nums sm:inline-flex"
                >
                  {sys.indexBadge}
                </span>
              ) : null}
              <IconArrowRight className="h-4 w-4 text-[var(--ink-secondary)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--ink-primary)]" />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
