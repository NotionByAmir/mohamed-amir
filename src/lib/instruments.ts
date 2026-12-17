export type GateMode = "naive" | "gate";

export type CupelxTrack = "freight" | "pharma";
export type CupelxStage = 0 | 1 | 2;

export interface CupelxLineItem {
  id: string;
  label: string;
  billedUsd: number;
  approvedUsd: number;
  flagged: boolean;
  ruleRef: string;
  note: string;
}

export interface CupelxAuditState {
  mode: GateMode;
  track: CupelxTrack;
  stage: CupelxStage;
  packetId: string;
  billedTotalUsd: number;
  netPayableUsd: number;
  heldOrCutUsd: number;
  toastMessage: string;
  lines: CupelxLineItem[];
  glSplit: {
    grnClearUsd: number;
    soldCogsUsd: number;
    openInventoryUsd: number;
  } | null;
  pharmaMetrics: {
    invoiceLot: string;
    coaLot: string;
    vialCount: number;
    unitUsd: number;
    wireHoldUsd: number;
    mktCelsius: number;
    mktExclFreezeCelsius: number;
    peakCelsius: number;
    claimUsd: number;
  } | null;
}

export function cupelxReducer(
  mode: GateMode,
  track: CupelxTrack,
  stage: CupelxStage,
): CupelxAuditState {
  if (track === "pharma") {
    const wireHeld = mode === "gate" && stage >= 1;
    const claimComputed = mode === "gate" && stage >= 2;
    return {
      mode,
      track,
      stage,
      packetId: "#INV-2604 (AWB #176-88412090)",
      billedTotalUsd: 48000,
      netPayableUsd: wireHeld ? 0 : 48000,
      heldOrCutUsd: wireHeld ? 48000 : 0,
      toastMessage:
        mode === "naive"
          ? "Naive prompt cleared Lot 2604B1 against OCR text '260481' and scheduled $48,000.00 wire."
          : stage === 0
            ? "Awaiting deterministic cross-check on 2,400 refrigerated vials."
            : stage === 1
              ? "Wire held ($48,000.00): Invoice Lot 2604B1 diverges from Lab CoA 260481."
              : "Wire held ($48,000.00) + $8,600.00 claim packet ($5,675 CIP quarantine + $2,925 tender credit).",
      lines: [
        {
          id: "lot-match",
          label: "Batch Lot Identity (Invoice 2604B1 vs CoA 260481)",
          billedUsd: 48000,
          approvedUsd: wireHeld ? 0 : 48000,
          flagged: wireHeld,
          ruleRef: "EDA-6WAY-LOT",
          note: wireHeld
            ? "Hard hold: B vs 8 OCR homoglyph mismatch blocks wire release."
            : "Unverified by free-text summary.",
        },
        {
          id: "haynes-mkt",
          label: "Haynes MKT Thermal Excursion (47m freeze -1.2 C / 14.6 C peak)",
          billedUsd: 5675,
          approvedUsd: claimComputed ? 0 : 5675,
          flagged: claimComputed,
          ruleRef: "ICC-A-COLD",
          note: "MKT 7.22 C (8.21 C excluding freeze); quarantine + ICC-A claim drafted.",
        },
        {
          id: "tender-credit",
          label: "Distributor Tender Rebate Reconciliation",
          billedUsd: 2925,
          approvedUsd: claimComputed ? 0 : 2925,
          flagged: claimComputed,
          ruleRef: "TENDER-CR",
          note: "Matches credit note against awarded tender bracket ($2,925.00).",
        },
      ],
      glSplit: null,
      pharmaMetrics: {
        invoiceLot: "2604B1",
        coaLot: "260481",
        vialCount: 2400,
        unitUsd: 20,
        wireHoldUsd: wireHeld ? 48000 : 0,
        mktCelsius: 7.22,
        mktExclFreezeCelsius: 8.21,
        peakCelsius: 14.6,
        claimUsd: claimComputed ? 8600 : 0,
      },
    };
  }

  // Importer Freight #MAEU992810 / #FWD-88412
  if (mode === "naive") {
    return {
      mode,
      track,
      stage,
      packetId: "#MAEU992810 / #FWD-88412 (MSKU9084412)",
      billedTotalUsd: 8450,
      netPayableUsd: 8450,
      heldOrCutUsd: 0,
      toastMessage:
        "Naive prompt read invoice total $8,450.00, skipped container EIR gate-out dates, and approved full payout.",
      lines: [
        {
          id: "ocean-grn",
          label: "Cleared Freight & Port Charges (GRN Base)",
          billedUsd: 5073,
          approvedUsd: 5073,
          flagged: false,
          ruleRef: "GRN-2115",
          note: "Matches base customs manifest.",
        },
        {
          id: "eir-detention",
          label: "Container Detention (Billed 2d @ $170/day)",
          billedUsd: 340,
          approvedUsd: 340,
          flagged: false,
          ruleRef: "EIR-FREE-7D",
          note: "Unchecked against 6 of 7 used free days.",
        },
        {
          id: "passthrough-markup",
          label: "Forwarder Pass-Through ($7,587 billed vs $7,025 receipts)",
          billedUsd: 562,
          approvedUsd: 562,
          flagged: false,
          ruleRef: "RCPT-8PCT",
          note: "Silent 8% receipt spread accepted.",
        },
        {
          id: "late-freight",
          label: "Late Freight Allocation (60% Sold / 40% Open Stock)",
          billedUsd: 2475,
          approvedUsd: 2475,
          flagged: false,
          ruleRef: "COGS-5110",
          note: "Posted raw without sold vs open inventory split.",
        },
      ],
      glSplit: null,
      pharmaMetrics: null,
    };
  }

  const cutEir = stage >= 1 ? 340 : 0;
  const cutMarkup = stage >= 2 ? 562 : 0;
  const netPayableUsd = 8450 - cutEir - cutMarkup;
  const heldOrCutUsd = cutEir + cutMarkup;

  return {
    mode,
    track,
    stage,
    packetId: "#MAEU992810 / #FWD-88412 (MSKU9084412)",
    billedTotalUsd: 8450,
    netPayableUsd,
    heldOrCutUsd,
    toastMessage:
      stage === 0
        ? "Stage 0: Raw forwarder bill $8,450.00 staged for optical line-by-line verification."
        : stage === 1
          ? "Stage 1: Terminal EIR shows 6 of 7 free days used. Cut -$340.00 detention -> $8,110.00."
          : "Stage 2: Receipt audit strips $562.00 unbacked 8% markup. Approved net $7,548.00 + GL split drafted.",
    lines: [
      {
        id: "ocean-grn",
        label: "Cleared Freight & Port Charges (GRN Base)",
        billedUsd: 5073,
        approvedUsd: 5073,
        flagged: false,
        ruleRef: "GRN-2115",
        note: "Verified against port authority receipt.",
      },
      {
        id: "eir-detention",
        label: "Container Detention (2d x $170/day vs 6 of 7 EIR free days)",
        billedUsd: 340,
        approvedUsd: stage >= 1 ? 0 : 340,
        flagged: stage >= 1,
        ruleRef: "EIR-FREE-7D",
        note: "Container MSKU9084412 returned inside 7-day terminal allowance.",
      },
      {
        id: "passthrough-markup",
        label: "Forwarder Pass-Through ($7,587 billed vs $7,025 receipts)",
        billedUsd: 562,
        approvedUsd: stage >= 2 ? 0 : 562,
        flagged: stage >= 2,
        ruleRef: "RCPT-8PCT",
        note: "8.0% unbacked spread lacks third-party voucher.",
      },
      {
        id: "late-freight",
        label: "Late Freight Allocation (60% Sold COGS / 40% Open Stock)",
        billedUsd: 2475,
        approvedUsd: 2475,
        flagged: false,
        ruleRef: "COGS-5110",
        note: "Entry B routes $1,485.00 to DR 5110 and $990.00 to open stock landed cost.",
      },
    ],
    glSplit:
      stage >= 2
        ? {
            grnClearUsd: 5073,
            soldCogsUsd: 1485,
            openInventoryUsd: 990,
          }
        : null,
    pharmaMetrics: null,
  };
}

