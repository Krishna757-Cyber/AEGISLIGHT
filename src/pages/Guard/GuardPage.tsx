import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileKey2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useAegis } from '../../contexts/AegisContext';
import { SAMPLE_DOCUMENTS } from '../../data/demoData';
import type { GuardAnalysisResult } from '../../types/aegis';
import {
  analyzeTextLocally,
  CATEGORY_LABELS,
  formatRiskLevelLabel,
} from '../../features/risk-analysis/guardAnalyzer';
import { runGuardWithOnDeviceAi } from '../../features/hybrid-ai/hybridAiRouter';
import {
  InferenceSourceBadge,
  MagneticButton,
} from '../../components/common/MotionPrimitives';
import { RiskDnaRing } from '../../components/visualizations/RiskDnaRing';

export const GuardPage: React.FC = () => {
  const { remoteConfig, recordLedgerEvent, setPendingAirlockDraft, pushToast } = useAegis();
  const navigate = useNavigate();

  const [inputText, setInputText] = useState(SAMPLE_DOCUMENTS[1].text);
  const [sourceRef, setSourceRef] = useState('Pasted Webpage / Message Content');
  const [result, setResult] = useState<GuardAnalysisResult>(() =>
    analyzeTextLocally(SAMPLE_DOCUMENTS[1].text, 'balanced')
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [diagnosticNote, setDiagnosticNote] = useState<string | null>(null);

  const handleAnalyze = async (tryOnDeviceAi: boolean) => {
    setAnalyzing(true);
    setDiagnosticNote(null);

    try {
      if (!tryOnDeviceAi) {
        const localRes = analyzeTextLocally(inputText, remoteConfig.riskSensitivity);
        setResult(localRes);
        recordLedgerEvent({
          operation: 'on_device_guard',
          charactersProcessedLocally: inputText.length,
          identifiersDetected: 0,
          identifiersRedacted: 0,
          redactedBytesApproved: 0,
          cloudBytesTransmitted: 0,
          cloudConsentGranted: false,
          inferenceSource: 'LOCAL_DETERMINISTIC',
          documentLabel: sourceRef || 'Guard Input',
          note: 'Local deterministic Guard linguistic scan completed.',
        });
      } else {
        const hybridRes = await runGuardWithOnDeviceAi(inputText, remoteConfig);
        setResult(hybridRes.result);
        setDiagnosticNote(hybridRes.aiDiagnostics);
        recordLedgerEvent({
          operation: 'on_device_guard',
          charactersProcessedLocally: inputText.length,
          identifiersDetected: 0,
          identifiersRedacted: 0,
          redactedBytesApproved: 0,
          cloudBytesTransmitted: 0,
          cloudConsentGranted: false,
          inferenceSource: hybridRes.result.inferenceSource,
          documentLabel: sourceRef || 'Guard Input',
          note: hybridRes.aiDiagnostics,
        });
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSendToAirlock = () => {
    if (!inputText.trim()) {
      pushToast({
        title: 'Input Empty',
        description: 'Paste or load content before transferring to Airlock.',
        tone: 'warning',
      });
      return;
    }
    setPendingAirlockDraft({
      title: sourceRef || 'Guard Escalation Item',
      text: inputText,
      sourceReference: sourceRef,
      sourceChannel: 'guard_import',
    });
    pushToast({
      title: 'Transferred to Privacy Airlock',
      description: 'Ready for local PII redaction and Deep Audit.',
      tone: 'success',
    });
    navigate('/airlock');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="font-ui text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--accent-primary)' }}>
            Guard Intelligence
          </span>
          <h1 className="font-display text-2xl md:text-4xl font-bold mt-0.5">
            Digital Threat &amp;{' '}
            <span className="font-editorial italic font-normal aegis-gradient-text text-[1.14em]">
              Clarity Analyzer
            </span>
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Inspect suspicious urgency, deceptive payment cues, and buried obligations strictly on-device.
          </p>
        </div>
        <InferenceSourceBadge source={result.inferenceSource} />
      </div>

      {/* Sample Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
          Load Sample:
        </span>
        {SAMPLE_DOCUMENTS.map((doc) => (
          <button
            key={doc.id}
            type="button"
            onClick={() => {
              setInputText(doc.text);
              setSourceRef(doc.title);
              setResult(analyzeTextLocally(doc.text, remoteConfig.riskSensitivity));
              setDiagnosticNote(null);
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {doc.title}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input + Controls */}
        <div className="lg:col-span-6 aegis-panel p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="guard-source-ref" className="text-xs font-semibold">
              Source Reference
            </label>
            <span className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
              {inputText.length} chars · Sensitivity: {remoteConfig.riskSensitivity}
            </span>
          </div>
          <input
            id="guard-source-ref"
            type="text"
            value={sourceRef}
            onChange={(e) => setSourceRef(e.target.value)}
            className="w-full px-3 py-2 rounded-lg text-xs outline-none"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          />

          <label htmlFor="guard-input-textarea" className="text-xs font-semibold block">
            Selected Webpage or Message Content
          </label>
          <textarea
            id="guard-input-textarea"
            rows={10}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Paste suspicious email, SMS, webpage terms, or contract excerpt..."
            className="w-full p-3.5 rounded-xl font-mono text-xs leading-relaxed outline-none resize-y"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          />

          <div className="flex flex-wrap gap-2.5">
            <MagneticButton onClick={() => handleAnalyze(false)} disabled={analyzing}>
              <ShieldAlert className="w-4 h-4" />
              Analyze Selected Content (Local)
            </MagneticButton>
            <MagneticButton
              variant="secondary"
              onClick={() => handleAnalyze(true)}
              disabled={analyzing}
            >
              <Cpu className="w-4 h-4" />
              {analyzing ? 'Running ONLY_ON_DEVICE...' : 'Enrich via ONLY_ON_DEVICE AI'}
            </MagneticButton>
            <MagneticButton variant="secondary" onClick={handleSendToAirlock}>
              <FileKey2 className="w-4 h-4" />
              Send to Airlock
              <ArrowRight className="w-3.5 h-3.5" />
            </MagneticButton>
          </div>

          {(result.errorDetail || diagnosticNote) && (
            <div
              className="p-3 rounded-lg text-xs space-y-1"
              style={{
                backgroundColor: 'rgba(255, 184, 77, 0.12)',
                border: '1px solid rgba(255, 184, 77, 0.35)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="font-semibold flex items-center gap-1.5" style={{ color: '#FFB84D' }}>
                <AlertTriangle className="w-3.5 h-3.5" /> Hybrid Routing Report (No Silent Cloud Fallback)
              </div>
              <p style={{ color: 'var(--text-secondary)' }}>
                {result.errorDetail || diagnosticNote}
              </p>
            </div>
          )}
        </div>

        {/* Right: Risk DNA + Signals + Evidence + Rewrite */}
        <div className="lg:col-span-6 space-y-5">
          <div className="aegis-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold">Risk DNA Assessment</h2>
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-cyan-400/10 text-cyan-300">
                {formatRiskLevelLabel(result.riskLevel)}
              </span>
            </div>

            <RiskDnaRing
              score={result.riskScore}
              riskLevel={result.riskLevel}
              categoryScores={result.categoryScores}
            />

            <p
              className="text-xs leading-relaxed p-3 rounded-lg"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {result.scoreExplanation}
            </p>
          </div>

          {/* Plain Language Rewrite */}
          <div className="aegis-panel p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              <h3 className="font-heading text-sm font-bold">Plain-Language Rewrite</h3>
            </div>
            <p className="text-xs md:text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
              {result.plainLanguageRewrite}
            </p>
          </div>

          {/* Detected Manipulation Signals & Evidence */}
          <div className="aegis-panel p-5 space-y-3">
            <h3 className="font-heading text-sm font-bold">
              Detected Signals &amp; Evidence ({result.signals.length})
            </h3>
            {result.signals.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                No overt manipulative triggers matched. Always verify unfamiliar requests independently.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {result.signals.map((sig) => {
                  const color =
                    sig.severity === 'high'
                      ? '#FF5C70'
                      : sig.severity === 'medium'
                      ? '#FFB84D'
                      : '#78BFFF';
                  return (
                    <div
                      key={sig.id}
                      className="p-3 rounded-lg space-y-1.5"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderLeft: `3px solid ${color}`,
                        borderTop: '1px solid var(--border-subtle)',
                        borderRight: '1px solid var(--border-subtle)',
                        borderBottom: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">{sig.label}</span>
                        <span className="font-mono text-[10px] uppercase" style={{ color }}>
                          {CATEGORY_LABELS[sig.category]} · {sig.severity}
                        </span>
                      </div>
                      <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {sig.description}
                      </p>
                      {sig.evidenceSnippet && (
                        <blockquote
                          className="text-[11px] font-mono p-2 rounded"
                          style={{
                            backgroundColor: 'var(--bg-secondary)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          &ldquo;{sig.evidenceSnippet}&rdquo;
                        </blockquote>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
