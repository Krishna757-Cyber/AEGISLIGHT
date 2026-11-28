import { describe, expect, it } from 'vitest';
import {
  applyRedactions,
  detectPiiTokens,
  restoreLocalTokens,
} from './piiDetector';

describe('Privacy Airlock PII Detector & Redactor', () => {
  it('detects and redacts personal identifiers while retaining structure', () => {
    const sample =
      'Dear Elena Vance, please review Account No. 9940128834 (SSN: 123-45-6789) or email elena.vance@oakridge-mail.org / (415) 890-3341 at 742 Evergreen Street, San Francisco, CA 94107.';
    const tokens = detectPiiTokens(sample);
    const result = applyRedactions(sample, tokens);

    expect(result.redactedText).not.toContain('Elena Vance');
    expect(result.redactedText).not.toContain('123-45-6789');
    expect(result.redactedText).not.toContain('elena.vance@oakridge-mail.org');
    expect(result.redactedText).not.toContain('(415) 890-3341');
    expect(result.redactedText).toContain('[EMAIL_1]');
    expect(result.redactedText).toContain('[SSN_ID_1]');
    expect(Object.keys(result.tokenMappings).length).toBeGreaterThanOrEqual(4);
  });

  it('respects user token toggles and restores tokens strictly locally', () => {
    const sample = 'Contact Marcus Holloway at marcus@northstar.io immediately.';
    const tokens = detectPiiTokens(sample);
    const toggled = tokens.map((t) =>
      t.type === 'EMAIL' ? { ...t, enabled: false } : t
    );
    const result = applyRedactions(sample, toggled);

    expect(result.redactedText).toContain('marcus@northstar.io');
    expect(result.redactedText).not.toContain('Marcus Holloway');

    const restored = restoreLocalTokens(
      `Summary for ${Object.keys(result.tokenMappings)[0]}: verify before paying.`,
      result.tokenMappings
    );
    expect(restored.restoredText).toContain('Marcus Holloway');
    expect(restored.restoredCount).toBe(1);
  });
});
