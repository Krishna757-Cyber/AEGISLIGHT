import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Calculator, DollarSign, ShieldAlert } from 'lucide-react';
import type { CostInputs, JargonTranslation } from '../../types/aegis';
import {
  calculateCostOfSigning,
  COST_DISCLAIMER,
} from '../../features/cost-calculator/costEngine';

interface CostOfSigningChartProps {
  inputs: CostInputs;
  onChangeInputs?: (next: CostInputs) => void;
  jargonTranslations?: JargonTranslation[];
  editable?: boolean;
}

export const CostOfSigningPanel: React.FC<CostOfSigningChartProps> = ({
  inputs,
  onChangeInputs,
  jargonTranslations = [],
  editable = true,
}) => {
  const projection = useMemo(() => calculateCostOfSigning(inputs), [inputs]);
  const maxMonths = Math.max(12, Math.min(60, projection.schedule.length || 60));
  const [selectedMonth, setSelectedMonth] = useState<number>(Math.min(60, maxMonths));

  const clampedMonth = Math.min(selectedMonth, Math.max(1, projection.schedule.length || 1));
  const currentPoint =
    projection.schedule.length > 0 ? projection.schedule[clampedMonth - 1] : null;

  // Sample 10 bars across [1 .. clampedMonth] for crisp 3D-styled visualization
  const chartBars = useMemo(() => {
    if (!projection.isComplete || projection.schedule.length === 0) return [];
    const slice = projection.schedule.slice(0, clampedMonth);
    const step = Math.max(1, Math.floor(slice.length / 10));
    const sampled = slice.filter((_, i) => i % step === 0 || i === slice.length - 1).slice(0, 10);
    const maxVal = Math.max(
      ...sampled.map((s) => s.totalOutflow + s.penaltyExposure),
      1
    );
    return sampled.map((pt) => ({
      ...pt,
      principalH: (pt.cumulativePrincipal / maxVal) * 100,
      interestH: (pt.cumulativeInterest / maxVal) * 100,
      feePenaltyH: ((pt.cumulativeFees + pt.penaltyExposure) / maxVal) * 100,
    }));
  }, [projection, clampedMonth]);

  const updateNum = (field: keyof CostInputs, raw: string) => {
    if (!onChangeInputs) return;
    const trimmed = raw.trim();
    const val = trimmed === '' ? null : Number.parseFloat(trimmed);
    onChangeInputs({
      ...inputs,
      [field]: val !== null && Number.isNaN(val) ? null : val,
    });
  };

  return (
    <div className="space-y-6">
      {/* Editable Inputs Grid */}
      {editable && onChangeInputs && (
        <div className="aegis-panel p-4 md:p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              <h3 className="font-heading text-sm font-semibold">
                Contract Financial Parameters
              </h3>
            </div>
            <span className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
              Deterministic JS Amortization · Zero fabricated defaults
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Principal ($)', key: 'principal' as const, placeholder: 'e.g. 12000' },
              { label: 'Standard APR (%)', key: 'apr' as const, placeholder: 'e.g. 29.99' },
              { label: 'Term (Months)', key: 'termMonths' as const, placeholder: 'e.g. 60' },
              { label: 'Upfront Fees ($)', key: 'upfrontFees' as const, placeholder: 'e.g. 350' },
              { label: 'Monthly Fees ($)', key: 'monthlyFees' as const, placeholder: 'e.g. 0' },
              { label: 'Promo Period (Mo)', key: 'promoMonths' as const, placeholder: 'e.g. 12' },
              { label: 'Promo APR (%)', key: 'promoApr' as const, placeholder: 'e.g. 0' },
              { label: 'Late Penalty ($)', key: 'latePenalty' as const, placeholder: 'e.g. 45' },
            ].map((field) => (
              <label key={field.key} className="block space-y-1">
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {field.label}
                </span>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={inputs[field.key] ?? ''}
                  onChange={(e) => updateNum(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  className="w-full px-2.5 py-1.5 rounded-md font-mono text-xs outline-none transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Missing info warnings */}
      {projection.missingWarnings.length > 0 && (
        <div
          className="aegis-panel p-4 flex items-start gap-3"
          style={{ borderLeft: '3px solid var(--status-warning)' }}
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--status-warning)' }} />
          <div className="space-y-1">
            <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Missing Contract Figures Required for Full Schedule
            </div>
            <ul className="text-xs space-y-0.5 list-disc list-inside" style={{ color: 'var(--text-secondary)' }}>
              {projection.missingWarnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* KPI Metrics + Month 1 -> Year 5 Slider + 3D-Styled Cumulative Bar Chart */}
      {projection.isComplete && (
        <div className="aegis-panel p-5 space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              {
                label: 'Est. Monthly Payment',
                val: `$${projection.estimatedMonthlyPayment.toLocaleString()}`,
                accent: 'var(--accent-primary)',
              },
              {
                label: 'Total Repayment',
                val: `$${projection.totalRepayment.toLocaleString()}`,
                accent: 'var(--text-primary)',
              },
              {
                label: 'Total Interest',
                val: `$${projection.totalInterest.toLocaleString()}`,
                accent: '#FF5C70',
              },
              {
                label: 'Total Fees',
                val: `$${projection.totalFees.toLocaleString()}`,
                accent: 'var(--status-warning)',
              },
              {
                label: '5-Year Cumulative Cost',
                val: `$${projection.fiveYearCost.toLocaleString()}`,
                accent: 'var(--accent-violet)',
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="p-3 rounded-lg"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {kpi.label}
                </div>
                <div
                  className="text-lg md:text-xl font-display font-bold tabular-nums mt-0.5"
                  style={{ color: kpi.accent }}
                >
                  {kpi.val}
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Timeline Slider: Month 1 to Year 5 */}
          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="cost-horizon-slider"
                className="text-xs font-semibold flex items-center gap-2"
                style={{ color: 'var(--text-primary)' }}
              >
                <DollarSign className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                Interactive Cost Horizon: Month {clampedMonth} (Year{' '}
                {Math.max(1, Math.ceil(clampedMonth / 12))})
              </label>
              {currentPoint && (
                <div className="flex flex-wrap gap-3 text-xs font-mono">
                  <span style={{ color: 'var(--accent-primary)' }}>
                    Principal: ${currentPoint.cumulativePrincipal.toLocaleString()}
                  </span>
                  <span className="aegis-danger-text font-semibold">
                    Interest + Penalties: $
                    {(
                      currentPoint.cumulativeInterest + currentPoint.penaltyExposure
                    ).toLocaleString()}
                  </span>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    Remaining: ${currentPoint.remainingBalance.toLocaleString()}
                  </span>
                </div>
              )}
            </div>
            <input
              id="cost-horizon-slider"
              type="range"
              min={1}
              max={Math.max(1, projection.schedule.length)}
              value={clampedMonth}
              onChange={(e) => setSelectedMonth(Number.parseInt(e.target.value, 10))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
              <span>Month 1</span>
              <span>Year 1 (Mo 12)</span>
              <span>Year 3 (Mo 36)</span>
              <span>Year 5 (Mo {Math.min(60, projection.schedule.length)})</span>
            </div>
          </div>

          {/* 3D Perspective Stacked Visualization */}
          <div
            className="p-4 rounded-xl relative overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between text-[11px] mb-4">
              <span className="font-mono uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Cumulative Outflow Growth (Principal vs Compounding Interest &amp; Penalties)
              </span>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400 inline-block" /> Principal
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" /> Interest
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block" /> Fees/Penalty
                </span>
              </div>
            </div>

            <div className="h-52 flex items-end justify-between gap-2 md:gap-3 pt-4">
              {chartBars.map((bar) => (
                <div
                  key={bar.month}
                  className="flex-1 h-full flex flex-col justify-end items-center group"
                >
                  <div
                    className="w-full max-w-[38px] flex flex-col-reverse rounded-t-md overflow-hidden relative transition-transform duration-200 group-hover:-translate-y-1"
                    style={{
                      height: `${Math.max(
                        8,
                        bar.principalH + bar.interestH + bar.feePenaltyH
                      )}%`,
                      boxShadow: '6px 0 14px rgba(0, 0, 0, 0.25)',
                    }}
                    title={`Month ${bar.month}: Outflow $${bar.totalOutflow.toLocaleString()}`}
                  >
                    <motion.div
                      layout
                      style={{
                        height: `${
                          (bar.principalH /
                            Math.max(1, bar.principalH + bar.interestH + bar.feePenaltyH)) *
                          100
                        }%`,
                        background: 'linear-gradient(180deg, #36D9FF, #1D8CE0)',
                      }}
                    />
                    <motion.div
                      layout
                      style={{
                        height: `${
                          (bar.interestH /
                            Math.max(1, bar.principalH + bar.interestH + bar.feePenaltyH)) *
                          100
                        }%`,
                        background: 'linear-gradient(180deg, #FF5C70, #C92A42)',
                      }}
                    />
                    <motion.div
                      layout
                      style={{
                        height: `${
                          (bar.feePenaltyH /
                            Math.max(1, bar.principalH + bar.interestH + bar.feePenaltyH)) *
                          100
                        }%`,
                        backgroundColor: '#FFB84D',
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-mono mt-2" style={{ color: 'var(--text-muted)' }}>
                    M{bar.month}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Scenario Comparison */}
          <div className="grid md:grid-cols-3 gap-3">
            {projection.scenarios.map((sc, idx) => (
              <div
                key={sc.label}
                className="p-3.5 rounded-lg space-y-1.5"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: `1px solid ${
                    idx === 2 ? 'rgba(255, 92, 112, 0.35)' : 'var(--border-subtle)'
                  }`,
                }}
              >
                <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {sc.label}
                </div>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {sc.description}
                </p>
                <div className="pt-1 flex justify-between text-xs font-mono">
                  <span style={{ color: 'var(--text-secondary)' }}>Total Repayment</span>
                  <span
                    className="font-bold"
                    style={{ color: idx === 2 ? '#FF5C70' : 'var(--accent-primary)' }}
                  >
                    ${sc.totalRepayment.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] font-mono">
                  <span style={{ color: 'var(--text-muted)' }}>Total Interest</span>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    ${sc.totalInterest.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Assumptions */}
          {projection.assumptions.length > 0 && (
            <div className="text-xs space-y-1" style={{ color: 'var(--text-secondary)' }}>
              <div className="font-semibold">Calculation Basis &amp; Assumptions:</div>
              <ul className="list-disc list-inside space-y-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {projection.assumptions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Side-by-Side Legal Jargon vs Plain English Translation */}
      {jargonTranslations.length > 0 && (
        <div className="aegis-panel p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" style={{ color: 'var(--status-warning)' }} />
            <h3 className="font-heading text-sm font-semibold">
              Clause-by-Clause Plain-English Translation
            </h3>
          </div>
          <div className="space-y-3">
            {jargonTranslations.map((item, idx) => (
              <div
                key={idx}
                className="grid md:grid-cols-2 gap-3 p-3.5 rounded-lg"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Original Clause · {item.category}
                  </div>
                  <p
                    className={`text-xs leading-relaxed ${
                      item.highlightSeverity === 'high' ? 'aegis-danger-text font-medium' : 'opacity-70'
                    }`}
                  >
                    {item.original}
                  </p>
                </div>
                <div
                  className="space-y-1 md:pl-3 md:border-l"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="text-[10px] font-mono uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
                    Plain English Impact
                  </div>
                  <p className="text-xs font-semibold leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                    {item.plainEnglish}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mandatory Disclaimer */}
      <p
        className="text-[11px] font-mono text-center py-2 px-3 rounded-lg"
        style={{
          color: 'var(--text-muted)',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {COST_DISCLAIMER}
      </p>
    </div>
  );
};
