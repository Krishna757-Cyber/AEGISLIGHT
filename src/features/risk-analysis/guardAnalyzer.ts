import type {
  GuardAnalysisResult,
  RiskCategory,
  RiskLevel,
  RiskSignal,
} from '../../types/aegis';

interface SignalRule {
  category: RiskCategory;
  severity: 'low' | 'medium' | 'high';
  label: string;
  description: string;
  pattern: RegExp;
  weight: number;
}

const SIGNAL_RULES: SignalRule[] = [
  {
    category: 'urgency_pressure',
    severity: 'high',
    label: 'Artificial countdown or immediate-action ultimatum',
    description:
      'Pressures the reader to act within hours or today, reducing time for independent verification.',
    pattern:
      /\b(?:within\s+(?:\d+\s+hours?|24\s*h|48\s*h)|immediately|urgent\s+action\s+required|final\s+(?:notice|warning)|expires?\s+(?:today|tonight|in\s+\d+)|account\s+(?:will\s+be\s+)?(?:suspended|terminated|frozen)\s+(?:immediately|today|within))/gi,
    weight: 22,
  },
  {
    category: 'suspicious_payment_instructions',
    severity: 'high',
    label: 'Irreversible or unusual payment instruction',
    description:
      'Requests payment via wire transfer, gift cards, crypto, or unverified third-party portals.',
    pattern:
      /\b(?:wire\s+transfer\s+only|gift\s+cards?|crypto(?:currency)?\s+(?:wallet|transfer)|bitcoin|usdt|western\s+union|zelle\s+to\s+individual|cash\s+app\s+tag|non-refundable\s+(?:processing|release)\s+fee)\b/gi,
    weight: 26,
  },
  {
    category: 'financial_pressure',
    severity: 'high',
    label: 'Escalating penalty, balloon interest, or debt-collection threat',
    description:
      'Uses steep late fees, compounding penalties, or legal-collection threats to compel payment or signature.',
    pattern:
      /\b(?:penalty\s+APR|default\s+rate\s+of\s+\d+%|compounded\s+daily|garnishment|legal\s+escalation|auto-?renew(?:s|al)?\s+for\s+\d+\s+(?:months?|years?)|early\s+termination\s+fee|balloon\s+payment|liquidated\s+damages)\b/gi,
    weight: 20,
  },
  {
    category: 'hidden_conditions',
    severity: 'medium',
    label: 'Restrictive binding clause or obscured fee condition',
    description:
      'Contains arbitration waivers, automatic renewal lock-ins, or unilateral fee modification terms.',
    pattern:
      /\b(?:mandatory\s+binding\s+arbitration|waive(?:s|r)?\s+(?:all\s+)?class\s+action|subject\s+to\s+change\s+without\s+notice|sole\s+discretion|irrevocable\s+authorization|recurring\s+ACH\s+debit|unless\s+cancelled\s+\d+\s+days\s+prior)\b/gi,
    weight: 16,
  },
  {
    category: 'unverified_claims',
    severity: 'medium',
    label: 'Unsubstantiated official authority or guaranteed return claim',
    description:
      'Claims official agency action or guaranteed financial upside without verifiable case identifiers.',
    pattern:
      /\b(?:guaranteed\s+(?:approval|return|profit|refund)|pre-?approved\s+for\s+\$[\d,]+|federal\s+warrant|irs\s+enforcement|customs\s+hold\s+fee|selected\s+exclusively|risk-?free\s+offer)\b/gi,
    weight: 18,
  },
  {
    category: 'manipulative_wording',
    severity: 'medium',
    label: 'Confidentiality pressure or coercive framing',
    description:
      'Discourages consulting family, counsel, or official support channels before acting.',
    pattern:
      /\b(?:do\s+not\s+(?:share|discuss|contact\s+your\s+bank)|keep\s+this\s+strictly\s+confidential|bypass\s+(?:standard|bank)\s+verification|failure\s+to\s+comply\s+results?\s+in\s+arrest|act\s+now\s+or\s+forfeit)\b/gi,
    weight: 20,
  },
];

export const CATEGORY_LABELS: Record<RiskCategory, string> = {
  urgency_pressure: 'Urgency Pressure',
  financial_pressure: 'Financial Pressure',
  unverified_claims: 'Unverified Claims',
  suspicious_payment_instructions: 'Payment Instructions',
  hidden_conditions: 'Hidden Conditions',
  manipulative_wording: 'Manipulative Wording',
};

export function formatRiskLevelLabel(level: RiskLevel): string {
  switch (level) {
    case 'low_concern':
      return 'Low concern';
    case 'needs_review':
      return 'Needs review';
    case 'high_concern':
      return 'High concern';
    case 'insufficient_evidence':
      return 'Insufficient evidence';
  }
}

