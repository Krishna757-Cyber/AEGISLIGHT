import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  KeyRound,
  Palette,
  RefreshCw,
  RotateCcw,
  Shield,
  Trash2,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAegis } from '../../contexts/AegisContext';
import {
  clearRuntimeFirebaseConfig,
  getActiveFirebaseConfig,
  reinitializeFirebaseServices,
  saveRuntimeFirebaseConfig,
} from '../../services/firebase/config';
import { clearAllLocalTokenMappings } from '../../features/redaction/localVault';
import { MagneticButton } from '../../components/common/MotionPrimitives';
import { ThemeStudioDrawer } from '../../components/common/ThemeStudioDrawer';

export const SettingsPage: React.FC = () => {
  const {
    mode,
    setMode,
    reducedMotion,
    setReducedMotion,
    applyHighContrastPreset,
  } = useTheme();
  const {
    authState,
    connectAnonymous,
    disconnectAuth,
    remoteConfig,
    refreshRemoteConfig,
    firebaseConfigured,
    resetDemoWorkspace,
    pushToast,
  } = useAegis();

  const existingCfg = getActiveFirebaseConfig();
  const [apiKey, setApiKey] = useState(existingCfg?.apiKey ?? '');
  const [authDomain, setAuthDomain] = useState(existingCfg?.authDomain ?? '');
  const [projectId, setProjectId] = useState(existingCfg?.projectId ?? '');
  const [storageBucket, setStorageBucket] = useState(existingCfg?.storageBucket ?? '');
  const [messagingSenderId, setMessagingSenderId] = useState(existingCfg?.messagingSenderId ?? '');
  const [appId, setAppId] = useState(existingCfg?.appId ?? '');
  const [recaptchaSiteKey, setRecaptchaSiteKey] = useState(existingCfg?.recaptchaSiteKey ?? '');
  const [studioOpen, setStudioOpen] = useState(false);

  const handleSaveFirebase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim() || !projectId.trim() || !appId.trim()) {
      pushToast({
        title: 'Required Firebase Fields Missing',
        description: 'Provide API Key, Project ID, and App ID from Firebase Console.',
        tone: 'warning',
      });
      return;
    }

    saveRuntimeFirebaseConfig({
      apiKey: apiKey.trim(),
      authDomain: authDomain.trim() || `${projectId.trim()}.firebaseapp.com`,
      projectId: projectId.trim(),
      storageBucket: storageBucket.trim() || `${projectId.trim()}.firebasestorage.app`,
      messagingSenderId: messagingSenderId.trim(),
      appId: appId.trim(),
      recaptchaSiteKey: recaptchaSiteKey.trim() || undefined,
    });
    await reinitializeFirebaseServices();
    await refreshRemoteConfig();
    pushToast({
      title: 'Firebase Runtime Config Saved',
      description: 'Reload or click Connect Anonymous Session to authenticate with your project.',
      tone: 'success',
    });
  };

  const handleClearFirebase = async () => {
    clearRuntimeFirebaseConfig();
    setApiKey('');
    setAuthDomain('');
    setProjectId('');
    setStorageBucket('');
    setMessagingSenderId('');
    setAppId('');
    setRecaptchaSiteKey('');
    await reinitializeFirebaseServices();
    pushToast({
      title: 'Runtime Firebase Config Cleared',
      description: 'Switched back to local-only mode or .env defaults.',
      tone: 'info',
    });
  };

  const handleClearVault = async () => {
    await clearAllLocalTokenMappings();
    pushToast({
      title: 'Local IndexedDB Token Vault Cleared',
      description: 'All local PII token mappings have been wiped from browser storage.',
      tone: 'info',
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <span className="font-ui text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--accent-primary)' }}>
          Configuration &amp; Governance
        </span>
        <h1 className="font-display text-2xl md:text-4xl font-bold mt-0.5">
          Settings, Firebase &amp;{' '}
          <span className="font-editorial italic font-normal aegis-gradient-text text-[1.14em]">
            Theme Studio
          </span>
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Manage Firebase AI Logic credentials, Remote Config governance thresholds, accessibility, and local PII storage.
        </p>
      </div>

      {/* Appearance & Accessibility */}
      <section className="aegis-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
            <h2 className="font-heading text-base font-bold">Appearance &amp; Accessibility</h2>
          </div>
          <MagneticButton size="sm" onClick={() => setStudioOpen(true)}>
            Open Custom Theme Studio
          </MagneticButton>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          {[
            { id: 'dark_command' as const, name: 'Mode 01 · Dark Command', desc: 'Obsidian & Midnight Navy' },
            { id: 'light_intelligence' as const, name: 'Mode 02 · Light Intelligence', desc: 'Pearl White & Mist Blue' },
            { id: 'custom_studio' as const, name: 'Mode 03 · Custom Studio', desc: 'Custom colors, glow & scale' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              className="p-3.5 rounded-xl text-left cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: `1.5px solid ${
                  mode === opt.id ? 'var(--accent-primary)' : 'var(--border-subtle)'
                }`,
              }}
            >
              <div className="text-xs font-bold">{opt.name}</div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {opt.desc}
              </div>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <MagneticButton variant="secondary" size="sm" onClick={applyHighContrastPreset}>
            Enable High Contrast (#000 / #FFFF00)
          </MagneticButton>
          <MagneticButton
            variant="secondary"
            size="sm"
            onClick={() => setReducedMotion(!reducedMotion)}
          >
            Reduced Motion: {reducedMotion ? 'ON' : 'OFF'}
          </MagneticButton>
        </div>
      </section>

      {/* Firebase Setup & Auth */}
      <section className="aegis-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
            <h2 className="font-heading text-base font-bold">
              Firebase AI Logic, Auth, App Check &amp; Firestore Setup
            </h2>
          </div>
          <span
            className="font-mono text-[11px] px-2.5 py-0.5 rounded-full"
            style={{
              backgroundColor: firebaseConfigured
                ? 'rgba(66, 214, 164, 0.14)'
                : 'rgba(255, 184, 77, 0.15)',
              color: firebaseConfigured ? '#42D6A4' : '#FFB84D',
            }}
          >
            {firebaseConfigured ? 'SDK CONFIGURED' : 'LOCAL MODE (SETUP OPTIONAL)'}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs p-3.5 rounded-lg" style={{ backgroundColor: 'var(--bg-canvas)' }}>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Auth Session:</span>{' '}
            <strong className="font-mono">{authState.displayLabel}</strong>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Remote Config Source:</span>{' '}
            <strong className="font-mono">
              {remoteConfig.source} ({remoteConfig.promptVersion})
            </strong>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!authState.isFirebaseAuthenticated ? (
            <MagneticButton size="sm" onClick={connectAnonymous}>
              <CheckCircle2 className="w-4 h-4" /> Connect Anonymous Auth
            </MagneticButton>
          ) : (
            <MagneticButton variant="secondary" size="sm" onClick={disconnectAuth}>
              Disconnect Auth
            </MagneticButton>
          )}
          <MagneticButton variant="secondary" size="sm" onClick={refreshRemoteConfig}>
            <RefreshCw className="w-4 h-4" /> Fetch Remote Config
          </MagneticButton>
        </div>

        <form onSubmit={handleSaveFirebase} className="grid sm:grid-cols-2 gap-3 pt-2">
          {[
            { label: 'Firebase API Key *', val: apiKey, set: setApiKey, ph: 'AIza...' },
            { label: 'Project ID *', val: projectId, set: setProjectId, ph: 'aegislight-prod' },
            { label: 'App ID *', val: appId, set: setAppId, ph: '1:12345:web:abc' },
            { label: 'Auth Domain', val: authDomain, set: setAuthDomain, ph: 'project.firebaseapp.com' },
            { label: 'Storage Bucket', val: storageBucket, set: setStorageBucket, ph: 'project.firebasestorage.app' },
            { label: 'Messaging Sender ID', val: messagingSenderId, set: setMessagingSenderId, ph: '123456789' },
            { label: 'App Check reCAPTCHA v3 Site Key', val: recaptchaSiteKey, set: setRecaptchaSiteKey, ph: 'Optional public site key' },
          ].map((f) => (
            <label key={f.label} className="block space-y-1">
              <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                {f.label}
              </span>
              <input
                type="text"
                value={f.val}
                onChange={(e) => f.set(e.target.value)}
                placeholder={f.ph}
                className="w-full px-3 py-1.5 rounded-lg font-mono text-xs outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            </label>
          ))}

          <div className="sm:col-span-2 flex flex-wrap gap-2 pt-2">
            <MagneticButton type="submit" size="sm">
              <Shield className="w-4 h-4" /> Save &amp; Initialize Firebase SDK
            </MagneticButton>
            <MagneticButton variant="secondary" size="sm" onClick={handleClearFirebase}>
              Clear Runtime Config
            </MagneticButton>
          </div>
        </form>
      </section>

      {/* Remote Config Live Values + Local Data Controls */}
      <section className="aegis-panel p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
          <h2 className="font-heading text-base font-bold">
            Remote Config Thresholds &amp; Local Vault Controls
          </h2>
        </div>

        <div className="grid sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--bg-canvas)' }}>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Prompt Version</div>
            <div>{remoteConfig.promptVersion}</div>
          </div>
          <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--bg-canvas)' }}>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Risk Sensitivity</div>
            <div>{remoteConfig.riskSensitivity}</div>
          </div>
          <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--bg-canvas)' }}>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Cloud Model</div>
            <div>{remoteConfig.cloudModelName}</div>
          </div>
          <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--bg-canvas)' }}>
            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Kill Switch</div>
            <div>{remoteConfig.cloudProcessingKillSwitch ? 'ACTIVE' : 'OFF'}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <MagneticButton variant="danger" size="sm" onClick={handleClearVault}>
            <Trash2 className="w-4 h-4" /> Purge Local IndexedDB Token Vault
          </MagneticButton>
          <MagneticButton variant="secondary" size="sm" onClick={resetDemoWorkspace}>
            <RotateCcw className="w-4 h-4" /> Reset Demo Capsules &amp; Ledger
          </MagneticButton>
        </div>
      </section>

      <ThemeStudioDrawer open={studioOpen} onClose={() => setStudioOpen(false)} />
    </div>
  );
};
