import type { CostInputs, CostProjection, CostScenario, MonthlyCostPoint } from '../../types/aegis';

export const COST_DISCLAIMER =
  'Estimates are based on the information provided. This is not legal or financial advice.';

export const EMPTY_COST_INPUTS: CostInputs = {
  principal: null,
  apr: null,
  upfrontFees: null,
  monthlyFees: null,
  promoMonths: null,
  promoApr: null,
  latePenalty: null,
  termMonths: null,
  compounding: 'monthly',
};

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Standard level-payment formula for principal P, periodic monthly rate r, remaining months n.
 */
function computeScheduledPayment(balance: number, monthlyRate: number, months: number): number {
  if (months <= 0 || balance <= 0) return 0;
  if (monthlyRate <= 0) return balance / months;
  const factor = Math.pow(1 + monthlyRate, months);
  return (balance * monthlyRate * factor) / (factor - 1);
}

/**
 * Computes exact multi-period amortization, promotional APR transitions, fees,
 * 5-year cumulative horizon, and comparison scenarios strictly from provided values.
 */
export function calculateCostOfSigning(inputs: CostInputs): CostProjection {
  const missingWarnings: string[] = [];
  const assumptions: string[] = [];

  if (inputs.principal === null || inputs.principal <= 0) {
    missingWarnings.push('Principal amount is missing or zero.');
  }
  if (inputs.apr === null || inputs.apr < 0) {
    missingWarnings.push('Annual Percentage Rate (APR) was not detected or entered.');
  }
  if (inputs.termMonths === null || inputs.termMonths <= 0) {
    missingWarnings.push('Repayment term (in months) is required to compute a payment schedule.');
  }

  if (missingWarnings.length > 0) {
    return {
      isComplete: false,
      estimatedMonthlyPayment: 0,
      totalRepayment: 0,
      totalInterest: 0,
      totalFees: round2((inputs.upfrontFees ?? 0) + (inputs.monthlyFees ?? 0)),
      fiveYearCost: 0,
      effectiveApr: inputs.apr ?? 0,
      schedule: [],
      scenarios: [],
      assumptions: ['Waiting for Principal, APR, and Repayment Term to run amortization.'],
      missingWarnings,
      disclaimer: COST_DISCLAIMER,
    };
  }

  const principal = inputs.principal!;
  const standardApr = inputs.apr!;
  const termMonths = Math.min(360, Math.max(1, Math.round(inputs.termMonths!)));
  const upfrontFees = Math.max(0, inputs.upfrontFees ?? 0);
  const monthlyFees = Math.max(0, inputs.monthlyFees ?? 0);
  const promoMonths = Math.min(termMonths, Math.max(0, Math.round(inputs.promoMonths ?? 0)));
  const promoApr = Math.max(0, inputs.promoApr ?? standardApr);
  const latePenalty = Math.max(0, inputs.latePenalty ?? 0);

  if (inputs.upfrontFees === null) {
    assumptions.push('Upfront origination/closing fees assumed $0 (not specified).');
  }
  if (inputs.monthlyFees === null) {
    assumptions.push('Recurring monthly servicing fees assumed $0 (not specified).');
  }
  if (promoMonths > 0) {
    assumptions.push(
      `Promotional ${promoApr}% APR applied for months 1-${promoMonths}, transitioning to ${standardApr}% APR thereafter.`
    );
  }
  assumptions.push(
    `Compounding mode: ${inputs.compounding === 'daily' ? 'Daily effective rate converted to monthly' : 'Standard monthly compounding'}.`
  );

  const toMonthlyRate = (annualPct: number): number => {
    const dec = annualPct / 100;
    if (dec <= 0) return 0;
    if (inputs.compounding === 'daily') {
      return Math.pow(1 + dec / 365, 365 / 12) - 1;
    }
    return dec / 12;
  };

  let balance = principal;
  let cumulativePrincipal = 0;
  let cumulativeInterest = 0;
  let cumulativeFees = upfrontFees;
  let firstMonthPayment = 0;
  const schedule: MonthlyCostPoint[] = [];

  for (let m = 1; m <= termMonths; m++) {
    const activeApr = m <= promoMonths ? promoApr : standardApr;
    const monthlyRate = toMonthlyRate(activeApr);
    const remainingTerm = termMonths - m + 1;
    const piPayment = computeScheduledPayment(balance, monthlyRate, remainingTerm);
    const interest = balance * monthlyRate;
    const principalPaid = Math.min(balance, Math.max(0, piPayment - interest));
    balance = Math.max(0, balance - principalPaid);

    cumulativePrincipal += principalPaid;
    cumulativeInterest += interest;
    cumulativeFees += monthlyFees;

    const totalMonthPayment = principalPaid + interest + monthlyFees;
    if (m === 1) firstMonthPayment = totalMonthPayment;

    // Illustrative penalty exposure if 1 missed payment occurs per 12 months
    const estimatedPenalties = latePenalty > 0 ? Math.floor((m + 6) / 12) * latePenalty : 0;

    schedule.push({
      month: m,
      year: Math.ceil(m / 12),
      monthlyPayment: round2(totalMonthPayment),
      cumulativePrincipal: round2(cumulativePrincipal),
      cumulativeInterest: round2(cumulativeInterest),
      cumulativeFees: round2(cumulativeFees),
      remainingBalance: round2(balance),
      totalOutflow: round2(cumulativePrincipal + cumulativeInterest + cumulativeFees),
      penaltyExposure: round2(estimatedPenalties),
    });
  }

  const totalInterest = round2(cumulativeInterest);
  const totalFees = round2(cumulativeFees);
  const totalRepayment = round2(principal + totalInterest + totalFees);
  const fiveYearIndex = Math.min(schedule.length, 60) - 1;
  const fiveYearCost = fiveYearIndex >= 0 ? schedule[fiveYearIndex].totalOutflow : totalRepayment;
  const effectiveApr = round2(
    ((totalInterest + totalFees) / principal / (termMonths / 12)) * 100
  );

  // Build scenarios
  const onTimeScenario: CostScenario = {
    label: 'Scheduled On-Time Path',
    description: `${termMonths} months at stated terms with zero missed payments`,
    monthlyPayment: round2(firstMonthPayment),
    totalRepayment,
    totalInterest,
    totalFees,
    fiveYearCost,
  };

  // Accelerated 12-month faster or 50% term scenario
  const fastTerm = Math.max(1, Math.round(termMonths * 0.65));
  const fastRate = toMonthlyRate(standardApr);
  const fastPi = computeScheduledPayment(principal, fastRate, fastTerm);
  const fastTotalInterest = round2(Math.max(0, fastPi * fastTerm - principal));
  const fastTotalFees = round2(upfrontFees + monthlyFees * fastTerm);
  const acceleratedScenario: CostScenario = {
    label: `Accelerated (${fastTerm} mo)`,
    description: 'Paying ~35% faster reduces cumulative interest exposure',
    monthlyPayment: round2(fastPi + monthlyFees),
    totalRepayment: round2(principal + fastTotalInterest + fastTotalFees),
    totalInterest: fastTotalInterest,
    totalFees: fastTotalFees,
    fiveYearCost: round2(principal + fastTotalInterest + fastTotalFees),
  };

  const penaltyCount = Math.max(2, Math.round(termMonths / 12));
  const stressPenaltyAmount = latePenalty > 0 ? latePenalty * penaltyCount : Math.round(principal * 0.03);
  const stressAprBump = standardApr + 6;
  const stressRate = toMonthlyRate(stressAprBump);
  const stressPi = computeScheduledPayment(principal, stressRate, termMonths);
  const stressInterest = round2(Math.max(0, stressPi * termMonths - principal));
  const stressFees = round2(totalFees + stressPenaltyAmount);
  const penaltyScenario: CostScenario = {
    label: 'Late / Penalty Stress (+6% APR)',
    description:
      latePenalty > 0
        ? `Includes ${penaltyCount} late fees ($${latePenalty} each) and penalty APR jump`
        : 'Models impact of a +6% penalty rate trigger and late charges',
    monthlyPayment: round2(stressPi + monthlyFees),
    totalRepayment: round2(principal + stressInterest + stressFees),
    totalInterest: stressInterest,
    totalFees: stressFees,
    fiveYearCost: round2(
      Math.min(termMonths, 60) * (stressPi + monthlyFees) + upfrontFees + stressPenaltyAmount
    ),
  };

  return {
    isComplete: true,
    estimatedMonthlyPayment: round2(firstMonthPayment),
    totalRepayment,
    totalInterest,
    totalFees,
    fiveYearCost,
    effectiveApr,
    schedule,
    scenarios: [onTimeScenario, acceleratedScenario, penaltyScenario],
    assumptions,
    missingWarnings,
    disclaimer: COST_DISCLAIMER,
  };
}

