/**
 * Shared local-first Guard & PII redaction module for the AEGISLIGHT Chrome Extension.
 * Runs 100% locally inside the extension side panel without transmitting raw text.
 */

const PII_PATTERNS = [
  { type: 'EMAIL', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { type: 'SSN_ID', regex: /\b\d{3}-\d{2}-\d{4}\b/g },
  { type: 'CARD_NUM', regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g },
  {
    type: 'BANK_ACCT',
    regex: /\b(?:Account|Acct|Routing|IBAN|ABA)\s*(?:No\.?|Number|#|:)?\s*[A-Z0-9-]{6,22}\b/gi,
  },
  {
    type: 'PHONE',
    regex: /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b/g,
  },
  {
    type: 'PERSON',
    regex: /\b(?:Dear|Attn|Mr\.?|Mrs\.?|Ms\.?|Dr\.?)\s+([A-Z][a-z]{1,20}\s+[A-Z][a-z]{1,22})\b/g,
    captureGroup: 1,
  },
];

const RISK_PATTERNS = [
  {
    label: 'Artificial countdown or urgency ultimatum',
    category: 'Urgency Pressure',
    weight: 24,
    regex: /\b(?:within\s+\d+\s+hours?|immediately|final\s+notice|expires?\s+today|suspended\s+immediately)\b/gi,
  },
  {
    label: 'Unusual or irreversible payment request',
    category: 'Payment Instructions',
    weight: 28,
    regex: /\b(?:wire\s+transfer\s+only|gift\s+cards?|bitcoin|usdt|crypto\s+wallet|release\s+deposit)\b/gi,
  },
  {
    label: 'High-pressure financial penalty or deferred interest',
    category: 'Financial Pressure',
    weight: 20,
    regex: /\b(?:retroactively|deferred\s+interest|penalty\s+APR|compounded\s+daily|early\s+termination\s+fee)\b/gi,
  },
  {
    label: 'Secrecy or isolation instruction',
    category: 'Manipulative Wording',
    weight: 22,
    regex: /\b(?:do\s+not\s+(?:share|contact\s+your\s+bank)|keep\s+this\s+strictly\s+confidential)\b/gi,
  },
  {
    label: 'Binding arbitration / auto-renewal lock-in',
    category: 'Hidden Conditions',
    weight: 16,
    regex: /\b(?:binding\s+arbitration|waive\s+all\s+class\s+action|auto-?renew(?:s|al)?|unless\s+cancelled\s+\d+\s+days\s+prior)\b/gi,
  },
];

export function redactTextLocally(rawText) {
  if (!rawText) {
    return { redactedText: '', tokens: [] };
  }

  const matches = [];
  for (const rule of PII_PATTERNS) {
    const rx = new RegExp(rule.regex.source, rule.regex.flags);
    let m;
    while ((m = rx.exec(rawText)) !== null) {
      let value = m[0];
      let start = m.index;
      if (rule.captureGroup && m[rule.captureGroup]) {
        const sub = m[rule.captureGroup];
        const off = m[0].indexOf(sub);
        if (off >= 0) {
          value = sub;
          start += off;
        }
      }
      matches.push({
        type: rule.type,
        value,
        start,
        end: start + value.length,
      });
    }
  }

  matches.sort((a, b) => a.start - b.start || b.value.length - a.value.length);
  const nonOverlapping = [];
  for (const m of matches) {
    if (!nonOverlapping.some((ex) => !(m.end <= ex.start || m.start >= ex.end))) {
      nonOverlapping.push(m);
    }
  }

  const counts = {};
  let cursor = 0;
  let redacted = '';
  const tokens = [];

  for (const m of nonOverlapping) {
    counts[m.type] = (counts[m.type] || 0) + 1;
    const token = `[${m.type}_${counts[m.type]}]`;
    redacted += rawText.slice(cursor, m.start) + token;
    tokens.push({ token, type: m.type, original: m.value });
    cursor = m.end;
  }
  redacted += rawText.slice(cursor);

  return { redactedText: redacted, tokens };
}

export function analyzeSelectionLocally(rawText) {
  const trimmed = (rawText || '').trim();
  if (trimmed.length < 30) {
    return {
      score: 0,
      riskLevelLabel: 'Insufficient evidence',
      signals: [],
    };
  }

  const signals = [];
  let score = 0;
  for (const rule of RISK_PATTERNS) {
    const rx = new RegExp(rule.regex.source, rule.regex.flags);
    const match = rx.exec(trimmed);
    if (match) {
      signals.push({
        label: rule.label,
        category: rule.category,
        snippet: trimmed.slice(Math.max(0, match.index - 24), match.index + match[0].length + 28),
      });
      score += rule.weight;
    }
  }

  const bounded = Math.min(100, score);
  const riskLevelLabel =
    bounded >= 60 ? 'High concern' : bounded >= 24 ? 'Needs review' : 'Low concern';

  return {
    score: bounded,
    riskLevelLabel,
    signals,
  };
}
