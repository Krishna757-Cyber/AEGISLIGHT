import React from 'react';
import { Activity, Download, ShieldCheck } from 'lucide-react';
import { useAegis } from '../../contexts/AegisContext';
import {
  AnimatedCounter,
  InferenceSourceBadge,
  MagneticButton,
} from '../../components/common/MotionPrimitives';

export const LedgerPage: React.FC = () => {
  const { ledgerEvents, ledgerMetrics } = useAegis();

  const handleExportAuditJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      privacyGuarantee: 'Contains telemetry counters and inferenceSource labels only. Zero raw text or PII.',
      summary: ledgerMetrics,
      events: ledgerEvents,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aegislight-privacy-ledger-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="font-ui text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--accent-primary)' }}>
            Verifiable Telemetry
          </span>
          <h1 className="font-display text-2xl md:text-4xl font-bold mt-0.5">
            Privacy Ledger &amp;{' '}
            <span className="font-editorial italic font-normal aegis-gradient-text text-[1.14em]">
              Inference Audit
            </span>
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Real-time log of local character volume, PII tokens stripped, user cloud consent approvals, and actual SDK inferenceSource labels.
          </p>
        </div>
        <MagneticButton variant="secondary" size="sm" onClick={handleExportAuditJson}>
          <Download className="w-4 h-4" /> Export Audit JSON
        </MagneticButton>
      </div>

      {/* Live Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: 'Local Characters', val: ledgerMetrics.charactersProcessedLocally, color: '#42D6A4' },
          { label: 'IDs Detected', val: ledgerMetrics.identifiersDetected, color: '#78BFFF' },
          { label: 'IDs Redacted', val: ledgerMetrics.identifiersRedacted, color: '#36D9FF' },
          { label: 'Approved Bytes', val: ledgerMetrics.redactedBytesApproved, color: '#8C7CFF' },
          { label: 'Cloud Bytes Sent', val: ledgerMetrics.cloudBytesTransmitted, color: '#FFB84D' },
          { label: 'Cloud Calls', val: ledgerMetrics.cloudProcessingEvents, color: '#36D9FF' },
        ].map((kpi) => (
          <div key={kpi.label} className="aegis-panel p-4 space-y-1">
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {kpi.label}
            </div>
            <div className="text-2xl font-bold" style={{ color: kpi.color }}>
              <AnimatedCounter value={kpi.val} />
            </div>
          </div>
        ))}
      </div>

      {/* Event Stream */}
      <div className="aegis-panel p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
            <h2 className="font-heading text-base font-bold">Chronological Privacy Events</h2>
          </div>
          <span className="text-xs font-mono flex items-center gap-1.5 text-emerald-400">
            <ShieldCheck className="w-4 h-4" /> {ledgerEvents.length} Recorded Event(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b font-mono text-[11px]" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th className="py-2.5 pr-4">Timestamp</th>
                <th className="py-2.5 pr-4">Document / Source</th>
                <th className="py-2.5 pr-4">Operation</th>
                <th className="py-2.5 pr-4">Local Chars</th>
                <th className="py-2.5 pr-4">Redacted</th>
                <th className="py-2.5 pr-4">Consent</th>
                <th className="py-2.5">Inference Source</th>
              </tr>
            </thead>
            <tbody>
              {ledgerEvents.map((ev) => (
                <tr key={ev.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-subtle)' }}>
                  <td className="py-3 pr-4 font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="py-3 pr-4 font-medium">
                    <div>{ev.documentLabel}</div>
                    {ev.note && (
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {ev.note}
                      </div>
                    )}
                  </td>
                  <td className="py-3 pr-4 font-mono text-[11px]">{ev.operation}</td>
                  <td className="py-3 pr-4 font-mono">{ev.charactersProcessedLocally}</td>
                  <td className="py-3 pr-4 font-mono">{ev.identifiersRedacted}</td>
                  <td className="py-3 pr-4 font-mono text-[11px]">
                    {ev.cloudConsentGranted ? 'YES (Sanitized)' : 'NO (Local)'}
                  </td>
                  <td className="py-3">
                    <InferenceSourceBadge source={ev.inferenceSource} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
