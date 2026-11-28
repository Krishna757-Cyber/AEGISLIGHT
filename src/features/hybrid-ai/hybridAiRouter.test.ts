import { describe, expect, it } from 'vitest';
import {
  runAirlockCloudAudit,
  runGuardWithOnDeviceAi,
} from './hybridAiRouter';
import { DEFAULT_REMOTE_CONFIG } from '../../services/remote-config/remoteConfigService';
import { assertNoForbiddenPrivacyFields } from '../../services/firestore/capsuleStore';

describe('Hybrid AI Routing & Privacy Boundaries', () => {
  it('blocks cloud inference when explicit user consent is false', async () => {
    const audit = await runAirlockCloudAudit({
      redactedText: 'Agreement for [PERSON_1] at 29.99% APR.',
      explicitUserConsent: false,
      remoteConfig: DEFAULT_REMOTE_CONFIG,
    });

    expect(audit.inferenceSource).toBe('UNAVAILABLE');
    expect(audit.errorDetail).toContain('consent not granted');
  });

  it('blocks cloud inference when Remote Config kill switch is active', async () => {
    const audit = await runAirlockCloudAudit({
      redactedText: 'Agreement for [PERSON_1] at 29.99% APR.',
      explicitUserConsent: true,
      remoteConfig: { ...DEFAULT_REMOTE_CONFIG, cloudProcessingKillSwitch: true },
    });

    expect(audit.inferenceSource).toBe('UNAVAILABLE');
    expect(audit.errorDetail).toContain('kill switch');
  });

  it('never fabricates ON_DEVICE source when Firebase SDK is unconfigured', async () => {
    const guard = await runGuardWithOnDeviceAi(
      'URGENT FINAL NOTICE: Wire $1,850 immediately within 24 hours.',
      DEFAULT_REMOTE_CONFIG
    );
    expect(guard.result.inferenceSource).toBe('UNAVAILABLE');
    expect(guard.result.signals.length).toBeGreaterThan(0);
  });

  it('rejects forbidden raw text or token mapping fields before Firestore writes', () => {
    expect(() =>
      assertNoForbiddenPrivacyFields({ id: '1', rawText: 'secret' })
    ).toThrow(/PRIVACY_INVARIANT_VIOLATION/);
    expect(() =>
      assertNoForbiddenPrivacyFields({ id: '1', tokenMappings: { '[PERSON_1]': 'John' } })
    ).toThrow(/PRIVACY_INVARIANT_VIOLATION/);
    expect(() =>
      assertNoForbiddenPrivacyFields({ id: '1', title: 'Safe Capsule' })
    ).not.toThrow();
  });
});