// ============================================================================
// Instrument 02: Mansoub (DEC-03) 7-Param Post-IMF Debt & DaR95 Solver
// Exact 1:1 deterministic TypeScript implementation of the DEC-03 debt-motion solver
// ============================================================================

export type MansoubPresetKey = "baseline" | "post_imf" | "oil_rate" | "severe";

export interface MansoubScenarioInput {
  brent: number;
  wheat: number;
  rateBps: number;
  fxPct: number;
  tau: number;
  fci: number;
  renewGw: number;
  pbDeltaPct?: number;
}

export interface MansoubHorizonRow {
  horizonIdx: number;
  fiscalYear: string;
  debtPctGdp: number;
  dar95PctGdp: number;
  primaryBalancePctGdp: number;
  overallDeficitPctGdp: number;
  interestPctGdp: number;
  fiscalSpaceEgpB: number;
  gfnPctGdp: number;
  inflationPct: number;
  renewableGasSavingsUsdM: number;
}

export interface MansoubSimulationResult {
  debtCeilingPct: number;
  fy30DebtPct: number;
  fy30Dar95Pct: number;
  fy27FiscalSpaceEgpB: number;
  exceedsCeiling: boolean;
  rows: MansoubHorizonRow[];
  naiveNarrative: string;
}

export const MANSOUB_VERIFIED_METRICS = {
  equationsCount: 6,
  solverEngine: "HiGHS MILP",
  solveTimeMs: 5.6,
  officialDocuments: 54,
  institutions: 14,
  pdfProofs: 63,
  reconciledDivergences: 18,
  coreInvariants: 21,
  fy30CeilingPct: 69.5,
} as const;

