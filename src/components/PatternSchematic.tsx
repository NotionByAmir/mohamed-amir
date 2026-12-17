import { playMechanicalTick } from "../lib/audioFoley";
import { SYSTEM_BY_ID, type SystemId, type SystemSchematicSpec } from "../lib/systemsRegistry";
import { IconChevron } from "./Icons";

export type SchematicKind = SystemId;

export function PatternSchematicTrigger({
  open,
  onToggle,
  soundEnabled,
}: {
  open: boolean;
  onToggle: () => void;
  soundEnabled: boolean;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => {
        playMechanicalTick("click", soundEnabled);
        onToggle();
      }}
      className="spring-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-[7px] border border-[var(--border-hairline)] bg-[var(--bg-well)] px-2.5 font-mono text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
    >
      <span>Architecture</span>
      <IconChevron open={open} className="h-3.5 w-3.5" />
    </button>
  );
}

function SchematicNodesSvg({ spec }: { spec: SystemSchematicSpec }) {
  const { variant, nodes } = spec;

  if (variant === "branch") {
    return (
      <svg
        viewBox="0 0 640 128"
        className="w-full overflow-visible rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2"
        role="img"
        aria-label={spec.title}
      >
        {/* Unbroken Baseline Track */}
        <line
          x1="12"
          y1="108"
          x2="628"
          y2="108"
          stroke="var(--border-strong)"
          strokeWidth="1.5"
          strokeDasharray="3 4"
        />
        {/* Branching Flow */}
        <path
          d="M 145 50 L 175 50 M 315 50 L 345 50"
          stroke="var(--border-strong)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <line x1="485" y1="50" x2="515" y2="50" stroke="var(--signal-crimson)" strokeWidth="1.5" />
        <path d="M 412 80 L 412 108" stroke="var(--signal-crimson)" strokeWidth="1.25" strokeDasharray="3 3" />
        <path d="M 582 80 L 582 108" stroke="var(--signal-emerald)" strokeWidth="1.5" />
        {nodes.map((label, idx) => {
          const x = 10 + idx * 170;
          const isGate = idx === 2;
          return (
            <g key={label} transform={`translate(${x}, 18)`}>
              <rect
                x="0"
                y="0"
                width="135"
                height="62"
                rx="8"
                fill="var(--bg-canvas)"
                stroke={isGate ? "var(--signal-crimson)" : "var(--border-hairline)"}
                strokeWidth={isGate ? "1.75" : "1.25"}
              />
              <text
                x="10"
                y="22"
                fill={isGate ? "var(--signal-crimson)" : "var(--ink-secondary)"}
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {`GATE 0${idx + 1}`}
              </text>
              <text
                x="10"
                y="43"
                fill="var(--ink-primary)"
                fontSize="10.5"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="600"
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  if (variant === "loop") {
    return (
      <svg
        viewBox="0 0 640 128"
        className="w-full overflow-visible rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2"
        role="img"
        aria-label={spec.title}
      >
        <line x1="145" y1="48" x2="175" y2="48" stroke="var(--border-strong)" strokeWidth="1.5" />
        <line x1="315" y1="48" x2="345" y2="48" stroke="var(--border-strong)" strokeWidth="1.5" />
        <line x1="485" y1="48" x2="515" y2="48" stroke="var(--signal-crimson)" strokeWidth="1.5" />
        {/* Compounding Feedback Return Arc */}
        <path
          d="M 412 80 C 412 114, 78 114, 78 80"
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <circle cx="78" cy="83" r="3" fill="var(--accent-primary)" />
        {nodes.map((label, idx) => {
          const x = 10 + idx * 170;
          const isGate = idx === 2;
          return (
            <g key={label} transform={`translate(${x}, 16)`}>
              <rect
                x="0"
                y="0"
                width="135"
                height="62"
                rx="8"
                fill="var(--bg-canvas)"
                stroke={isGate ? "var(--signal-crimson)" : "var(--border-hairline)"}
                strokeWidth={isGate ? "1.75" : "1.25"}
              />
              <text
                x="10"
                y="22"
                fill={isGate ? "var(--signal-crimson)" : "var(--ink-secondary)"}
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {`LOOP 0${idx + 1}`}
              </text>
              <text
                x="10"
                y="43"
                fill="var(--ink-primary)"
                fontSize="10.5"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="600"
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  if (variant === "cascade") {
    return (
      <svg
        viewBox="0 0 640 132"
        className="w-full overflow-visible rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2"
        role="img"
        aria-label={spec.title}
      >
        {nodes.map((label, idx) => {
          const x = 10 + idx * 165;
          const y = 8 + idx * 14;
          const isGate = idx === 2;
          const nextX = 10 + (idx + 1) * 165;
          const nextY = 8 + (idx + 1) * 14;
          return (
            <g key={label}>
              {idx < nodes.length - 1 ? (
                <path
                  d={`M ${x + 135} ${y + 28} L ${nextX} ${nextY + 28}`}
                  stroke={idx === 1 ? "var(--signal-crimson)" : "var(--border-strong)"}
                  strokeWidth="1.5"
                  strokeDasharray={idx === 1 ? undefined : "4 3"}
                />
              ) : null}
              <g transform={`translate(${x}, ${y})`}>
                <rect
                  x="0"
                  y="0"
                  width="135"
                  height="56"
                  rx="8"
                  fill="var(--bg-canvas)"
                  stroke={isGate ? "var(--signal-crimson)" : "var(--border-hairline)"}
                  strokeWidth={isGate ? "1.75" : "1.25"}
                />
                <text
                  x="10"
                  y="20"
                  fill={isGate ? "var(--signal-crimson)" : "var(--ink-secondary)"}
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`TIER 0${idx + 1}`}
                </text>
                <text
                  x="10"
                  y="39"
                  fill="var(--ink-primary)"
                  fontSize="10.5"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="600"
                >
                  {label}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    );
  }

  // Default "pipeline" schematic
  return (
    <svg
      viewBox="0 0 640 108"
      className="w-full overflow-visible rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2"
      role="img"
      aria-label={spec.title}
    >
      <line
        x1="145"
        y1="52"
        x2="175"
        y2="52"
        stroke="var(--border-strong)"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
      <line
        x1="315"
        y1="52"
        x2="345"
        y2="52"
        stroke="var(--border-strong)"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
      <line x1="485" y1="52" x2="515" y2="52" stroke="var(--signal-crimson)" strokeWidth="1.5" />
      {nodes.map((label, idx) => {
        const x = 10 + idx * 170;
        const isGate = idx === 2;
        return (
          <g key={label} transform={`translate(${x}, 20)`}>
            <rect
              x="0"
              y="0"
              width="135"
              height="62"
              rx="8"
              fill="var(--bg-canvas)"
              stroke={isGate ? "var(--signal-crimson)" : "var(--border-hairline)"}
              strokeWidth={isGate ? "1.75" : "1.25"}
            />
            <text
              x="10"
              y="22"
              fill={isGate ? "var(--signal-crimson)" : "var(--ink-secondary)"}
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {`NODE 0${idx + 1}`}
            </text>
            <text
              x="10"
              y="43"
              fill="var(--ink-primary)"
              fontSize="11"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="600"
            >
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function PatternSchematicPanel({ kind }: { kind: SchematicKind }) {
  const spec = SYSTEM_BY_ID[kind].schematic;
  return (
    <div className="mt-4 space-y-2.5 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-3.5">
      <div className="font-mono text-[11px] text-[var(--ink-secondary)]">{spec.title}</div>
      <SchematicNodesSvg spec={spec} />
      <p className="m-0 font-mono text-[11px] text-[var(--ink-secondary)]">{spec.boundary}</p>
    </div>
  );
}
