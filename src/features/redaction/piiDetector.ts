import type { PiiEntityType, RedactionResult, RedactionToken } from '../../types/aegis';

interface PatternRule {
  type: PiiEntityType;
  regex: RegExp;
  confidence: 'high' | 'medium';
  validator?: (match: string, fullText: string, index: number) => boolean;
  captureGroup?: number;
}

const NON_PERSON_TITLE_CASE = new Set([
  'Annual Percentage',
  'Percentage Rate',
  'United States',
  'Terms Of',
  'Privacy Policy',
  'Customer Service',
  'Account Holder',
  'Total Repayment',
  'Credit Card',
  'Wire Transfer',
  'Late Payment',
  'Final Notice',
  'Legal Notice',
  'Supreme Court',
  'District Court',
  'Internal Revenue',
  'Social Security',
  'Promotional Period',
  'Service Agreement',
  'Loan Agreement',
  'Privacy Airlock',
  'Decision Capsule',
  'Federal Reserve',
  'Bank Account',
  'Routing Number',
  'Monday Tuesday',
  'January February',
]);

const NON_PERSON_WORDS = new Set([
  'contact', 'dear', 'attn', 'attention', 'from', 'to', 'signed', 'borrower',
  'applicant', 'recipient', 'client', 'holder', 'prepared', 'please', 'urgent',
  'final', 'notice', 'action', 'required', 'account', 'policy', 'invoice',
  'routing', 'billing', 'address', 'phone', 'email', 'service', 'agreement',
  'renewal', 'addendum', 'promotional', 'credit', 'line', 'standard', 'early',
  'late', 'payment', 'mandatory', 'binding', 'federal', 'custodian', 'desk',
  'compliance', 'officer', 'direct', 'monthly', 'annual', 'total', 'subject',
  'hello', 'hi', 'important', 'terms', 'privacy', 'decision', 'capsule',
]);