const MANSOUB_CFG = {
  gdp_t: 24.506,
  pb_base: 5.0,
  d_init: 81.2,
  alpha_fx_init: 0.26,
  mu_dom: 0.43,
  mu_fx: 0.14,
  i_dom_init: 0.18,
  i_fx_init: 0.064,
  i_cbe_init: 0.195,
  pi_init: 0.139,
  pi_target: 0.09,
  brent_base: 75.0,
  wheat_base: 245.0,
  egp_usd: 49.0,
  fuel_mmbbl: 85.0,
  wheat_mmt: 5.5,
  rev_gdp: 0.1655,
  oil_hedge: 0.5,
  collar_low: 76.5,
  collar_high: 96.5,
  ren_save_per_gw_m: 200.0,
  fuel_cpi_pt: 0.11,
  fx_cpi_pt: 0.23,
  wheat_cpi_pt: 0.045,
  rho_i: 0.45,
  phi_pi: 1.35,
  phi_y: 0.25,
  kappa_d: 0.0006,
  kappa_gfn: 0.0008,
  m_low: 0.45,
  m_high: 1.05,
  dar_base_sigma: 3.4,
  g_real_sched: [0.054, 0.058, 0.062, 0.065, 0.066] as const,
  defl_sched: [0.093, 0.088, 0.075, 0.069, 0.065] as const,
  sfa_sched: [2.1, 2.05, 1.95, 1.85, 1.75] as const,
  i_dom_step: [0.0, 0.004, 0.0042, 0.0042, 0.0042] as const,
  fiscalYears: ["FY26", "FY27", "FY28", "FY29", "FY30"] as const,
};

export const MANSOUB_PRESETS: Record<MansoubPresetKey, MansoubScenarioInput> = {
  baseline: { brent: 0, wheat: 0, rateBps: 0, fxPct: 0, tau: 0.0, fci: 0.0, renewGw: 0 },
  post_imf: { brent: 18, wheat: -6, rateBps: 25, fxPct: 10, tau: 0.1, fci: 0.7, renewGw: 5 },
  oil_rate: { brent: 15, wheat: 12, rateBps: 100, fxPct: 5, tau: 0.15, fci: 1.1, renewGw: 0 },
  severe: { brent: 35, wheat: 28, rateBps: 200, fxPct: 15, tau: 0.2, fci: 2.2, renewGw: 0 },
};

function cz(v: number, d = 2): number {
  const f = Math.pow(10, d);
  const r = Math.round((v + Number.EPSILON * (v >= 0 ? 1 : -1)) * f) / f;
  return Math.abs(r) < 1e-12 ? 0.0 : r;
}

function stateMult(z: number, ml = 0.45, mh = 1.05, gamma = 1.4): number {
  return ml + (mh - ml) / (1.0 + Math.exp(-gamma * z));
}

function lgamma(z: number): number {
  const c = [
    76.18009172947146,
    -86.50532032941677,
    24.01409824083091,
    -1.231739572450155,
    0.001208650973866179,
    -0.000005395239384953,
  ];
  const x = z;
  let y = z;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) {
    ser += (c[j] ?? 0) / ++y;
  }
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

function betacf(a: number, b: number, x: number): number {
  const MAXIT = 200;
  const EPS = 3e-14;
  const FPMIN = 1e-300;
  const qab = a + b;
  const qap = a + 1.0;
  const qam = a - 1.0;
  let c = 1.0;
  let d = 1.0 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1.0 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1.0 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1.0 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1.0 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1.0 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1.0 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1.0 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1.0) < EPS) break;
  }
  return h;
}

function betainc(a: number, b: number, x: number): number {
  if (x <= 0.0) return 0.0;
  if (x >= 1.0) return 1.0;
  const bt = Math.exp(
    lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1.0 - x),
  );
  if (x < (a + 1.0) / (a + b + 2.0)) return (bt * betacf(a, b, x)) / a;
  return 1.0 - (bt * betacf(b, a, 1.0 - x)) / b;
}

function studentTCdf(t: number, nu = 5.5): number {
  if (t === 0) return 0.5;
  const x = nu / (nu + t * t);
  const ib = 0.5 * betainc(nu / 2.0, 0.5, x);
  return t > 0 ? 1.0 - ib : ib;
}

function studentTPpf(u: number, nu = 5.5): number {
  if (u <= 0) return -1e9;
  if (u >= 1) return 1e9;
  if (Math.abs(u - 0.5) < 1e-15) return 0.0;
  const sign = u < 0.5 ? -1.0 : 1.0;
  const target = u < 0.5 ? 1.0 - u : u;
  let lo = 0.0;
  let hi = 50.0;
  while (studentTCdf(hi, nu) < target) hi *= 2.0;
  for (let i = 0; i < 80; i++) {
    const mid = 0.5 * (lo + hi);
    if (studentTCdf(mid, nu) < target) lo = mid;
    else hi = mid;
  }
  return sign * 0.5 * (lo + hi);
}

function skewTQuantile(tau: number, xi: number, nu = 5.5): number {
  const t = Math.min(Math.max(tau, 1e-6), 1.0 - 1e-6);
  const x = Math.max(xi, 0.25);
  const p0 = 1.0 / (1.0 + x * x);
  if (t < p0) return (1.0 / x) * studentTPpf((t * (1.0 + x * x)) / 2.0, nu);
  return x * studentTPpf(0.5 + (t - p0) / (2.0 * (1.0 - p0)), nu);
}

