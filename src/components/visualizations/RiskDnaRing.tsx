import React from 'react';
import { motion } from 'framer-motion';
import type { RiskCategory, RiskLevel } from '../../types/aegis';
import { CATEGORY_LABELS, formatRiskLevelLabel } from '../../features/risk-analysis/guardAnalyzer';
import { useTheme } from '../../contexts/ThemeContext';

interface RiskDnaRingProps {
  score: number;
  riskLevel: RiskLevel;
  categoryScores: Record<RiskCategory, number>;
}

export const RiskDnaRing: React.FC<RiskDnaRingProps> = ({
  score,
  riskLevel,
  categoryScores,
}) => {
  const { reducedMotion } = useTheme();
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const toneColor =
    riskLevel === 'high_concern'
      ? '#FF5C70'
      : riskLevel === 'needs_review'
      ? '#FFB84D'
      : riskLevel === 'insufficient_evidence'
      ? '#78BFFF'
      : '#42D6A4';

  const categories = Object.entries(categoryScores) as Array<[RiskCategory, number]>;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-48 h-48 shrink-0 flex items-center justify-center">
        <svg className="w-48 h-48 -rotate-90" viewBox="0 0 200 200" aria-hidden="true">
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="12"
          />
          <circle
            cx="100"
            cy="100"
            r={radius - 16}
            fill="none"
            stroke="var(--border-subtle)"
            strokeDasharray="4 6"
            strokeWidth="3"
          />
          <motion.circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke={toneColor}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: reducedMotion ? 0 : 0.85, ease: 'easeOut' }}
            style={{ filter: `drop-shadow(0 0 8px ${toneColor}66)` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-[10px] font-mono uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
            Risk DNA
          </span>
          <span className="text-3xl font-display font-bold tabular-nums" style={{ color: toneColor }}>
            {clamped}
          </span>
          <span className="text-[11px] font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
            {formatRiskLevelLabel(riskLevel)}
          </span>
        </div>
      </div>

      <div className="w-full space-y-2.5">
        {categories.map(([cat, val]) => {
          const pct = Math.round(Math.min(100, val));
          return (
            <div key={cat} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span style={{ color: 'var(--text-secondary)' }}>{CATEGORY_LABELS[cat]}</span>
                <span className="font-mono tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  {pct}%
                </span>
              </div>
              <div
                className="h-1.5 w-full rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--bg-tertiary)' }}
              >
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: reducedMotion ? 0 : 0.55 }}
                  className="h-full rounded-full"
                  style={{
                    backgroundColor:
                      pct >= 60 ? '#FF5C70' : pct >= 25 ? '#FFB84D' : 'var(--accent-primary)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