function passesLuhn(digitsOnly: string): boolean {
  if (digitsOnly.length < 13 || digitsOnly.length > 19) return false;
  let sum = 0;
  let alternate = false;
  for (let i = digitsOnly.length - 1; i >= 0; i--) {
    let n = Number.parseInt(digitsOnly[i], 10);
    if (Number.isNaN(n)) return false;
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}

const PATTERN_RULES: PatternRule[] = [
  {
    type: 'EMAIL',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    confidence: 'high',
  },
  {
    type: 'SSN_ID',
    regex: /\b\d{3}-\d{2}-\d{4}\b|\b(?:SSN|SIN|TIN|PAN|AADHAAR)\s*[:#-]?\s*[A-Z0-9-]{6,14}\b/gi,
    confidence: 'high',
  },
  {
    type: 'CARD_NUM',
    regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
    confidence: 'high',
    validator: (match) => {
      const digits = match.replace(/\D/g, '');
      return passesLuhn(digits);
    },
  },
  {
    type: 'BANK_ACCT',
    regex:
      /\b(?:IBAN\s*[:#]?\s*[A-Z]{2}\d{2}[A-Z0-9]{10,26}|(?:Account|Acct|Routing|ABA|SWIFT|BIC|Sort\s*Code)\s*(?:No\.?|Number|#|:)?\s*[A-Z0-9-]{6,20})\b/gi,
    confidence: 'high',
  },
  {
    type: 'ACCOUNT_ID',
    regex:
      /\b(?:Case|Claim|Policy|Invoice|Member|Customer|Reference|Ref|Passport|Driver'?s?\s*License)\s*(?:ID|No\.?|Number|#|:)?\s*[A-Z0-9-]{5,18}\b/gi,
    confidence: 'medium',
  },
  {
    type: 'PHONE',
    regex:
      /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b/g,
    confidence: 'high',
    validator: (match) => {
      const digits = match.replace(/\D/g, '');
      return digits.length >= 10 && digits.length <= 15;
    },
  },
  {
    type: 'IP_ADDR',
    regex: /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/g,
    confidence: 'high',
  },
  {
    type: 'DOB',
    regex:
      /\b(?:DOB|Date\s+of\s+Birth|Born(?:\s+on)?)\s*[:#-]?\s*(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4})/gi,
    confidence: 'high',
  },
  {
    type: 'ADDRESS',
    regex:
      /\b\d{1,5}\s+(?:[A-Z][a-zA-Z0-9.'-]+\s+){1,4}(?:Street|St\.?|Avenue|Ave\.?|Boulevard|Blvd\.?|Road|Rd\.?|Drive|Dr\.?|Lane|Ln\.?|Court|Ct\.?|Way|Parkway|Pkwy\.?|Place|Pl\.?)(?:,?\s*(?:Apt|Suite|Ste|Unit|#)\s*[A-Za-z0-9-]+)?(?:,\s*[A-Z][a-zA-Z.\s]+(?:,\s*[A-Z]{2}\s*\d{5}(?:-\d{4})?)?)?/g,
    confidence: 'high',
  },
  {
    // Contextual person names preceded by salutation, title, or label
    type: 'PERSON',
    regex:
      /\b(?:Dear|Attn|Attention|Contact(?:\s+Officer)?|From|To|Signed\s+by|Borrower|Applicant|Recipient|Client|Holder|Mr\.?|Mrs\.?|Ms\.?|Dr\.?)\s*[:,-]?\s*([A-Z][a-z]{1,20}(?:\s+[A-Z]\.?)?\s+[A-Z][a-z]{1,22})\b/g,
    confidence: 'high',
    captureGroup: 1,
    validator: (match) => {
      if (NON_PERSON_TITLE_CASE.has(match)) return false;
      const words = match.toLowerCase().split(/\s+/);
      return !words.some((w) => NON_PERSON_WORDS.has(w));
    },
  },
  {
    // Standalone Two-Word Title Case names near personal phrasing (conservative)
    type: 'PERSON',
    regex: /\b([A-Z][a-z]{2,16}\s+[A-Z][a-z]{2,18})\b/g,
    confidence: 'medium',
    captureGroup: 1,
    validator: (match, fullText, index) => {
      if (NON_PERSON_TITLE_CASE.has(match)) return false;
      const words = match.toLowerCase().split(/\s+/);
      if (words.some((w) => NON_PERSON_WORDS.has(w))) return false;
      const windowBefore = fullText.slice(Math.max(0, index - 35), index).toLowerCase();
      const windowAfter = fullText.slice(index + match.length, index + match.length + 35).toLowerCase();
      return (
        /(?:name|contact|representative|agent|officer|guarantor|cosigner|pay\s+to|payable\s+to|hi|hello)\s*[:,-]?\s*$/.test(
          windowBefore
        ) || /^\s*(?:\(|@|<|phone|email|ssn|dob)/.test(windowAfter)
      );
    },
  },
];

const PRIORITY_ORDER: Record<PiiEntityType, number> = {
  SSN_ID: 100,
  CARD_NUM: 95,
  BANK_ACCT: 90,
  EMAIL: 85,
  PHONE: 80,
  ADDRESS: 75,
  DOB: 70,
  ACCOUNT_ID: 65,
  IP_ADDR: 60,
  PERSON: 55,
  CUSTOM: 110,
};

interface RawMatch {
  type: PiiEntityType;
  originalValue: string;
  startIndex: number;
  endIndex: number;
  confidence: 'high' | 'medium';
  detectedBy: 'deterministic' | 'on_device_ai' | 'manual';
}

/**
 * Runs deterministic PII detection across text and returns non-overlapping token spans.
 */
export function detectPiiTokens(
  text: string,
  extraMatches: Array<{ value: string; type: PiiEntityType; detectedBy: 'on_device_ai' | 'manual' }> = []
): RedactionToken[] {
  if (!text) return [];

  const candidates: RawMatch[] = [];

  for (const rule of PATTERN_RULES) {
    const rx = new RegExp(rule.regex.source, rule.regex.flags);
    let m: RegExpExecArray | null;
    while ((m = rx.exec(text)) !== null) {
      let value = m[0];
      let start = m.index;
      if (rule.captureGroup && m[rule.captureGroup]) {
        const sub = m[rule.captureGroup];
        const offset = m[0].indexOf(sub);
        if (offset >= 0) {
          value = sub;
          start = m.index + offset;
        }
      }
      const end = start + value.length;
      if (rule.validator && !rule.validator(value, text, start)) {
        continue;
      }
      candidates.push({
        type: rule.type,
        originalValue: value,
        startIndex: start,
        endIndex: end,
        confidence: rule.confidence,
        detectedBy: 'deterministic',
      });
    }
  }

  for (const extra of extraMatches) {
    const trimmed = extra.value.trim();
    if (!trimmed || trimmed.length < 2) continue;
    let pos = 0;
    while ((pos = text.indexOf(trimmed, pos)) !== -1) {
      candidates.push({
        type: extra.type,
        originalValue: trimmed,
        startIndex: pos,
        endIndex: pos + trimmed.length,
        confidence: 'high',
        detectedBy: extra.detectedBy,
      });
      pos += trimmed.length;
    }
  }

  // Sort by priority desc, then length desc, then startIndex asc
  candidates.sort((a, b) => {
    const pDiff = PRIORITY_ORDER[b.type] - PRIORITY_ORDER[a.type];
    if (pDiff !== 0) return pDiff;
    const lenDiff = b.originalValue.length - a.originalValue.length;
    if (lenDiff !== 0) return lenDiff;
    return a.startIndex - b.startIndex;
  });

  const accepted: RawMatch[] = [];
  for (const cand of candidates) {
    const overlaps = accepted.some(
      (ex) => !(cand.endIndex <= ex.startIndex || cand.startIndex >= ex.endIndex)
    );
    if (!overlaps) {
      accepted.push(cand);
    }
  }

  accepted.sort((a, b) => a.startIndex - b.startIndex);

  // Deduplicate identical values to share the same token label (e.g., [PERSON_1])
  const valueToToken = new Map<string, string>();
  const typeCounters: Partial<Record<PiiEntityType, number>> = {};

  return accepted.map((item, idx) => {
    const mapKey = `${item.type}::${item.originalValue}`;
    let token = valueToToken.get(mapKey);
    if (!token) {
      const nextCount = (typeCounters[item.type] ?? 0) + 1;
      typeCounters[item.type] = nextCount;
      token = `[${item.type}_${nextCount}]`;
      valueToToken.set(mapKey, token);
    }

    return {
      id: `tok_${idx}_${item.startIndex}_${item.type}`,
      token,
      type: item.type,
      originalValue: item.originalValue,
      startIndex: item.startIndex,
      endIndex: item.endIndex,
      enabled: true,
      confidence: item.confidence,
      detectedBy: item.detectedBy,
    };
  });
}

/**
 * Applies active redaction tokens to produce a safe payload and a local-only token mapping.
 */
export function applyRedactions(originalText: string, tokens: RedactionToken[]): RedactionResult {
  const active = [...tokens]
    .filter((t) => t.enabled)
    .sort((a, b) => a.startIndex - b.startIndex);

  let cursor = 0;
  const parts: string[] = [];
  const tokenMappings: Record<string, string> = {};

  for (const tok of active) {
    if (tok.startIndex < cursor) continue;
    parts.push(originalText.slice(cursor, tok.startIndex));
    parts.push(tok.token);
    tokenMappings[tok.token] = tok.originalValue;
    cursor = tok.endIndex;
  }
  parts.push(originalText.slice(cursor));

  const redactedText = parts.join('');
  const safeBytesCount = new TextEncoder().encode(redactedText).length;

  return {
    originalLength: originalText.length,
    tokens,
    redactedText,
    safeBytesCount,
    tokenMappings,
  };
}

/**
 * Restores original identifiers locally inside a generated explanation or summary.
 * Must only run inside the user's browser and never be persisted to Firestore.
 */
export function restoreLocalTokens(
  text: string,
  tokenMappings: Record<string, string>
): { restoredText: string; restoredCount: number } {
  let restoredText = text;
  let restoredCount = 0;

  for (const [token, originalValue] of Object.entries(tokenMappings)) {
    if (!token || !originalValue) continue;
    if (restoredText.includes(token)) {
      restoredText = restoredText.split(token).join(originalValue);
      restoredCount += 1;
    }
  }

  return { restoredText, restoredCount };
}