export function runMansoubSimulation(sc: MansoubScenarioInput): MansoubSimulationResult {
  const c = MANSOUB_CFG;
  let gdpB = c.gdp_t * 1000.0;
  let dPrev = c.d_init;
  let alphaFx = c.alpha_fx_init;
  const mult = stateMult(sc.fci, c.m_low, c.m_high);
  const decay = [1.0, 0.65, 0.42, 0.27, 0.18] as const;

  let piBaseCurr = c.pi_init;
  let iCbeBaseCurr = c.i_cbe_init;
  let iDomBaseCurr = c.i_dom_init;
  let dBasePrev = c.d_init;
  let alphaFxBase = c.alpha_fx_init;
  let gfnPrev = 30.56;
  let deltaPiPrev = 0.0;
  let deltaICbePrev = 0.0;
  let deltaIDomPrev = 0.0;
  let deltaIFxPrev = 0.0;

  const stressScore =
    Math.max(0.0, sc.fci) * 0.25 +
    Math.max(0.0, sc.brent) / 40.0 +
    Math.max(0.0, sc.rateBps) / 300.0 +
    Math.max(0.0, sc.fxPct) / 35.0;
  const xi = 1.32 + Math.min(0.65, stressScore * 0.35);
  const z50 = skewTQuantile(0.5, xi, 5.5);
  const z95 = skewTQuantile(0.95, xi, 5.5);

  const rows: MansoubHorizonRow[] = [];

  for (let h = 0; h < 5; h++) {
    const w = decay[h] ?? 0.18;
    const brentD = sc.brent * w;
    const wheatDp = (sc.wheat / 100.0) * w;
    const globRateD = (sc.rateBps / 10000.0) * w;
    const epsFx = (sc.fxPct / 100.0) * (h === 0 ? 1.0 : 0.25 * w);
    const tauPass = h === 0 ? sc.tau : sc.tau * 0.5;
    const egpUsdT = c.egp_usd * (1.0 + epsFx);

    if (h > 0) {
      piBaseCurr = Math.max(0.08, 0.62 * piBaseCurr + 0.38 * c.pi_target);
      iCbeBaseCurr = Math.max(0.115, iCbeBaseCurr - 0.014);
    }
    iDomBaseCurr = Math.max(0.135, iDomBaseCurr - (c.i_dom_step[h] ?? 0.0042));
    const deflRef = c.defl_sched[h] ?? 0.065;
    const gRealRef = c.g_real_sched[h] ?? 0.066;
    const sfaRef = c.sfa_sched[h] ?? 1.75;

    const piShock =
      c.fx_cpi_pt * epsFx + c.fuel_cpi_pt * tauPass + c.wheat_cpi_pt * wheatDp;
    const deltaPiT = 0.62 * deltaPiPrev + piShock;
    const piT = Math.max(0.05, piBaseCurr + deltaPiT);
    const deflT = deflRef + 0.3 * Math.max(0.0, deltaPiT);
    const yHat =
      -0.12 * Math.max(0.0, deltaICbePrev - deltaPiT) -
      0.028 * mult * Math.max(0.0, tauPass) -
      0.00022 * Math.max(0.0, brentD) -
      0.015 * Math.max(0.0, epsFx) -
      0.08 * Math.max(0.0, globRateD) -
      0.003 * Math.max(0.0, sc.fci) * w;
    const gRealT = Math.max(0.02, Math.min(0.075, gRealRef + yHat));
    const gNomT = (1.0 + gRealT) * (1.0 + deflT) - 1.0;

    if (h >= 1) gdpB = gdpB * (1.0 + gNomT);

    const brentT = c.brent_base + brentD;
    const collarCovered = Math.max(
      0.0,
      Math.min(brentT, c.collar_high) - c.collar_low,
    );
    const brentNetD = brentD - c.oil_hedge * collarCovered;
    const fuelGrossB =
      (brentNetD * egpUsdT + c.brent_base * (egpUsdT - c.egp_usd)) *
      (c.fuel_mmbbl / 1000.0) *
      1.12;
    const fuelBasePool = c.brent_base * c.egp_usd * (c.fuel_mmbbl / 1000.0) * 0.35;
    const fuelSavTau = tauPass * (fuelBasePool + Math.max(0.0, fuelGrossB));
    const netFuelB = fuelGrossB - fuelSavTau;
    const wheatB =
      (c.wheat_base * (1.0 + wheatDp) * egpUsdT - c.wheat_base * c.egp_usd) *
      (c.wheat_mmt / 1000.0);
    const renUsdM = sc.renewGw > 0 ? sc.renewGw * c.ren_save_per_gw_m : 0.0;
    const renEgpB = sc.renewGw > 0 ? (renUsdM / 1000.0) * egpUsdT : 0.0;
    const commCostB = netFuelB + wheatB - renEgpB;
    const commPctGdp = (commCostB / gdpB) * 100.0;

    const taylorDev =
      c.phi_pi * deltaPiT + 0.65 * globRateD + c.phi_y * Math.max(0.0, yHat);
    const deltaICbeT = c.rho_i * deltaICbePrev + (1.0 - c.rho_i) * taylorDev;
    const debtExcess = Math.max(0.0, dPrev - dBasePrev);
    const gfnExcess = Math.max(0.0, gfnPrev - 30.56);
    const premT =
      c.kappa_d * debtExcess +
      c.kappa_gfn * gfnExcess +
      0.0004 * Math.max(0.0, brentD) +
      0.006 * Math.max(0.0, epsFx) +
      0.002 * Math.max(0.0, sc.fci) * w;
    const deltaIDomT =
      (1.0 - c.mu_dom) * deltaIDomPrev + c.mu_dom * (deltaICbeT + premT);
    const iDomEffT = Math.max(0.08, iDomBaseCurr + deltaIDomT);
    const deltaIFxT =
      (1.0 - c.mu_fx) * deltaIFxPrev +
      c.mu_fx * (globRateD + (h === 0 ? 0.8 : 0.56) * premT);
    const iFxEffT = Math.max(0.02, c.i_fx_init + deltaIFxT);

    const revGrowthDeltaPct = c.rev_gdp * (gRealT - gRealRef) * 100.0;
    const revenuesPctGdp = Math.max(5.0, c.rev_gdp * 100.0 + revGrowthDeltaPct);
    const pbBase = c.pb_base + (sc.pbDeltaPct ?? 0);
    const pbT = pbBase - commPctGdp + revGrowthDeltaPct;
    const sfaT = sfaRef + 0.35 * Math.max(0.0, epsFx);

    const alphaPrev = alphaFx;
    const domShare = 1.0 - alphaPrev;
    const domComp = ((1.0 + iDomEffT) / (1.0 + gNomT)) * domShare * dPrev;
    const fxComp =
      (((1.0 + iFxEffT) * (1.0 + epsFx)) / (1.0 + gNomT)) * alphaPrev * dPrev;
    const dT = Math.max(10.0, domComp + fxComp - pbT + sfaT);
    const fxDebtPctGdp = Math.min(0.65 * dT, Math.max(0.05 * dT, fxComp));
    alphaFx = fxDebtPctGdp / dT;

    const intDom = (iDomEffT * domShare * dPrev) / (1.0 + gNomT);
    const intFx = (iFxEffT * (1.0 + epsFx) * alphaPrev * dPrev) / (1.0 + gNomT);
    const totInt = intDom + intFx;
    const overallDef = totInt - pbT;
    const amortDom = (c.mu_dom * domShare * dPrev) / (1.0 + gNomT);
    const amortFx = (c.mu_fx * alphaPrev * dPrev * (1.0 + epsFx)) / (1.0 + gNomT);
    const gfnT = overallDef + amortDom + amortFx;

    const revEgpB = gdpB * (revenuesPctGdp / 100.0);
    const intEgpB = gdpB * (totInt / 100.0);
    const fsEgpB = Math.max(0.0, revEgpB - intEgpB - Math.max(0.0, commCostB));

    const sigmaH =
      c.dar_base_sigma * Math.sqrt(h + 1) * (1.0 + 0.18 * stressScore);
    const dar95 = cz(dT + sigmaH * (z95 - z50), 2);

    rows.push({
      horizonIdx: h + 1,
      fiscalYear: c.fiscalYears[h] ?? `FY${26 + h}`,
      debtPctGdp: cz(dT, 2),
      dar95PctGdp: dar95,
      primaryBalancePctGdp: cz(pbT, 2),
      overallDeficitPctGdp: cz(overallDef, 2),
      interestPctGdp: cz(totInt, 2),
      fiscalSpaceEgpB: cz(fsEgpB, 1),
      gfnPctGdp: cz(gfnT, 2),
      inflationPct: cz(piT * 100.0, 2),
      renewableGasSavingsUsdM: cz(renUsdM, 1),
    });

    const gNomBase = (1.0 + gRealRef) * (1.0 + deflRef) - 1.0;
    const domB =
      ((1.0 + iDomBaseCurr) / (1.0 + gNomBase)) * (1.0 - alphaFxBase) * dBasePrev;
    const fxB =
      ((1.0 + c.i_fx_init) / (1.0 + gNomBase)) * alphaFxBase * dBasePrev;
    const dBaseNext = Math.max(10.0, domB + fxB - pbBase + sfaRef);
    alphaFxBase =
      Math.min(0.65 * dBaseNext, Math.max(0.05 * dBaseNext, fxB)) / dBaseNext;
    dBasePrev = dBaseNext;

    dPrev = dT;
    gfnPrev = gfnT;
    deltaPiPrev = deltaPiT;
    deltaICbePrev = deltaICbeT;
    deltaIDomPrev = deltaIDomT;
    deltaIFxPrev = deltaIFxT;
  }

  const fy30 = rows[4];
  const fy27 = rows[1];
  const fy30DebtPct = fy30?.debtPctGdp ?? 69.5;
  const fy30Dar95Pct = fy30?.dar95PctGdp ?? 80.0;
  const fy27FiscalSpaceEgpB = fy27?.fiscalSpaceEgpB ?? 0;

  return {
    debtCeilingPct: MANSOUB_VERIFIED_METRICS.fy30CeilingPct,
    fy30DebtPct,
    fy30Dar95Pct,
    fy27FiscalSpaceEgpB,
    exceedsCeiling: fy30DebtPct > MANSOUB_VERIFIED_METRICS.fy30CeilingPct,
    rows,
    naiveNarrative: `Naive LLM prose guesses FY30 debt stays near ${(66.2 - sc.renewGw * 0.3).toFixed(1)}% regardless of +$${sc.brent} Brent collar bounds, omits Stock-Flow Adjustment (${MANSOUB_CFG.sfa_sched[0]}% GDP), and invents fiscal space without Skewed-t DaR95 tail bounds.`,
  };
}

