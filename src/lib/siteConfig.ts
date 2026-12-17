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

export const CUPELX_OFFER = {
  step1: {
    name: "72-Hour Historical Audit",
    foundingCohortActive: true,
    foundingCohortPriceUsd: 1000,
    foundingCohortSlots: 2,
    standardAuditPriceUsd: 1500,
    packetCount: 5,
    historyDays: 90,
    erpLoginRequired: false,
    creditPercent: 100,
    creditWindowDays: 30,
    refundCondition: "below_both_packet_and_annual_thresholds",
    refundThresholdPacketUsd: 1000,
    refundThresholdAnnualUsd: 10000,
    refundBusinessDays: 5,
    refundGuaranteeCopy:
      "100% cash-only refund within 5 business days if the 5-packet audit surfaces under $1,000 in direct recoverable leaks and under $10,000 annualized.",
  },
  step2: {
    name: "21-Day Production Setup",
    pricingLabel: "Scoped After Audit",
    signOffCriteria:
      ">=94% match on historical files, 100% catch rate on seeded errors, and 1 verified ERP draft import.",
  },
  step3: {
    name: "Ongoing Platform & Rule Maintenance",
    pricingLabel: "Scoped After Audit",
    pricingEnvelope:
      "Fixed monthly single-tenant fee scoped after the Step 1 5-packet audit, with zero per-user fees and zero token overages.",
  },
} as const;

export const PRINCIPAL_PROFILE = {
  name: "Mohamed Amir",
  formalName: "Dr. Mohamed Amir, DVM",
  role: "Principal Applied AI & Deterministic Systems Architect",
  location: "Cairo, Egypt",
  email: "Amir@cupelx.com",
  linkedin: "https://www.linkedin.com/in/itsmohamedamir",
  github: "https://github.com/NotionByAmir",
  portfolioRepo: "https://github.com/NotionByAmir/mohamed-amir",
  cupelxUrl: "https://cupelx.com",
  cupelxChallengeUrl: "https://cupelx.com/challenge",
  cupelxDiagnosticUrl: "https://cupelx.com/#diagnostic",
  mansoubLiveUrl: "https://notionbyamir.github.io/mansoub-dec03/",
  colophonEn: "Amir Systems",
  colophonAr: "أمير سيستمز - تصميم وتطوير البرمجيات ونظم المعلومات",
} as const;

export const CONDUCTOR_PIPELINE = [
  {
    step: "01",
    label: "Planner",
    detail: "State assumptions, invariants, and 2-strike stop rules read-only before code.",
  },
  {
    step: "02",
    label: "Parallel Scouts",
    detail: "Isolate read-only reconnaissance into bounded context slices with line citations.",
  },
  {
    step: "03",
    label: "Deterministic Gate",
    detail: "Keep math, ledger splits, and fiscal equations in typed solvers, never free-text prompts.",
  },
  {
    step: "04",
    label: "3-Vendor Critic",
    detail: "Audit every non-trivial diff across independent frontier model families before commit.",
  },
  {
    step: "05",
    label: "Digital-Twin Ratchet",
    detail: "Lock regressions with deterministic tests, browser geometry checks, and clean-room scans.",
  },
] as const;
