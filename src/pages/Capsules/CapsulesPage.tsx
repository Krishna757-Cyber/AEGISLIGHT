import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  Clock,
  Cpu,
  Database,
  FileKey2,
  Lock,
  Send,
  ShieldAlert,
  Square,
} from 'lucide-react';
import { useAegis } from '../../contexts/AegisContext';
import { formatRiskLevelLabel } from '../../features/risk-analysis/guardAnalyzer';
import { getLocalTokenMapping } from '../../features/redaction/localVault';
import {
  InferenceSourceBadge,
  MagneticButton,
} from '../../components/common/MotionPrimitives';
import { CostOfSigningPanel } from '../../components/visualizations/CostOfSigningChart';

export const CapsulesPage: React.FC = () => {
  const { capsules, toggleCapsuleAction } = useAegis();
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState<string>(capsules[0]?.id ?? '');
  const [localTokenMap, setLocalTokenMap] = useState<Record<string, string> | null>(null);

  const selected = capsules.find((c) => c.id === selectedId) ?? capsules[0] ?? null;

  useEffect(() => {
    if (!selected) {
      setLocalTokenMap(null);
      return;
    }
    getLocalTokenMapping(selected.id).then(setLocalTokenMap);
  }, [selected]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="font-ui text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--accent-primary)' }}>
            Structured Continuity
          </span>
          <h1 className="font-display text-2xl md:text-4xl font-bold mt-0.5">
            Decision{' '}
            <span className="font-editorial italic font-normal aegis-gradient-text text-[1.14em]">
              Capsules
            </span>
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Every analyzed threat or contract becomes a structured, privacy-preserving Decision Capsule.
          </p>
        </div>
        <div className="flex gap-2">
          <MagneticButton variant="secondary" size="sm" onClick={() => navigate('/airlock')}>
            <FileKey2 className="w-4 h-4" /> New Capsule via Airlock
          </MagneticButton>
          {selected && (
            <MagneticButton size="sm" onClick={() => navigate('/relay')}>
              <Send className="w-4 h-4" /> Hand Over via Relay
            </MagneticButton>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Capsule Selector List */}
        <aside className="lg:col-span-4 space-y-3">
          {capsules.map((cap) => {
            const active = selected?.id === cap.id;
            return (
              <button
                key={cap.id}
                type="button"
                onClick={() => setSelectedId(cap.id)}
                className="w-full aegis-panel p-4 text-left space-y-2 cursor-pointer transition-all"
                style={{
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                  boxShadow: active ? 'var(--glow-primary)' : 'none',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm truncate">{cap.title}</span>
                  {cap.isDemoData && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300">
                      DEMO
                    </span>
                  )}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {cap.documentType}
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono pt-1">
                  <span
                    style={{
                      color:
                        cap.riskLevel === 'high_concern'
                          ? '#FF5C70'
                          : cap.riskLevel === 'needs_review'
                          ? '#FFB84D'
                          : '#42D6A4',
                    }}
                  >
                    DNA {cap.riskScore} · {formatRiskLevelLabel(cap.riskLevel)}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {cap.redactionInfo.identifiersRedacted} redacted
                  </span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Capsule Detail View */}
        {selected && (
          <div className="lg:col-span-8 space-y-5">
            <div className="aegis-panel p-5 md:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                    <span className="font-mono text-xs" style={{ color: 'var(--accent-primary)' }}>
                      {selected.documentType}
                    </span>
                  </div>
                  <h2 className="font-display text-xl md:text-2xl font-bold mt-1">
                    {selected.title}
                  </h2>
                  <p className="text-xs mt-1 font-mono" style={{ color: 'var(--text-muted)' }}>
                    Source: {selected.sourceReference} · Channel: {selected.sourceChannel}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <InferenceSourceBadge
                    source={
                      selected.inferenceHistory[selected.inferenceHistory.length - 1]?.source ??
                      'LOCAL_DETERMINISTIC'
                    }
                    compact
                  />
                  <span className="font-mono text-xs font-bold" style={{ color: '#FF5C70' }}>
                    Risk DNA: {selected.riskScore}/100 ({formatRiskLevelLabel(selected.riskLevel)})
                  </span>
                </div>
              </div>

              {/* Plain Language Explanation */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
                  Plain-Language Explanation
                </div>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                  {selected.plainLanguageExplanation}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {selected.riskScoreExplanation}
                </p>
              </div>

              {/* Evidence & Signals */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-xs font-semibold flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                    Risk Signals ({selected.riskSignals.length})
                  </div>
                  <div className="space-y-2">
                    {selected.riskSignals.map((sig) => (
                      <div
                        key={sig.id}
                        className="p-2.5 rounded-lg text-xs"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div className="font-semibold">{sig.label}</div>
                        <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                          {sig.description}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    Deadlines &amp; Verification Steps
                  </div>
                  {selected.deadlines.map((d, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg text-xs"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="font-semibold">
                        {d.label}: {d.deadlineText}
                      </div>
                      {d.consequence && (
                        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {d.consequence}
                        </div>
                      )}
                    </div>
                  ))}
                  <ul className="space-y-1 text-xs list-disc list-inside pt-1" style={{ color: 'var(--text-secondary)' }}>
                    {selected.verificationSteps.map((vs, idx) => (
                      <li key={idx}>{vs}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Interactive Action Plan */}
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--status-success)' }}>
                  Outstanding Action Plan
                </div>
                <div className="space-y-1.5">
                  {selected.actionPlan.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => toggleCapsuleAction(selected.id, act.id)}
                      className="w-full p-2.5 rounded-lg flex items-center justify-between gap-3 text-left text-xs cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <span className="flex items-center gap-2">
                        {act.completed ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
                        )}
                        <span className={act.completed ? 'line-through opacity-60' : ''}>
                          {act.step}
                        </span>
                      </span>
                      <span className="font-mono text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>
                        {act.priority}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Privacy & Redaction Boundary Metadata */}
              <div
                className="p-4 rounded-xl space-y-2 text-xs"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold flex items-center gap-1.5 text-emerald-400">
                    <Lock className="w-3.5 h-3.5" />
                    Privacy, Consent &amp; Local Token Boundary
                  </span>
                  <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    Cloud Consent: {selected.redactionInfo.cloudConsentGranted ? 'GRANTED (Redacted Only)' : 'NOT GRANTED'}
                  </span>
                </div>
                <div className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {selected.redactionInfo.redactedPayloadPreview}
                </div>
                <div className="flex flex-wrap gap-3 pt-1 text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                  <span>Local Chars: {selected.redactionInfo.localCharactersProcessed}</span>
                  <span>Redacted Identifiers: {selected.redactionInfo.identifiersRedacted}</span>
                  <span>
                    Local IndexedDB Vault:{' '}
                    {localTokenMap
                      ? `${Object.keys(localTokenMap).length} reversible token(s) held locally`
                      : 'Demo / Not stored in cloud'}
                  </span>
                </div>
              </div>

              {/* Inference & Handover History */}
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <div className="font-semibold flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                    Inference History
                  </div>
                  {selected.inferenceHistory.map((inf, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between font-mono text-[11px] p-2 rounded"
                      style={{ backgroundColor: 'var(--bg-canvas)' }}
                    >
                      <span>{inf.stage}</span>
                      <span style={{ color: 'var(--accent-primary)' }}>{inf.source}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <div className="font-semibold flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5 text-emerald-400" />
                    Responsibility Transfer History
                  </div>
                  {selected.handoverHistory.map((he) => (
                    <div
                      key={he.id}
                      className="p-2 rounded text-[11px]"
                      style={{ backgroundColor: 'var(--bg-canvas)' }}
                    >
                      <span className="font-mono uppercase font-bold">{he.status}</span> · {he.note}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Financial Implications (Interactive Cost of Signing) */}
            {selected.financialImplications && (
              <CostOfSigningPanel
                inputs={selected.financialImplications.inputs}
                jargonTranslations={selected.jargonTranslations}
                editable={false}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