// ============================================================================
// Instrument 03: API-Forensics & Multi-Vendor Critic Tamper Console
// ============================================================================

export interface ForensicsInput {
  mode: GateMode;
  flipSignatureByte: boolean;
  injectDsmlLeak: boolean;
  starveThinkingBudget: boolean;
}

export interface ForensicsCheck {
  probeId: string;
  label: string;
  passed: boolean;
  observed: string;
}

export interface ForensicsVerdict {
  mode: GateMode;
  statusCode: number;
  verdict: "VERIFIED_FRONTIER" | "BLOCKED_TAMPER_FAIL" | "FALSE_PASS";
  headline: string;
  checks: ForensicsCheck[];
  traceLines: string[];
  criticSummary: string;
}

export function evaluateForensicsProbe(input: ForensicsInput): ForensicsVerdict {
  const { mode, flipSignatureByte, injectDsmlLeak, starveThinkingBudget } = input;

  if (mode === "naive") {
    return {
      mode,
      statusCode: 200,
      verdict: "FALSE_PASS",
      headline: "Naive ping ('Say hello') returned HTTP 200 OK; proxy corruption unmeasured.",
      checks: [
        {
          probeId: "sig-replay",
          label: "3-Step thinking.signature integrity",
          passed: true,
          observed: "Skipped: single-turn prompt sent without signature mutation.",
        },
        {
          probeId: "dsml-leak",
          label: "Internal tool-wire leak scan",
          passed: true,
          observed: "Skipped: raw completion tokens accepted verbatim.",
        },
        {
          probeId: "budget-starve",
          label: "Reasoning budget & billing clamp",
          passed: true,
          observed: "Skipped: completion_tokens billing ratio unchecked.",
        },
      ],
      traceLines: [
        "POST /v1/messages { model: 'proxy-route', prompt: 'Say hello' }",
        "<- HTTP/1.1 200 OK (184ms) { text: 'Hello!' }",
        "[WARN] Spoofed or downgraded gateway passes shallow health probe.",
      ],
      criticSummary: "Single-model self-check passed without independent diff verification.",
    };
  }

  const sigPassed = !flipSignatureByte;
  const dsmlPassed = !injectDsmlLeak;
  const budgetPassed = !starveThinkingBudget;
  const allPassed = sigPassed && dsmlPassed && budgetPassed;

  return {
    mode,
    statusCode: allPassed ? 200 : 400,
    verdict: allPassed ? "VERIFIED_FRONTIER" : "BLOCKED_TAMPER_FAIL",
    headline: allPassed
      ? "All 3 cryptographic & protocol invariants passed. Upstream frontier authenticity confirmed."
      : "Relay quarantine triggered: protocol invariants rejected corrupted or stripped payload.",
    checks: [
      {
        probeId: "sig-replay",
        label: "3-Step thinking.signature integrity",
        passed: sigPassed,
        observed: sigPassed
          ? "Mutated middle byte rejected with HTTP 400 Invalid Signature (authentic frontier verifier)."
          : "FAULT: Mutated signature byte accepted with HTTP 200 -> signature check bypassed or spoofed.",
      },
      {
        probeId: "dsml-leak",
        label: "Internal tool-wire leak scan",
        passed: dsmlPassed,
        observed: dsmlPassed
          ? "0 <｜DSML｜> or <tool_call> wire tokens leaked into user-facing stream."
          : "FAULT: Raw <｜DSML｜> / <tool_call> envelope leaked in content stream.",
      },
      {
        probeId: "budget-starve",
        label: "Reasoning budget & billing clamp",
        passed: budgetPassed,
        observed: budgetPassed
          ? "max_tokens=5 clamped output (<=25 billed tokens) and reasoning budget honored."
          : "FAULT: finish_reason=max_tokens truncation with >25 completion token inflation.",
      },
    ],
    traceLines: [
      flipSignatureByte
        ? "PROBE 1 [FAIL]: flip(sig[len/2], 'A'<->'B') -> expected HTTP 400, observed 200"
        : "PROBE 1 [PASS]: flip(sig[len/2], 'A'<->'B') -> HTTP 400 signature_mismatch",
      injectDsmlLeak
        ? "PROBE 2 [FAIL]: stream_scan() matched <｜DSML｜function_calls> wire leak"
        : "PROBE 2 [PASS]: stream_scan() 0 internal XML/DSML delimiters",
      starveThinkingBudget
        ? "PROBE 3 [FAIL]: max_tokens=5 returned comp_tokens=64 (billing overcharge)"
        : "PROBE 3 [PASS]: max_tokens=5 honored (comp_tokens=5, thinking intact)",
    ],
    criticSummary: allPassed
      ? "Parallel Dual-Slot Critic (Slot A + Slot B): 0 P0 / 0 P1 findings."
      : "Parallel Dual-Slot Critic (Slot A + Slot B): BLOCKED_P0 -> quarantine upstream key.",
  };
}