export function analyzeTextLocally(
  text: string,
  sensitivity: 'conservative' | 'balanced' | 'strict' = 'balanced'
): GuardAnalysisResult {
  const trimmed = text.trim();
  const categoryScores: Record<RiskCategory, number> = {
    urgency_pressure: 0,
    financial_pressure: 0,
    unverified_claims: 0,
    suspicious_payment_instructions: 0,
    hidden_conditions: 0,
    manipulative_wording: 0,
  };

  if (trimmed.length < 30) {
    return {
      riskScore: 0,
      riskLevel: 'insufficient_evidence',
      scoreExplanation:
        'Input is too brief (under 30 characters) to evaluate linguistic signals reliably. Provide full message or clause context.',
      signals: [],
      evidenceSnippets: [],
      plainLanguageRewrite:
        'Provide a complete message, email, or contract excerpt so Guard can inspect context and explain obligations clearly.',
      categoryScores,
      inferenceSource: 'LOCAL_DETERMINISTIC',
      analyzedCharacters: trimmed.length,
    };
  }

  const sensitivityFactor =
    sensitivity === 'strict' ? 1.2 : sensitivity === 'conservative' ? 0.85 : 1.0;

  const signals: RiskSignal[] = [];
  const evidenceSet = new Set<string>();
  let totalScore = 0;

  for (const rule of SIGNAL_RULES) {
    const rx = new RegExp(rule.pattern.source, rule.pattern.flags);
    let m: RegExpExecArray | null;
    let ruleHits = 0;
    while ((m = rx.exec(trimmed)) !== null && ruleHits < 3) {
      ruleHits += 1;
      const start = m.index;
      const end = start + m[0].length;
      const ctxStart = Math.max(0, start - 36);
      const ctxEnd = Math.min(trimmed.length, end + 44);
      const snippet = `${ctxStart > 0 ? '...' : ''}${trimmed.slice(ctxStart, ctxEnd).trim()}${
        ctxEnd < trimmed.length ? '...' : ''
      }`;

      evidenceSet.add(snippet);

      signals.push({
        id: `sig_${rule.category}_${start}`,
        category: rule.category,
        severity: rule.severity,
        label: rule.label,
        description: rule.description,
        evidenceSnippet: snippet,
        startIndex: start,
        endIndex: end,
        source: 'deterministic',
      });

      const added = Math.round(rule.weight * sensitivityFactor * (ruleHits === 1 ? 1 : 0.45));
      categoryScores[rule.category] = Math.min(100, categoryScores[rule.category] + added * 1.4);
      totalScore += added;
    }
  }

  // Additional heuristic checks (excessive all-caps urgency, high APRs)
  const aprMatches = [...trimmed.matchAll(/\b(\d{2,3}(?:\.\d+)?)\s*%\s*(?:APR|interest|penalty)/gi)];
  for (const am of aprMatches.slice(0, 2)) {
    const rate = Number.parseFloat(am[1]);
    if (rate >= 28) {
      const start = am.index ?? 0;
      const snippet = trimmed.slice(Math.max(0, start - 25), Math.min(trimmed.length, start + 45)).trim();
      signals.push({
        id: `sig_high_apr_${start}`,
        category: 'financial_pressure',
        severity: rate >= 45 ? 'high' : 'medium',
        label: `Elevated interest/penalty figure detected (${rate}%)`,
        description:
          'High percentage financing or penalty rates can dramatically increase total cost over multi-year terms.',
        evidenceSnippet: snippet,
        startIndex: start,
        endIndex: start + am[0].length,
        source: 'deterministic',
      });
      evidenceSet.add(snippet);
      categoryScores.financial_pressure = Math.min(100, categoryScores.financial_pressure + 25);
      totalScore += 16;
    }
  }

  const boundedScore = Math.min(100, Math.round(totalScore));
  let riskLevel: RiskLevel = 'low_concern';
  if (boundedScore >= 60) {
    riskLevel = 'high_concern';
  } else if (boundedScore >= 24) {
    riskLevel = 'needs_review';
  } else if (trimmed.length < 70 && signals.length === 0) {
    riskLevel = 'insufficient_evidence';
  }

  const topCategories = Object.entries(categoryScores)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => CATEGORY_LABELS[k as RiskCategory]);

  const scoreExplanation =
    signals.length === 0
      ? 'No high-pressure linguistic patterns or suspicious payment cues were matched by the local scanner. This heuristic score reflects pattern density only — not a guarantee of safety or a statistical fraud probability.'
      : `Risk DNA score (${boundedScore}/100, ${formatRiskLevelLabel(
          riskLevel
        )}) reflects ${signals.length} matched signal(s) concentrated in ${topCategories.join(
          ', '
        )}. Note: This is an explainable signal-density indicator for human review, not a statistically calibrated fraud probability.`;

  const plainLanguageRewrite = buildDeterministicPlainRewrite(trimmed, signals, riskLevel);

  return {
    riskScore: boundedScore,
    riskLevel,
    scoreExplanation,
    signals,
    evidenceSnippets: Array.from(evidenceSet),
    plainLanguageRewrite,
    categoryScores,
    inferenceSource: 'LOCAL_DETERMINISTIC',
    analyzedCharacters: trimmed.length,
  };
}

function buildDeterministicPlainRewrite(
  text: string,
  signals: RiskSignal[],
  riskLevel: RiskLevel
): string {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const lead = sentences.slice(0, 2).join(' ');

  if (signals.length === 0) {
    return `Plain-language summary: This communication appears informational (${sentences.length} sentence(s)). Core statement: "${lead}". Verify sender identity independently before sharing credentials or funds.`;
  }

  const themes = Array.from(new Set(signals.map((s) => CATEGORY_LABELS[s.category])));
  const cautionNote =
    riskLevel === 'high_concern'
      ? 'Pause before acting or transferring funds. Independent verification through an official channel is strongly recommended.'
      : 'Review the highlighted clauses carefully and confirm terms in writing before committing.';

  return `Plain-language breakdown: The sender is requesting action or agreement involving ${themes
    .join(', ')
    .toLowerCase()}. ${cautionNote} Opening statement from source: "${lead.slice(0, 220)}${
    lead.length > 220 ? '...' : ''
  }"`;
}
