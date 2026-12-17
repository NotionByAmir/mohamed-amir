import { playMechanicalTick } from "../lib/audioFoley";
import { IconChevron } from "./Icons";

export type SchematicKind = "cupelx" | "mansoub" | "forensics" | "amirflow";

const SCHEMATICS: Record<
  SchematicKind,
  {
    title: string;
    nodes: [string, string, string, string];
    boundary: string;
  }
> = {
  cupelx: {
    title: "CupelX Partition: OCR Coordinates -> Deterministic Rules -> GL Bifurcation",
    nodes: [
      "PDF Bounding Boxes",
      "EIR & Receipt Math",
      "Wire Hold Veto",
      "2-Entry ERP Draft",
    ],
    boundary:
      "Refusal: Holds wire if CoA lot diverges or receipt proof is absent; zero direct GL 1410 override.",
  },
  mansoub: {
    title: "Mansoub Partition: Official Corpus -> 6 Equations & HiGHS -> DaR95 Tail",
    nodes: [
      "54 Official Docs",
      "7-Param Shock Engine",
      "69.5% Ceiling Check",
      "Skewed-t DaR95 Fan",
    ],
    boundary:
      "Refusal: Zero LLM arithmetic; every debt ratio and fiscal space metric solves in deterministic code.",
  },
  forensics: {
    title: "Forensics Partition: Mutation Probes -> Stream Scanner -> Dual-Slot Critic",
    nodes: [
      "Mutate Signature Byte",
      "Scan DSML Wire Leak",
      "Clamp max_tokens=5",
      "2-Slot Diff Audit",
    ],
    boundary:
      "Refusal: Quarantines any upstream route returning HTTP 200 on tampered signature bytes.",
  },
  amirflow: {
    title: "AmirFlow Partition: 16 kHz Audio -> 10 ms Aligner -> Headless UIA @ref",
    nodes: [
      "Raw Bilingual Audio",
      "10 ms Cohere Align",
      "IsPassword=true Veto",
      "Zero-Hijack Inject",
    ],
    boundary:
      "Refusal: Blocks clipboard or buffer injection whenever Windows 11 UIA reports IsPassword=true.",
  },
};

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

export function PatternSchematicPanel({ kind }: { kind: SchematicKind }) {
  const spec = SCHEMATICS[kind];
  return (
    <div className="mt-4 space-y-2.5 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-3.5">
      <div className="font-mono text-[11px] text-[var(--ink-secondary)]">{spec.title}</div>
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
        <line
          x1="485"
          y1="52"
          x2="515"
          y2="52"
          stroke="var(--signal-crimson)"
          strokeWidth="1.5"
        />
        {spec.nodes.map((label, idx) => {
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
      <p className="m-0 font-mono text-[11px] text-[var(--ink-secondary)]">{spec.boundary}</p>
    </div>
  );
}
