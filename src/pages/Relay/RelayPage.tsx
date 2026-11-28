import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  CheckCircle2,
  Cpu,
  HelpCircle,
  Lock,
  RotateCcw,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAegis } from '../../contexts/AegisContext';
import type { HandoverRecord, HandoverSharedFields, HandoverStatus } from '../../types/aegis';
import { MagneticButton } from '../../components/common/MotionPrimitives';
import { formatRiskLevelLabel } from '../../features/risk-analysis/guardAnalyzer';

type RelayTab =
  | 'my_capsules'
  | 'incoming'
  | 'outgoing'
  | 'accepted'
  | 'completed';

const TIMELINE_STEPS: Array<{ key: HandoverStatus; label: string }> = [
  { key: 'created', label: 'Created' },
  { key: 'shared', label: 'Shared' },
  { key: 'viewed', label: 'Viewed' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
];

export const RelayPage: React.FC = () => {
  const {
    authState,
    capsules,
    handovers,
    createHandover,
    transitionHandover,
  } = useAegis();

  const [activeTab, setActiveTab] = useState<RelayTab>('outgoing');
  const [selectedCapsuleId, setSelectedCapsuleId] = useState<string>(capsules[0]?.id ?? '');
  const [recipientLabel, setRecipientLabel] = useState('Jordan Vance');
  const [recipientRole, setRecipientRole] = useState('Trusted Financial Advocate');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [sharedFields, setSharedFields] = useState<HandoverSharedFields>({
    explanation: true,
    riskSignals: true,
    deadlines: true,
    actionItems: true,
    evidence: true,
    financialEstimates: true,
  });

  const [selectedHandoverId, setSelectedHandoverId] = useState<string>(handovers[0]?.id ?? '');
  const [clarifyInput, setClarifyInput] = useState('');

  const selectedCapsule = capsules.find((c) => c.id === selectedCapsuleId) ?? capsules[0] ?? null;

  const filteredHandovers = useMemo(() => {
    switch (activeTab) {
      case 'incoming':
        return handovers.filter(
          (h) => h.senderUid !== authState.uid && h.status !== 'completed'
        );
      case 'outgoing':
        return handovers.filter(
          (h) => h.senderUid === authState.uid || h.senderUid === 'demo_local_user'
        );
      case 'accepted':
        return handovers.filter(
          (h) => h.status === 'accepted' || h.status === 'in_progress'
        );
      case 'completed':
        return handovers.filter((h) => h.status === 'completed');
      default:
        return handovers;
    }
  }, [activeTab, handovers, authState.uid]);

  const activeHandover: HandoverRecord | null =
    handovers.find((h) => h.id === selectedHandoverId) ??
    filteredHandovers[0] ??
    handovers[0] ??
    null;

  const handleCreateHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCapsule || !recipientLabel.trim()) return;
    const created = await createHandover({
      capsule: selectedCapsule,
      recipientLabel,
      recipientRole,
      recipientEmail,
      sharedFields,
    });
    setSelectedHandoverId(created.id);
    setActiveTab('outgoing');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="font-ui text-xs font-semibold uppercase tracking-[0.14em] text-emerald-400">
            Relay Continuity Network
          </span>
          <h1 className="font-display text-2xl md:text-4xl font-bold mt-0.5">
            Human Responsibility{' '}
            <span className="font-editorial italic font-normal aegis-gradient-text text-[1.14em]">
              Transfer
            </span>
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Transfer unresolved responsibilities via selective Context Capsules without exposing private raw messages or identity tokens.
          </p>
        </div>
      </div>

      {/* Physical Context Capsule Header Banner */}
      <div className="aegis-panel p-5 grid md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-4 flex items-center justify-center">
          <div className="relative flex items-center justify-center w-44 h-28">
            <motion.div
              animate={{ y: [-3, 3, -3] }}
              transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
              className="w-20 h-24 rounded-2xl flex flex-col items-center justify-center relative"
              style={{
                background:
                  'linear-gradient(160deg, rgba(54,217,255,0.22), rgba(66,214,164,0.14))',
                border: '1.5px solid var(--accent-primary)',
                boxShadow: '0 0 28px rgba(54, 217, 255, 0.25)',
              }}
            >
              <Cpu className="w-7 h-7" style={{ color: 'var(--accent-primary)' }} />
              <span className="font-mono text-[9px] mt-1 tracking-wider">CAPSULE CHIP</span>
            </motion.div>
          </div>
        </div>
        <div className="md:col-span-8 space-y-2">
          <div className="text-xs font-mono uppercase tracking-wider text-emerald-400">
            Context Capsule Continuity Protocol
          </div>
          <h2 className="font-heading text-lg font-bold">
            {activeHandover
              ? `Transferring Responsibility to ${activeHandover.recipientLabel}`
              : 'Select or Create a Relay Handover'}
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-1 rounded bg-cyan-400/15 text-cyan-300">
              1. Threat Detected
            </span>
            <span>→</span>
            <span className="px-2.5 py-1 rounded bg-violet-400/15 text-violet-300">
              2. Airlock Sanitization
            </span>
            <span>→</span>
            <span className="px-2.5 py-1 rounded bg-emerald-400/15 text-emerald-300">
              3. Ready for Human Handoff
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'my_capsules', label: `My Decision Capsules (${capsules.length})` },
            { id: 'incoming', label: 'Incoming Requests' },
            { id: 'outgoing', label: 'Outgoing Handoffs' },
            { id: 'accepted', label: 'Accepted Responsibilities' },
            { id: 'completed', label: 'Completed Transfers' },
          ] as Array<{ id: RelayTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: activeTab === tab.id ? 'var(--accent-primary)' : 'var(--bg-surface)',
              color: activeTab === tab.id ? '#060A12' : 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Layout */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Create Handover Form OR Capsule Picker */}
        <div className="lg:col-span-5 aegis-panel p-5 space-y-4">
          <h2 className="font-heading text-base font-bold flex items-center gap-2">
            <Send className="w-4 h-4 text-emerald-400" />
            Create Selective Handover
          </h2>

          <form onSubmit={handleCreateHandover} className="space-y-3.5">
            <label className="block space-y-1">
              <span className="text-xs font-semibold">Select Decision Capsule</span>
              <select
                value={selectedCapsule?.id ?? ''}
                onChange={(e) => setSelectedCapsuleId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-xs outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {capsules.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} (DNA {c.riskScore})
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-semibold">Trusted Recipient</span>
                <input
                  type="text"
                  required
                  value={recipientLabel}
                  onChange={(e) => setRecipientLabel(e.target.value)}
                  placeholder="Name or Advocate"
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold">Role</span>
                <input
                  type="text"
                  value={recipientRole}
                  onChange={(e) => setRecipientRole(e.target.value)}
                  placeholder="e.g. Counsel / Family"
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold">Recipient Email (Optional Invite)</span>
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="advocate@example.com"
                className="w-full px-2.5 py-1.5 rounded-lg text-xs outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            </label>

            {/* Granular Field Permissions */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold block">
                Approved Fields Shared with Recipient
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { key: 'explanation', label: 'Plain Explanation' },
                    { key: 'riskSignals', label: 'Risk Signals' },
                    { key: 'deadlines', label: 'Deadlines' },
                    { key: 'actionItems', label: 'Action Items' },
                    { key: 'evidence', label: 'Evidence Snippets' },
                    { key: 'financialEstimates', label: 'Cost Estimates' },
                  ] as Array<{ key: keyof HandoverSharedFields; label: string }>
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded text-xs cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={sharedFields[item.key]}
                      onChange={(e) =>
                        setSharedFields((prev) => ({
                          ...prev,
                          [item.key]: e.target.checked,
                        }))
                      }
                      className="accent-emerald-400"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Sharing Preview Guarantee */}
            {selectedCapsule && (
              <div
                className="p-3 rounded-lg text-[11px] space-y-1"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="font-mono font-bold text-emerald-400 flex items-center gap-1.5">
                  <Lock className="w-3 h-3" /> Recipient Preview Guarantee
                </div>
                <p style={{ color: 'var(--text-secondary)' }}>
                  Recipient receives only the {Object.values(sharedFields).filter(Boolean).length}{' '}
                  selected Capsule field(s) for <strong>{selectedCapsule.title}</strong>. Raw
                  unredacted document text and PII mappings are never included.
                </p>
              </div>
            )}

            <MagneticButton type="submit" className="w-full">
              <Send className="w-4 h-4" /> Create &amp; Share Handover Capsule
            </MagneticButton>
          </form>
        </div>

        {/* RIGHT: Handover List + Recipient Experience & Responsibility Timeline */}
        <div className="lg:col-span-7 space-y-4">
          {/* List of Matching Handovers */}
          <div className="grid sm:grid-cols-2 gap-3">
            {filteredHandovers.length === 0 ? (
              <div className="sm:col-span-2 aegis-panel p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                No Relay handovers in this filter view yet.
              </div>
            ) : (
              filteredHandovers.map((h) => {
                const isSel = activeHandover?.id === h.id;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setSelectedHandoverId(h.id)}
                    className="aegis-panel p-3.5 text-left space-y-1.5 cursor-pointer"
                    style={{
                      borderColor: isSel ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px]" style={{ color: 'var(--accent-primary)' }}>
                        {h.shareCode}
                      </span>
                      <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                        {h.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="text-xs font-bold truncate">{h.sharedPayload.capsuleTitle}</div>
                    <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                      {h.senderLabel} → {h.recipientLabel}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Active Handover Detail + Recipient Actions + Timeline */}
          {activeHandover && (
            <div className="aegis-panel p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <div className="font-mono text-xs" style={{ color: 'var(--accent-primary)' }}>
                    {activeHandover.shareCode} · {activeHandover.sharedPayload.documentType}
                  </div>
                  <h3 className="font-display text-lg font-bold mt-0.5">
                    {activeHandover.sharedPayload.capsuleTitle}
                  </h3>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    From: {activeHandover.senderLabel} → To: {activeHandover.recipientLabel} (
                    {activeHandover.recipientRole})
                  </div>
                </div>
                <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300">
                  DNA {activeHandover.sharedPayload.riskScore} ·{' '}
                  {formatRiskLevelLabel(activeHandover.sharedPayload.riskLevel)}
                </span>
              </div>

              {/* Responsibility Timeline Stepper */}
              <div className="space-y-2">
                <div className="text-xs font-semibold">Responsibility Timeline</div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {TIMELINE_STEPS.map((step) => {
                    const reached = activeHandover.timeline.some((t) => t.status === step.key);
                    const current = activeHandover.status === step.key;
                    return (
                      <div
                        key={step.key}
                        className="p-2 rounded-lg text-center text-[10px] font-mono"
                        style={{
                          backgroundColor: current
                            ? 'rgba(54, 217, 255, 0.16)'
                            : reached
                            ? 'rgba(66, 214, 164, 0.14)'
                            : 'var(--bg-canvas)',
                          color: current
                            ? 'var(--accent-primary)'
                            : reached
                            ? '#42D6A4'
                            : 'var(--text-muted)',
                          border: `1px solid ${
                            current
                              ? 'var(--accent-primary)'
                              : reached
                              ? 'rgba(66,214,164,0.4)'
                              : 'var(--border-subtle)'
                          }`,
                        }}
                      >
                        {step.label}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Approved Shared Capsule Payload */}
              <div
                className="p-4 rounded-xl space-y-3 text-xs"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="font-mono text-[11px] uppercase" style={{ color: 'var(--accent-primary)' }}>
                  Approved Recipient View (Sanitized)
                </div>

                {activeHandover.sharedPayload.explanation && (
                  <p className="leading-relaxed">{activeHandover.sharedPayload.explanation}</p>
                )}

                {activeHandover.sharedPayload.financialEstimates && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <div className="p-2 rounded" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                      <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Monthly</div>
                      <div className="font-mono font-bold">
                        ${activeHandover.sharedPayload.financialEstimates.estimatedMonthlyPayment}
                      </div>
                    </div>
                    <div className="p-2 rounded" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                      <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Total Repay</div>
                      <div className="font-mono font-bold">
                        ${activeHandover.sharedPayload.financialEstimates.totalRepayment.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-2 rounded" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                      <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Interest</div>
                      <div className="font-mono font-bold text-rose-400">
                        ${activeHandover.sharedPayload.financialEstimates.totalInterest.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-2 rounded" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                      <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>5-Yr Cost</div>
                      <div className="font-mono font-bold">
                        ${activeHandover.sharedPayload.financialEstimates.fiveYearCost.toLocaleString()}
                      </div>
                    </div>
                  </div>
                )}

                {activeHandover.sharedPayload.actionItems && (
                  <div className="space-y-1">
                    <div className="font-semibold">Shared Action Items:</div>
                    <ul className="list-disc list-inside space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {activeHandover.sharedPayload.actionItems.map((ai) => (
                        <li key={ai.id}>{ai.step}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeHandover.clarificationQuestion && (
                  <div className="p-2.5 rounded bg-amber-500/15 text-amber-200 border border-amber-400/30">
                    Clarification Requested: &ldquo;{activeHandover.clarificationQuestion}&rdquo;
                  </div>
                )}
              </div>

              {/* Recipient / Sender Interactive Actions */}
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <MagneticButton
                    size="sm"
                    onClick={() =>
                      transitionHandover(
                        activeHandover.id,
                        'accepted',
                        activeHandover.recipientLabel,
                        'Recipient accepted responsibility for verification and next steps.'
                      )
                    }
                  >
                    <UserCheck className="w-3.5 h-3.5" /> Accept Responsibility
                  </MagneticButton>
                  <MagneticButton
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      transitionHandover(
                        activeHandover.id,
                        'in_progress',
                        activeHandover.recipientLabel,
                        'Verification and counterparty confirmation underway.'
                      )
                    }
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" /> Mark In Progress
                  </MagneticButton>
                  <MagneticButton
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      transitionHandover(
                        activeHandover.id,
                        'completed',
                        activeHandover.recipientLabel,
                        'Responsibility completed and confirmed.'
                      )
                    }
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                  </MagneticButton>
                  <MagneticButton
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      transitionHandover(
                        activeHandover.id,
                        'returned',
                        activeHandover.recipientLabel,
                        'Recipient returned responsibility back to owner.'
                      )
                    }
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Return Responsibility
                  </MagneticButton>
                </div>

                {/* Clarification Request Input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={clarifyInput}
                    onChange={(e) => setClarifyInput(e.target.value)}
                    placeholder="Ask owner for clarification on a deadline or term..."
                    aria-label="Clarification request note"
                    className="flex-1 px-3 py-1.5 rounded-lg text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  />
                  <MagneticButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      if (!clarifyInput.trim()) return;
                      transitionHandover(
                        activeHandover.id,
                        'clarification_requested',
                        activeHandover.recipientLabel,
                        clarifyInput.trim(),
                        clarifyInput.trim()
                      );
                      setClarifyInput('');
                    }}
                  >
                    <HelpCircle className="w-3.5 h-3.5" /> Request Clarification
                  </MagneticButton>
                </div>
              </div>

              {/* Chronological Audit Log */}
              <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="text-xs font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Chronological Handover Audit History
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {activeHandover.timeline.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-2 rounded text-[11px] flex flex-wrap justify-between gap-2"
                      style={{ backgroundColor: 'var(--bg-canvas)' }}
                    >
                      <div>
                        <span className="font-mono uppercase font-bold" style={{ color: 'var(--accent-primary)' }}>
                          {ev.status}
                        </span>{' '}
                        · <strong>{ev.actor}</strong>: {ev.note}
                      </div>
                      <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {new Date(ev.timestamp).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
