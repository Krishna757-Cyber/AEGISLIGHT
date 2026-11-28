import { fetchAndActivate, getValue } from 'firebase/remote-config';
import { getFirebaseServices } from '../firebase/config';
import type { RemoteConfigState } from '../../types/aegis';

export const DEFAULT_REMOTE_CONFIG: RemoteConfigState = {
  promptVersion: '2026.11-hybrid-v1',
  riskSensitivity: 'balanced',
  cloudProcessingKillSwitch: false,
  maxCloudPayloadChars: 16000,
  cloudModelName:
    ((import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_GEMINI_CLOUD_MODEL as string | undefined) || 'gemini-2.5-flash',
  source: 'defaults',
};

export async function fetchAegisRemoteConfig(): Promise<RemoteConfigState> {
  const services = getFirebaseServices();
  if (!services.configured || !services.remoteConfig) {
    return DEFAULT_REMOTE_CONFIG;
  }

  const rc = services.remoteConfig;
  rc.settings.minimumFetchIntervalMillis = 60_000;
  rc.defaultConfig = {
    aegis_prompt_version: DEFAULT_REMOTE_CONFIG.promptVersion,
    aegis_risk_sensitivity: DEFAULT_REMOTE_CONFIG.riskSensitivity,
    aegis_cloud_kill_switch: DEFAULT_REMOTE_CONFIG.cloudProcessingKillSwitch,
    aegis_max_cloud_payload_chars: DEFAULT_REMOTE_CONFIG.maxCloudPayloadChars,
    aegis_cloud_model_name: DEFAULT_REMOTE_CONFIG.cloudModelName,
  };

  try {
    await fetchAndActivate(rc);
    const sensitivityRaw = getValue(rc, 'aegis_risk_sensitivity').asString();
    const riskSensitivity: RemoteConfigState['riskSensitivity'] =
      sensitivityRaw === 'conservative' || sensitivityRaw === 'strict'
        ? sensitivityRaw
        : 'balanced';

    return {
      promptVersion:
        getValue(rc, 'aegis_prompt_version').asString() || DEFAULT_REMOTE_CONFIG.promptVersion,
      riskSensitivity,
      cloudProcessingKillSwitch: getValue(rc, 'aegis_cloud_kill_switch').asBoolean(),
      maxCloudPayloadChars:
        getValue(rc, 'aegis_max_cloud_payload_chars').asNumber() ||
        DEFAULT_REMOTE_CONFIG.maxCloudPayloadChars,
      cloudModelName:
        getValue(rc, 'aegis_cloud_model_name').asString() ||
        DEFAULT_REMOTE_CONFIG.cloudModelName,
      source: 'remote_config',
      lastFetchedAt: new Date().toISOString(),
    };
  } catch {
    return DEFAULT_REMOTE_CONFIG;
  }
}