// ============================================================================
// Instrument 04: AmirFlow Voice Capsule & Headless Windows 11 UIA
// ============================================================================

export type AmirFlowStage = 0 | 1 | 2;
export type UiaTargetRef = "edit_04" | "pwd_01";

export interface AmirFlowState {
  mode: GateMode;
  stage: AmirFlowStage;
  targetRef: UiaTargetRef;
  stageLabel: string;
  arabicLead: string;
  latinTerm1: string;
  arabicMid: string;
  latinTerm2: string;
  spansSummary: string;
  uiaAction: "PASTE_TEXT" | "REFUSED_PASSWORD_FIELD" | "UNSAFE_WRITE";
  uiaNote: string;
}

export const AMIRFLOW_METRICS = {
  installerMb: 3.5,
  portableMb: 4.1,
  footprintCapMb: 9,
  idleRamMb: 33,
  alignmentMs: 10,
  uiaProbeMs: 21,
  rustTestsPassed: 31,
  rustTestsTotal: 31,
} as const;

export function evaluateAmirFlowStep(
  mode: GateMode,
  stage: AmirFlowStage,
  targetRef: UiaTargetRef,
): AmirFlowState {
  const isPassword = targetRef === "pwd_01";

  if (mode === "naive") {
    return {
      mode,
      stage,
      targetRef,
      stageLabel: "Unaligned Raw Transliteration",
      arabicLead: "راجع الليتنسي قبل الديبلوي",
      latinTerm1: "",
      arabicMid: "",
      latinTerm2: "",
      spansSummary: "No 10 ms forced alignment; Latin engineering terms collapsed into Arabic phonetics.",
      uiaAction: isPassword ? "UNSAFE_WRITE" : "PASTE_TEXT",
      uiaNote: isPassword
        ? "UNSAFE: Blind clipboard Ctrl+V fired into focused password input (@ref:pwd_01)."
        : "Mouse-hijack click + blind clipboard paste into active window.",
    };
  }

  const stageText =
    stage === 0
      ? {
          stageLabel: "Stage 0: Raw Acoustic Capture (16 kHz PCM)",
          arabicLead: "راجع الليتنسي قبل الديبلوي",
          latinTerm1: "",
          arabicMid: "",
          latinTerm2: "",
          spansSummary: "Captured Egyptian Arabic + English loanwords prior to teacher alignment.",
        }
      : stage === 1
        ? {
            stageLabel: "Stage 1: 10 ms Cohere Forced Alignment",
            arabicLead: "راجع ال",
            latinTerm1: "[0.38s..0.84s] latency",
            arabicMid: "قبل ال",
            latinTerm2: "[1.12s..1.66s] deploy",
            spansSummary: "2 foreign spans pinned on 10 ms acoustic lattice without cloud latency.",
          }
        : {
            stageLabel: "Stage 2: Restored BiDi Code-Switch Output",
            arabicLead: "راجع ال",
            latinTerm1: "latency",
            arabicMid: "قبل ال",
            latinTerm2: "deploy",
            spansSummary: "Deterministic BiDi restore preserving exact Latin casing and RTL flow.",
          };

  return {
    mode,
    stage,
    targetRef,
    ...stageText,
    uiaAction: isPassword ? "REFUSED_PASSWORD_FIELD" : "PASTE_TEXT",
    uiaNote: isPassword
      ? "REFUSED (21 ms UIA check): @ref:pwd_01 has IsPassword=true; paste blocked before buffer write."
      : "VERIFIED (21 ms UIA check): @ref:edit_04 writable, 0 mouse hijack, text injected cleanly.",
  };
}