/**
 * Extracts explicitly stated financial figures from contract/message text.
 * Never fabricates missing numbers; leaves undetected fields as null.
 */
export function extractCostInputsFromText(text: string): Partial<CostInputs> {
  const result: Partial<CostInputs> = {};

  const principalMatch = text.match(
    /(?:principal|loan\s+amount|total\s+financed|amount\s+borrowed|credit\s+line)\s*(?:of|:)?\s*\$\s*([\d,]+(?:\.\d{1,2})?)/i
  );
  if (principalMatch) {
    result.principal = Number.parseFloat(principalMatch[1].replace(/,/g, ''));
  }

  const aprMatch = text.match(/\b(\d{1,3}(?:\.\d{1,2})?)\s*%\s*(?:APR|annual\s+percentage\s+rate)/i);
  if (aprMatch) {
    result.apr = Number.parseFloat(aprMatch[1]);
  }

  const promoMatch = text.match(
    /(\d{1,2}(?:\.\d+)?)\s*%\s*(?:intro(?:ductory)?|promo(?:tional)?)\s*(?:APR|rate)?\s*(?:for\s+)?(\d{1,2})\s*months?/i
  );
  if (promoMatch) {
    result.promoApr = Number.parseFloat(promoMatch[1]);
    result.promoMonths = Number.parseInt(promoMatch[2], 10);
  }

  const termMonthsMatch = text.match(/\b(?:term\s+of|over|repay(?:ment)?\s+period\s+of)\s+(\d{1,3})\s*(months?|years?)/i);
  if (termMonthsMatch) {
    const raw = Number.parseInt(termMonthsMatch[1], 10);
    result.termMonths = /year/i.test(termMonthsMatch[2]) ? raw * 12 : raw;
  }

  const upfrontMatch = text.match(
    /(?:origination|closing|processing|administration)\s+fee\s*(?:of|:)?\s*\$\s*([\d,]+(?:\.\d{1,2})?)/i
  );
  if (upfrontMatch) {
    result.upfrontFees = Number.parseFloat(upfrontMatch[1].replace(/,/g, ''));
  }

  const lateMatch = text.match(
    /(?:late\s+(?:payment\s+)?fee|penalty\s+fee)\s*(?:of|:)?\s*\$\s*([\d,]+(?:\.\d{1,2})?)/i
  );
  if (lateMatch) {
    result.latePenalty = Number.parseFloat(lateMatch[1].replace(/,/g, ''));
  }

  if (/compound(?:ed|ing)\s+daily/i.test(text)) {
    result.compounding = 'daily';
  }

  return result;
}
