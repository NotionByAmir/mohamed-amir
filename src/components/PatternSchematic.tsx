import { useState } from "react";
import { playMechanicalTick } from "../lib/audioFoley";
import { IconChevron } from "./Icons";

export type SchematicKind = "cupelx" | "mansoub" | "forensics" | "amirflow";

interface PatternSchematicProps {
  kind: SchematicKind;
  soundEnabled: boolean;
}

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
    boundary: "Refusal: Holds wire if CoA lot diverges or receipt proof is absent; zero direct GL 1410 override.",
  },
  mansoub: {
    title: "Mansoub Partition: Official Corpus -> 6 Equations & HiGHS -> DaR95 Tail",
    nodes: [
      "54 Official Docs",
      "7-Param Shock Engine",
      "69.5% Ceiling Check",
      "Skewed-t DaR95 Fan",
    ],
    boundary: "Refusal: Zero LLM arithmetic; every debt ratio and fiscal space metric solves in deterministic code.",
  },
  forensics: {
    title: "Forensics Partition: Mutation Probes -> Stream Scanner -> Dual-Slot Critic",
    nodes: [
      "Mutate Signature Byte",
      "Scan DSML Wire Leak",
      "Clamp max_tokens=5",
      "2-Slot Diff Audit",
    ],
    boundary: "Refusal: Quarantines any upstream route returning HTTP 200 on tampered signature bytes.",
  },
  amirflow: {
    title: "AmirFlow Partition: 16 kHz Audio -> 10 ms Aligner -> Headless UIA @ref",
    nodes: [
      "Raw Bilingual Audio",
      "10 ms Cohere Align",
      "IsPassword=true Veto",
      "Zero-Hijack Inject",
    ],
    boundary: "Refusal: Blocks clipboard or buffer injection whenever Windows 11 UIA reports IsPassword=true.",
  },
};

export function PatternSchematic({ kind, soundEnabled }: PatternSchematicProps) {
  const [open, setOpen] = useState(false);
  const spec = SCHEMATICS[kind];

  return (
    <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-well)] p-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          playMechanicalTick("click", soundEnabled);
          setOpen((prev) => !prev);
        }}
        className="spring-btn inline-flex min-h-[40px] w-full items-center justify-between gap-3 rounded-[6px] px-3 py-2 text-left text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
      >
        <span className="font-mono uppercase tracking-wider">
          {open ? "Hide architectural schematic" : "Inspect architectural schematic"}
        </span>
        <IconChevron open={open} />
      </button>

      {open ? (
        <div className="mt-3 space-y-2 border-t border-[var(--border-hairline)] pt-3">
          <div className="font-mono text-[11px] text-[var(--ink-secondary)]">
            {spec.title}
          </div>
          <svg
            viewBox="0 0 640 120"
            className="w-full overflow-visible rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2"
            role="img"
            aria-label={spec.title}
          >
            <line
              x1="145"
              y1="56"
              x2="175"
              y2="56"
              stroke="var(--accent-brass)"
              strokeWidth="1.75"
              strokeDasharray="4 3"
            />
            <line
              x1="315"
              y1="56"
              x2="345"
              y2="56"
              stroke="var(--accent-brass)"
              strokeWidth="1.75"
              strokeDasharray="4 3"
            />
            <line
              x1="485"
              y1="56"
              x2="515"
              y2="56"
              stroke="var(--accent-red)"
              strokeWidth="1.75"
            />
            {spec.nodes.map((label, idx) => {
              const x = 10 + idx * 170;
              const isGate = idx === 2;
              return (
                <g key={label} transform={`translate(${x}, 24)`}>
                  <rect
                    x="0"
                    y="0"
                    width="135"
                    height="64"
                    rx="8"
                    fill="var(--bg-canvas)"
                    stroke={isGate ? "var(--accent-red)" : "var(--border-hairline)"}
                    strokeWidth={isGate ? "2" : "1.25"}
                  />
                  <text
                    x="10"
                    y="22"
                    fill={isGate ? "var(--accent-red)" : "var(--accent-brass-text)"}
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {`NODE 0${idx + 1}`}
                  </text>
                  <text
                    x="10"
                    y="44"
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
          <p className="m-0 font-mono text-xs text-[var(--ink-secondary)]">
            {spec.boundary}
          </p>
        </div>
      ) : null}
    </div>
  );
}