// ============================================================================
// Instrument 03 (Bento): Market Microstructure & Asset-DNA
// ============================================================================

export type QuantRegime = "pocket" | "sweep" | "veto";

export const QUANT_VERIFIED_METRICS = {
  timeframes: 7,
  timeframeRange: "1m..1wk",
  assetProfiles: 51,
  l2TapeTicks: 15000,
  historicalBars: 65040,
  bayesianWeights: 30,
  macroAssets: 16,
  macroSources: 206,
  walkForwardSplit: "60/40",
  purgeGapBars: 3,
  autopsyHorizons: 3,
} as const;

export interface QuantMicrostructureState {
  regime: QuantRegime;
  pointerRatio: number;
  liquidityBins: number[];
  micropricePath: number[];
  orderImbalancePct: number;
  flowToxicityPct: number;
  vetoActive: boolean;
  statusLabel: string;
}

export function evaluateQuantMicrostructure(
  regime: QuantRegime,
  pointerRatio: number,
): QuantMicrostructureState {
  const ratio = Math.max(0, Math.min(1, Number.isFinite(pointerRatio) ? pointerRatio : 0.5));
  const focalBin = 2 + ratio * 9;

  const liquidityBins = Array.from({ length: 14 }, (_, idx) => {
    const dist = Math.abs(idx - focalBin);
    const pocketPeak = Math.exp(-(dist * dist) / 4.2);
    const secondaryNode = Math.exp(-Math.pow(idx - (11 - focalBin * 0.4), 2) / 5.5) * 0.52;
    const base =
      regime === "pocket"
        ? 0.22 + pocketPeak * 0.72 + secondaryNode * 0.3
        : regime === "sweep"
          ? 0.16 + pocketPeak * 0.46 + (idx > focalBin ? 0.28 : 0.08)
          : 0.12 + pocketPeak * 0.24 + (idx % 3 === 0 ? 0.12 : 0.04);
    return Number(Math.max(0.08, Math.min(0.98, base)).toFixed(3));
  });

  const micropricePath = Array.from({ length: 11 }, (_, idx) => {
    const t = idx / 10;
    const drift =
      regime === "pocket"
        ? Math.sin(t * Math.PI * 2 + ratio * 2.2) * 0.14
        : regime === "sweep"
          ? (t - 0.5) * 0.48 + Math.sin(t * 7 + ratio * 3.1) * 0.08
          : Math.sin(t * 14 + ratio * 4) * 0.28;
    const level = 0.5 + (ratio - 0.5) * 0.26 + drift;
    return Number(Math.max(0.12, Math.min(0.88, level)).toFixed(3));
  });

  const orderImbalancePct =
    regime === "pocket"
      ? Number(((ratio - 0.45) * 28).toFixed(1))
      : regime === "sweep"
        ? Number((24 + ratio * 38).toFixed(1))
        : Number((-34 - ratio * 22).toFixed(1));

  const flowToxicityPct =
    regime === "veto"
      ? Number((78 + ratio * 16).toFixed(1))
      : regime === "sweep"
        ? Number((41 + ratio * 19).toFixed(1))
        : Number((18 + ratio * 14).toFixed(1));

  const vetoActive = regime === "veto" || flowToxicityPct >= 75;
  const statusLabel =
    regime === "veto"
      ? "Toxicity Hold"
      : regime === "sweep"
        ? "Order Flow Lift"
        : "Balanced Pocket";

  return {
    regime,
    pointerRatio: Number(ratio.toFixed(3)),
    liquidityBins,
    micropricePath,
    orderImbalancePct,
    flowToxicityPct,
    vetoActive,
    statusLabel,
  };
}

