import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Cpu,
  Database,
  FileKey2,
  Send,
  Shield,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useAegis } from '../../contexts/AegisContext';
import {
  AnimatedCounter,
  InferenceSourceBadge,
  MagneticButton,
} from '../../components/common/MotionPrimitives';
import { formatRiskLevelLabel } from '../../features/risk-analysis/guardAnalyzer';
import {
  inspectOnDeviceCapabilities,
  type OnDeviceCapabilityStatus,
} from '../../features/hybrid-ai/hybridAiRouter';

export const DashboardPage: React.FC = () => {
  const {
    authState,
    firebaseConfigured,
    remoteConfig,
    capsules,
    handovers,
    ledgerEvents,
    ledgerMetrics,
    currentInferenceSource,
    connectAnonymous,
  } = useAegis();
  const navigate = useNavigate();
  const [capabilities, setCapabilities] = useState<OnDeviceCapabilityStatus | null>(null);

  useEffect(() => {
    inspectOnDeviceCapabilities().then(setCapabilities);
  }, []);

  const hasDemoItems = capsules.some((c) => c.isDemoData);
  const pendingHandovers = handovers.filter(
    (h) =>
      h.status === 'shared' ||
      h.status === 'viewed' ||
      h.status === 'clarification_requested'
  );
  const totalRiskSignals = capsules.reduce((acc, c) => acc + c.riskSignals.length, 0);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Welcome Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="font-ui text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--accent-primary)' }}>
            Command Overview
          </span>
          <h1 className="font-display text-2xl md:text-4xl font-bold mt-0.5">
            Your digital{' '}
            <span className="font-editorial italic font-normal aegis-gradient-text text-[1.15em]">
              protection center.
            </span>
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Review your active decisions, privacy activity and pending responsibilities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <MagneticButton size="sm" onClick={() => navigate('/guard')}>
            <ShieldAlert className="w-4 h-4" /> Analyze Text in Guard
          </MagneticButton>
          <MagneticButton variant="secondary" size="sm" onClick={() => navigate('/airlock')}>
            <FileKey2 className="w-4 h-4" /> Open Privacy Airlock
          </MagneticButton>
        </div>
      </div>

      {/* Explicit Demonstration Data vs Live Firebase Banner */}
      {(hasDemoItems || !firebaseConfigured) && (
        <div
          className="aegis-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ borderLeft: '3px solid var(--accent-primary)' }}
        >
          <div className="text-xs space-y-1">
            <div className="font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              {firebaseConfigured
                ? 'Firebase Connected · Demonstration Records Visible'
                : 'Local Protection Mode · Demonstration Data Loaded'}
            </div>
            <p style={{ color: 'var(--text-secondary)' }}>
              {firebaseConfigured
                ? authState.isFirebaseAuthenticated
                  ? `Authenticated as ${authState.displayLabel}. Items labeled DEMO are local starter examples; new Capsules sync to Firestore.`
                  : 'Connect an anonymous Firebase session to sync new Capsules and Relay handovers to Firestore.'
                : 'Local redaction, Guard risk scanning, PDF.js extraction, and Cost of Signing run live in your browser. Configure Firebase in Settings to activate cloud Gemini & Firestore sync.'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {firebaseConfigured && !authState.isFirebaseAuthenticated && (
              <MagneticButton size="sm" onClick={connectAnonymous}>
                Connect Session
              </MagneticButton>
            )}
            <MagneticButton variant="secondary" size="sm" onClick={() => navigate('/settings')}>
              Firebase Setup
            </MagneticButton>
          </div>
        </div>
      )}

      {/* 4 Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Active Decision Capsules',
            val: capsules.length,
            accent: 'var(--accent-primary)',
            route: '/capsules',
          },
          {
            label: 'Pending Handovers',
            val: pendingHandovers.length,
            accent: '#42D6A4',
            route: '/relay',
          },
          {
            label: 'Identified Risk Signals',
            val: totalRiskSignals,
            accent: '#FF5C70',
            route: '/guard',
          },
          {
            label: 'Privacy Ledger Events',
            val: ledgerEvents.length,
            accent: 'var(--accent-violet)',
            route: '/ledger',
          },
        ].map((stat) => (
          <button
            key={stat.label}
            type="button"
            onClick={() => navigate(stat.route)}
            className="aegis-panel p-4 text-left hover:scale-[1.01] transition-transform cursor-pointer"
          >
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {stat.label}
            </div>
            <div className="text-2xl md:text-3xl font-bold mt-1" style={{ color: stat.accent }}>
              <AnimatedCounter value={stat.val} />
            </div>
          </button>
        ))}
      </div>

      {/* Main 6 Panels */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* 1. Active Decision Capsules */}
        <section className="lg:col-span-7 aegis-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              <h2 className="font-heading text-base font-bold">Active Decision Capsules</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/capsules')}
              className="text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              style={{ color: 'var(--accent-primary)' }}
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {capsules.slice(0, 4).map((cap) => (
              <div
                key={cap.id}
                onClick={() => navigate('/capsules')}
                className="p-3.5 rounded-lg cursor-pointer transition-colors hover:opacity-95"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{cap.title}</span>
                    {cap.isDemoData && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300">
                        DEMO
                      </span>
                    )}
                  </div>
                  <span
                    className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor:
                        cap.riskLevel === 'high_concern'
                          ? 'rgba(255, 92, 112, 0.16)'
                          : 'rgba(255, 184, 77, 0.16)',
                      color: cap.riskLevel === 'high_concern' ? '#FF5C70' : '#FFB84D',
                    }}
                  >
                    DNA {cap.riskScore} · {formatRiskLevelLabel(cap.riskLevel)}
                  </span>
                </div>
                <p className="text-xs mt-1.5 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                  {cap.plainLanguageExplanation}
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                  <span>{cap.redactionInfo.identifiersRedacted} PII redacted</span>
                  <span>{cap.actionPlan.filter((a) => !a.completed).length} actions open</span>
                  <span>{cap.handoverHistory.length} handover event(s)</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Hybrid AI Status + Quick Actions */}
        <div className="lg:col-span-5 space-y-5">
          <section className="aegis-panel p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4" style={{ color: 'var(--status-success)' }} />
                <h2 className="font-heading text-base font-bold">Hybrid AI Infrastructure</h2>
              </div>
              <InferenceSourceBadge source={currentInferenceSource} compact />
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Chrome Prompt API (On-Device)</span>
                <span className="font-mono">
                  {capabilities?.chromePromptApiPresent
                    ? capabilities.languageModelAvailability
                    : 'Not present in browser'}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Firebase AI Logic SDK</span>
                <span className="font-mono">
                  {firebaseConfigured ? 'Initialized' : 'Setup Required'}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Remote Config Prompt Ver.</span>
                <span className="font-mono">{remoteConfig.promptVersion}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span style={{ color: 'var(--text-muted)' }}>Cloud Kill Switch</span>
                <span
                  className="font-mono font-semibold"
                  style={{
                    color: remoteConfig.cloudProcessingKillSwitch
                      ? 'var(--status-danger)'
                      : 'var(--status-success)',
                  }}
                >
                  {remoteConfig.cloudProcessingKillSwitch ? 'ACTIVE (BLOCKED)' : 'ARMED (CONSENT GATED)'}
                </span>
              </div>
            </div>
          </section>

          <section className="aegis-panel p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              <h2 className="font-heading text-base font-bold">Quick Actions</h2>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <MagneticButton variant="secondary" size="sm" onClick={() => navigate('/guard')}>
                Scan Message
              </MagneticButton>
              <MagneticButton variant="secondary" size="sm" onClick={() => navigate('/airlock')}>
                Upload PDF / Contract
              </MagneticButton>
              <MagneticButton variant="secondary" size="sm" onClick={() => navigate('/relay')}>
                Transfer via Relay
              </MagneticButton>
              <MagneticButton variant="secondary" size="sm" onClick={() => navigate('/ledger')}>
                Inspect Ledger
              </MagneticButton>
            </div>
          </section>
        </div>

        {/* 3. Pending Responsibilities (Relay) */}
        <section className="lg:col-span-6 aegis-panel p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4" style={{ color: '#42D6A4' }} />
              <h2 className="font-heading text-base font-bold">Pending Responsibilities</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/relay')}
              className="text-xs font-medium cursor-pointer"
              style={{ color: 'var(--accent-primary)' }}
            >
              Open Relay
            </button>
          </div>
          <div className="space-y-2.5">
            {handovers.slice(0, 3).map((h) => (
              <div
                key={h.id}
                className="p-3 rounded-lg flex items-center justify-between gap-3"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{h.sharedPayload.capsuleTitle}</div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {h.senderLabel} → {h.recipientLabel}
                  </div>
                </div>
                <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 shrink-0">
                  {h.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 4 & 5. Recent Activity & Privacy Ledger Overview */}
        <section className="lg:col-span-6 aegis-panel p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
              <h2 className="font-heading text-base font-bold">Privacy Ledger &amp; Recent Activity</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/ledger')}
              className="text-xs font-medium cursor-pointer"
              style={{ color: 'var(--accent-primary)' }}
            >
              Full Audit
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--bg-canvas)' }}>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Local Chars</div>
              <div className="text-sm font-display font-bold text-emerald-400">
                {ledgerMetrics.charactersProcessedLocally.toLocaleString()}
              </div>
            </div>
            <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--bg-canvas)' }}>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>PII Redacted</div>
              <div className="text-sm font-display font-bold text-cyan-400">
                {ledgerMetrics.identifiersRedacted.toLocaleString()}
              </div>
            </div>
            <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--bg-canvas)' }}>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Cloud Calls</div>
              <div className="text-sm font-display font-bold text-amber-400">
                {ledgerMetrics.cloudProcessingEvents}
              </div>
            </div>
          </div>
          <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
            {ledgerEvents.slice(0, 4).map((ev) => (
              <div
                key={ev.id}
                className="text-xs flex items-center justify-between gap-2 py-1.5 border-b last:border-b-0"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <span className="truncate" style={{ color: 'var(--text-secondary)' }}>
                  {ev.documentLabel}
                </span>
                <span className="font-mono text-[10px] shrink-0" style={{ color: 'var(--accent-primary)' }}>
                  {ev.inferenceSource}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
