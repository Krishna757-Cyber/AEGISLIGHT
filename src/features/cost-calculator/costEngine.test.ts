import { describe, expect, it } from 'vitest';
import {
  calculateCostOfSigning,
  COST_DISCLAIMER,
  EMPTY_COST_INPUTS,
  extractCostInputsFromText,
} from './costEngine';

describe('Cost of Signing Financial Engine', () => {
  it('flags missing fields instead of inventing contract values', () => {
    const projection = calculateCostOfSigning(EMPTY_COST_INPUTS);
    expect(projection.isComplete).toBe(false);
    expect(projection.missingWarnings.length).toBeGreaterThanOrEqual(3);
    expect(projection.disclaimer).toBe(COST_DISCLAIMER);
  });

  it('computes realistic amortization, promo transition, fees, and 5-year horizon', () => {
    const projection = calculateCostOfSigning({
      principal: 12000,
      apr: 24,
      upfrontFees: 300,
      monthlyFees: 5,
      promoMonths: 12,
      promoApr: 0,
      latePenalty: 40,
      termMonths: 60,
      compounding: 'monthly',
    });

    expect(projection.isComplete).toBe(true);
    expect(projection.schedule).toHaveLength(60);
    expect(projection.totalInterest).toBeGreaterThan(2000);
    expect(projection.totalFees).toBe(300 + 5 * 60);
    expect(projection.totalRepayment).toBeCloseTo(
      12000 + projection.totalInterest + projection.totalFees,
      1
    );
    expect(projection.scenarios).toHaveLength(3);
    expect(projection.disclaimer).toBe(COST_DISCLAIMER);
  });

  it('extracts explicitly stated principal, APR, and term from text', () => {
    const extracted = extractCostInputsFromText(
      'Loan amount of $15,000 with 0% intro APR for 6 months, then 21.5% APR over a term of 48 months with an origination fee of $250 and late fee of $35.'
    );
    expect(extracted.principal).toBe(15000);
    expect(extracted.promoApr).toBe(0);
    expect(extracted.promoMonths).toBe(6);
    expect(extracted.apr).toBe(21.5);
    expect(extracted.termMonths).toBe(48);
    expect(extracted.upfrontFees).toBe(250);
    expect(extracted.latePenalty).toBe(35);
  });
});