// ============================================================================
// Instrument 04 (Bento): Auto-Forge & Sovereign Agent OS
// ============================================================================

export type ForgeScenario = "verified" | "breach";

export const FORGE_VERIFIED_METRICS = {
  rustLoc: 17275,
  twinGates: 8,
  criticSlots: 2,
  governanceInvariant: "A recorded statement does not itself authorize execution.",
} as const;

export interface ForgeGateNode {
  id: "worktree" | "critic" | "twin";
  label: string;
  passed: boolean;
}

export interface ForgeGateState {
  scenario: ForgeScenario;
  quarantined: boolean;
  mainStatus: "Sealed to main" | "Main untouched";
  verdictCode: "SEALED_TO_MAIN" | "QUARANTINED_OFF_MAIN";
  gates: readonly ForgeGateNode[];
}

export function evaluateForgeGate(scenario: ForgeScenario): ForgeGateState {
  const quarantined = scenario === "breach";
  return {
    scenario,
    quarantined,
    mainStatus: quarantined ? "Main untouched" : "Sealed to main",
    verdictCode: quarantined ? "QUARANTINED_OFF_MAIN" : "SEALED_TO_MAIN",
    gates: [
      { id: "worktree", label: "Worktree", passed: true },
      { id: "critic", label: "Cross-Critic", passed: !quarantined },
      { id: "twin", label: "8-Gate Twin", passed: !quarantined },
    ],
  };
}

// ============================================================================
// Instrument 05 (Bento): Motion & Voice-Diff Studio
// ============================================================================

export type StudioMode = "voice" | "cinema";

export const STUDIO_VERIFIED_METRICS = {
  fps: 60,
  audioKhz: 48,
  voiceRules: 153,
  humanDiffs: 66,
  visualRules: 178,
  designAudits: 150,
} as const;

export interface StudioTimelineState {
  mode: StudioMode;
  frameRatio: number;
  frameNumber: number;
  timecode: string;
  voiceRulesCount: number;
  visualRulesCount: number;
  pulseHeights: number[];
  criticAligned: boolean;
  activePassLabel: string;
}

export function evaluateStudioTimeline(
  frameRatio: number,
  mode: StudioMode,
): StudioTimelineState {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(frameRatio) ? frameRatio : 0.65));
  const frameNumber = Math.max(1, Math.min(240, Math.round(1 + clamped * 239)));
  const sec = Math.floor(frameNumber / 60);
  const rem = frameNumber % 60;
  const timecode = `00:0${sec}:${String(rem).padStart(2, "0")}`;

  const pulseHeights = Array.from({ length: 12 }, (_, idx) => {
    const t = idx / 11;
    const raw =
      mode === "voice"
        ? 0.28 + Math.abs(Math.sin(t * 9 + clamped * 4.2)) * 0.64
        : 0.22 + Math.sin(t * Math.PI) * (0.45 + 0.25 * Math.cos(t * 6 - clamped * 3.2));
    return Number(Math.max(0.14, Math.min(0.95, raw)).toFixed(3));
  });

  const criticAligned = mode === "cinema" || clamped >= 0.42;
  const activePassLabel = mode === "cinema" ? "Cinema Frame" : "Voice Rhythm";

  return {
    mode,
    frameRatio: Number(clamped.toFixed(3)),
    frameNumber,
    timecode,
    voiceRulesCount: STUDIO_VERIFIED_METRICS.voiceRules,
    visualRulesCount: STUDIO_VERIFIED_METRICS.visualRules,
    pulseHeights,
    criticAligned,
    activePassLabel,
  };
}
