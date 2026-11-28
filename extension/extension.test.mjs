import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyzeSelectionLocally, redactTextLocally } from './shared/aegis-core.js';

describe('AEGISLIGHT Chrome Manifest V3 Extension', () => {
  it('has a valid MV3 manifest with sidePanel and content script configuration', () => {
    const manifestPath = path.resolve('extension', 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.permissions).toContain('sidePanel');
    expect(manifest.permissions).toContain('contextMenus');
    expect(manifest.side_panel.default_path).toBe('sidepanel/sidepanel.html');
  });

  it('performs local-only risk analysis and PII redaction consistently', () => {
    const text =
      'URGENT FINAL NOTICE for Dear Elena Vance (SSN: 123-45-6789): transmit $900 via wire transfer only within 24 hours or contact elena@oakridge.org.';
    const analysis = analyzeSelectionLocally(text);
    const redaction = redactTextLocally(text);

    expect(analysis.score).toBeGreaterThanOrEqual(45);
    expect(analysis.riskLevelLabel).toBe('Needs review');
    expect(redaction.redactedText).not.toContain('Elena Vance');
    expect(redaction.redactedText).not.toContain('123-45-6789');
    expect(redaction.redactedText).not.toContain('elena@oakridge.org');
  });
});
