export type LedgerPostingType = 'HOLD' | 'SETTLE' | 'RELEASE';
export type LedgerBucket = 'subscription' | 'addon' | 'topup';
export type RoutingNode = 'standard' | 'ultra';

export interface LedgerEntry {
  id: string;
  runId: string;
  timestamp: string;
  agentCode: 'SI-AGENT-01' | 'SI-AGENT-02' | 'SI-AGENT-03' | 'AUTOMATION';
  type: LedgerPostingType;
  credits: number;
  bucket: LedgerBucket;
  summary: string;
  bilingualPivotApplied: boolean;
  tokensSaved: number;
}

export interface TokenCostAnalysis {
  rawInputChars: number;
  isBanglaHeavy: boolean;
  naiveTokens: number;
  pivotTokens: number;
  tokensSaved: number;
  savingsPercent: number;
  estimatedCredits: number;
  routingNode: RoutingNode;
}

export interface BdtInvoiceBreakdown {
  subtotalBdt: number;
  itesVatPercent: number;
  itesVatBdt: number;
  totalPayableBdt: number;
}

export interface CircuitBreakerResult {
  allowed: boolean;
  reason?: string;
  estimatedCredits: number;
  maxCreditsPerRun: number;
}

const BANGLA_CHAR_REGEX = /[\u0980-\u09FF]/g;

/**
 * Computes token usage comparing naive Bangla tokenization (~3.5x multiplier)
 * against HAMOODI SI's Bilingual Pivot Pattern (~1.45x multiplier).
 */
export function analyzeBilingualPivot(
  text: string,
  bilingualPivotEnabled: boolean,
  routingNode: RoutingNode,
): TokenCostAnalysis {
  const trimmed = text.trim();
  const rawInputChars = trimmed.length;
  const banglaMatches = trimmed.match(BANGLA_CHAR_REGEX);
  const banglaChars = banglaMatches ? banglaMatches.length : 0;
  const banglaRatio = rawInputChars > 0 ? banglaChars / rawInputChars : 0;
  const isBanglaHeavy = banglaRatio >= 0.15;

  const baseTokens = Math.max(12, Math.ceil(rawInputChars / 4));
  const naiveMultiplier = isBanglaHeavy ? 3.5 : 1.15;
  const pivotMultiplier = isBanglaHeavy ? (bilingualPivotEnabled ? 1.45 : 3.5) : 1.05;

  const naiveTokens = Math.ceil(baseTokens * naiveMultiplier);
  const pivotTokens = Math.ceil(baseTokens * pivotMultiplier);
  const tokensSaved = Math.max(0, naiveTokens - pivotTokens);
  const savingsPercent =
    naiveTokens > 0 ? Math.round((tokensSaved / naiveTokens) * 100) : 0;

  const nodeWeight = routingNode === 'ultra' ? 2.4 : 1.0;
  const estimatedCredits = Math.max(1, Math.ceil((pivotTokens / 120) * nodeWeight));

  return {
    rawInputChars,
    isBanglaHeavy,
    naiveTokens,
    pivotTokens,
    tokensSaved,
    savingsPercent,
    estimatedCredits,
    routingNode,
  };
}

/**
 * Guardrail preventing runaway multi-step loops from draining workspace credits.
 */
export function checkRunawayCircuitBreaker(
  estimatedCredits: number,
  maxCreditsPerRun: number,
): CircuitBreakerResult {
  const safeCap = Math.max(1, maxCreditsPerRun);
  if (estimatedCredits > safeCap) {
    return {
      allowed: false,
      reason: `Runaway Circuit Breaker tripped: estimated ${estimatedCredits} credits exceeds per-run cap of ${safeCap}.`,
      estimatedCredits,
      maxCreditsPerRun: safeCap,
    };
  }
  return {
    allowed: true,
    estimatedCredits,
    maxCreditsPerRun: safeCap,
  };
}

/**
 * Deterministic Double-Entry Ledger balance calculator.
 * HOLD reserves credits; SETTLE finalizes actual spend (replacing HOLD for that run);
 * RELEASE refunds the HOLD if a run fails or is stopped before completion.
 */
export function computeLedgerSummary(entries: LedgerEntry[]): {
  activeHolds: number;
  totalSettled: number;
  totalReleased: number;
  totalTokensSaved: number;
  netCommittedCredits: number;
} {
  const byRun = new Map<
    string,
    { held: number; settled: number; released: number }
  >();
  let totalTokensSaved = 0;

  for (const entry of entries) {
    const current = byRun.get(entry.runId) ?? { held: 0, settled: 0, released: 0 };
    if (entry.type === 'HOLD') current.held += entry.credits;
    if (entry.type === 'SETTLE') {
      current.settled += entry.credits;
      totalTokensSaved += entry.tokensSaved;
    }
    if (entry.type === 'RELEASE') current.released += entry.credits;
    byRun.set(entry.runId, current);
  }

  let activeHolds = 0;
  let totalSettled = 0;
  let totalReleased = 0;

  for (const run of byRun.values()) {
    totalSettled += run.settled;
    totalReleased += run.released;
    if (run.settled === 0 && run.released === 0) {
      activeHolds += run.held;
    }
  }

  return {
    activeHolds,
    totalSettled,
    totalReleased,
    totalTokensSaved,
    netCommittedCredits: activeHolds + totalSettled,
  };
}

/**
 * Bangladesh ITES 5% VAT calculation (Mushak 6.3 indicative invoice breakdown).
 */
export function computeBdtInvoice(subtotalBdt: number): BdtInvoiceBreakdown {
  const cleanSubtotal = Math.max(0, Math.round(subtotalBdt));
  const itesVatPercent = 5;
  const itesVatBdt = Math.round((cleanSubtotal * itesVatPercent) / 100);
  return {
    subtotalBdt: cleanSubtotal,
    itesVatPercent,
    itesVatBdt,
    totalPayableBdt: cleanSubtotal + itesVatBdt,
  };
}
