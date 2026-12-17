export const SITE_URL = (
  (typeof import.meta !== "undefined" &&
    (import.meta as { env?: Record<string, string | undefined> }).env?.["VITE_SITE_URL"]) ||
  "https://mohamed-amir.pages.dev"
).replace(/\/+$/, "");

export const CONTENT_SIGNAL_HEADER = "search=yes, ai-input=yes, ai-train=no";

export const SUPPORTED_ERPS = [
  "Odoo",
  "SAP Business One",
  "Oracle NetSuite",
  "QuickBooks Online",
] as const;

export const PRINCIPAL_PROFILE = {
  name: "Mohamed Amir",
  role: "Applied AI & Systems Architect",
  location: "Cairo, Egypt",
  email: "Amir@cupelx.com",
  linkedin: "https://www.linkedin.com/in/itsmohamedamir",
  github: "https://github.com/NotionByAmir",
  portfolioRepo: "https://github.com/NotionByAmir/mohamed-amir",
  cupelxUrl: "https://cupelx.com",
  cupelxChallengeUrl: "https://cupelx.com/challenge",
  mansoubLiveUrl: "https://notionbyamir.github.io/mansoub-dec03/",
} as const;

export const CONDUCTOR_PIPELINE = [
  {
    step: "01",
    label: "Scout",
    detail: "Isolate read-only codebase reconnaissance into bounded slices with exact line citations.",
  },
  {
    step: "02",
    label: "Partition",
    detail: "Split probabilistic parsing from typed computation and explicit refusal boundaries.",
  },
  {
    step: "03",
    label: "Solver",
    detail: "Run monetary math, fiscal equations, and protocol checks in deterministic code.",
  },
  {
    step: "04",
    label: "3-Vendor Critic",
    detail: "Audit non-trivial diffs across independent frontier model families before commit.",
  },
  {
    step: "05",
    label: "Twin Gate",
    detail: "Lock regressions with deterministic unit tests, browser craft audits, and clean-room scans.",
  },
] as const;
