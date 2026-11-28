import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Cpu,
  Database,
  FileKey2,
  FileText,
  Image as ImageIcon,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useAegis } from '../../contexts/AegisContext';
import { SAMPLE_DOCUMENTS } from '../../data/demoData';
import type {
  CostInputs,
  DeepAuditResult,
  PiiEntityType,
  RedactionToken,
} from '../../types/aegis';
import {
  applyRedactions,
  detectPiiTokens,
  restoreLocalTokens,
} from '../../features/redaction/piiDetector';
import { saveLocalTokenMapping } from '../../features/redaction/localVault';
import {
  extractPdfTextLocally,
  inspectImageLocally,
} from '../../features/redaction/pdfExtractor';
import {
  buildLocalStructuredAudit,
  detectAdditionalPiiOnDevice,
  runAirlockCloudAudit,
} from '../../features/hybrid-ai/hybridAiRouter';
import { analyzeTextLocally } from '../../features/risk-analysis/guardAnalyzer';
import {
  EMPTY_COST_INPUTS,
  extractCostInputsFromText,
} from '../../features/cost-calculator/costEngine';
import { buildDecisionCapsule } from '../../features/decision-capsule/capsuleBuilder';
import {
  AnimatedCounter,
  InferenceSourceBadge,
  MagneticButton,
} from '../../components/common/MotionPrimitives';
import { PadlockToShield } from '../../components/visualizations/PadlockToShield';
import { CostOfSigningPanel } from '../../components/visualizations/CostOfSigningChart';

export const AirlockPage: React.FC = () => {
  const {
    authState,
    remoteConfig,
    pendingAirlockDraft,
    setPendingAirlockDraft,
    ledgerMetrics,
    recordLedgerEvent,
    addCapsule,
    pushToast,
    setAirlockStageVisual,
  } = useAegis();
  const navigate = useNavigate();

  const [docTitle, setDocTitle] = useState(SAMPLE_DOCUMENTS[0].title);
  const [sourceChannel, setSourceChannel] = useState<
    'web_paste' | 'pdf_upload' | 'image_ocr' | 'guard_import' | 'chrome_extension'
  >('web_paste');
  const [sourceRef, setSourceRef] = useState('Direct Airlock Workspace');
  const [rawText, setRawText] = useState(SAMPLE_DOCUMENTS[0].text);
  const [tokens, setTokens] = useState<RedactionToken[]>(() =>
    detectPiiTokens(SAMPLE_DOCUMENTS[0].text)
  );
  const [customPhrase, setCustomPhrase] = useState('');
  const [customType, setCustomType] = useState<PiiEntityType>('CUSTOM');
  const [explicitCloudConsent, setExplicitCloudConsent] = useState(false);
  const [consentTimestamp, setConsentTimestamp] = useState<string | undefined>(undefined);

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [deepAudit, setDeepAudit] = useState<DeepAuditResult | null>(null);
  const [costInputs, setCostInputs] = useState<CostInputs>(() => ({
    ...EMPTY_COST_INPUTS,
    ...extractCostInputsFromText(SAMPLE_DOCUMENTS[0].text),
  }));
  const [activeRightTab, setActiveRightTab] = useState<'audit' | 'cost' | 'ledger'>('audit');
  const [fileNotice, setFileNotice] = useState<string | null>(null);

  // Import text sent from Guard or Chrome Extension
  useEffect(() => {
    if (pendingAirlockDraft) {
      setDocTitle(pendingAirlockDraft.title);
      setRawText(pendingAirlockDraft.text);
      setSourceRef(pendingAirlockDraft.sourceReference);
      setSourceChannel(pendingAirlockDraft.sourceChannel);
      const detected = detectPiiTokens(pendingAirlockDraft.text);
      setTokens(detected);
      setExplicitCloudConsent(false);
      setDeepAudit(null);
      setCostInputs({
        ...EMPTY_COST_INPUTS,
        ...extractCostInputsFromText(pendingAirlockDraft.text),
      });
      setPendingAirlockDraft(null);
    }
  }, [pendingAirlockDraft, setPendingAirlockDraft]);

  const redactionResult = useMemo(() => applyRedactions(rawText, tokens), [rawText, tokens]);
  const activeTokens = useMemo(() => tokens.filter((t) => t.enabled), [tokens]);

  useEffect(() => {
    if (explicitCloudConsent) {
      setAirlockStageVisual('cloud_approved');
    } else if (activeTokens.length > 0) {
      setAirlockStageVisual('redacted');
    } else {
      setAirlockStageVisual('idle');
    }
  }, [explicitCloudConsent, activeTokens.length, setAirlockStageVisual]);

  const handleRawTextChange = (nextText: string) => {
    setRawText(nextText);
    const detected = detectPiiTokens(nextText);
    setTokens(detected);
    setExplicitCloudConsent(false);
    setConsentTimestamp(undefined);
    setDeepAudit(null);
    setCostInputs({
      ...EMPTY_COST_INPUTS,
      ...extractCostInputsFromText(nextText),
    });
  };

  const handleRunLocalScan = async (useOnDeviceAi: boolean) => {
    setBusyAction('local_scan');
    setAirlockStageVisual('scanning');
    try {
      let extraEntities: Array<{ value: string; type: PiiEntityType; detectedBy: 'on_device_ai' }> = [];
      let source: DeepAuditResult['inferenceSource'] = 'LOCAL_DETERMINISTIC';
      let note = 'Deterministic local PII scan completed.';

      if (useOnDeviceAi) {
        const aiRes = await detectAdditionalPiiOnDevice(rawText);
        source = aiRes.inferenceSource;
        note = aiRes.diagnostic;
        extraEntities = aiRes.entities.map((e) => ({
          value: e.value,
          type: e.type,
          detectedBy: 'on_device_ai',
        }));
      }

      const detected = detectPiiTokens(rawText, extraEntities);
      setTokens(detected);
      const nextRedaction = applyRedactions(rawText, detected);

      recordLedgerEvent({
        operation: useOnDeviceAi ? 'on_device_airlock' : 'local_pii_scan',
        charactersProcessedLocally: rawText.length,
        identifiersDetected: detected.length,
        identifiersRedacted: detected.filter((t) => t.enabled).length,
        redactedBytesApproved: 0,
        cloudBytesTransmitted: 0,
        cloudConsentGranted: false,
        inferenceSource: source,
        documentLabel: docTitle,
        note,
      });

      setCostInputs({
        ...EMPTY_COST_INPUTS,
        ...extractCostInputsFromText(nextRedaction.redactedText),
      });

      pushToast({
        title: `Local Scan Complete (${detected.length} identifier(s))`,
        description: note,
        tone: source === 'UNAVAILABLE' ? 'warning' : 'success',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleToken = (tokenId: string) => {
    setTokens((prev) =>
      prev.map((t) => (t.id === tokenId ? { ...t, enabled: !t.enabled } : t))
    );
    setExplicitCloudConsent(false);
  };

  const handleAddCustomRedaction = () => {
    const phrase = customPhrase.trim();
    if (!phrase || !rawText.includes(phrase)) {
      pushToast({
        title: 'Phrase Not Found',
        description: 'Enter an exact word or phrase present in the document text.',
        tone: 'warning',
      });
      return;
    }

    const updated = detectPiiTokens(rawText, [
      ...tokens
        .filter((t) => t.detectedBy === 'manual')
        .map((t) => ({ value: t.originalValue, type: t.type, detectedBy: 'manual' as const })),
      { value: phrase, type: customType, detectedBy: 'manual' as const },
    ]);
    setTokens(updated);
    setCustomPhrase('');
    setExplicitCloudConsent(false);
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyAction('pdf');
    setFileNotice(null);

    try {
      const extracted = await extractPdfTextLocally(file);
      setDocTitle(file.name.replace(/\.pdf$/i, ''));
      setSourceChannel('pdf_upload');
      setSourceRef(`Local PDF: ${file.name} (${extracted.pageCount} pages)`);
      handleRawTextChange(extracted.extractedText || 'No selectable text layer found in PDF.');
      setFileNotice(
        `Extracted ${extracted.characterCount.toLocaleString()} characters across ${extracted.pageCount} page(s) strictly on-device via PDF.js.`
      );
      recordLedgerEvent({
        operation: 'local_pdf_extract',
        charactersProcessedLocally: extracted.characterCount,
        identifiersDetected: detectPiiTokens(extracted.extractedText).length,
        identifiersRedacted: detectPiiTokens(extracted.extractedText).length,
        redactedBytesApproved: 0,
        cloudBytesTransmitted: 0,
        cloudConsentGranted: false,
        inferenceSource: 'LOCAL_DETERMINISTIC',
        documentLabel: file.name,
        note: `Local PDF.js extraction (${extracted.pageCount} pages).`,
      });
    } catch (err) {
      pushToast({
        title: 'PDF Extraction Error',
        description: err instanceof Error ? err.message : 'Unable to parse local PDF.',
        tone: 'danger',
      });
    } finally {
      setBusyAction(null);
      e.target.value = '';
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyAction('image');
    try {
      const info = await inspectImageLocally(file);
      setDocTitle(file.name);
      setSourceChannel('image_ocr');
      setSourceRef(`Local Image (${info.width}x${info.height})`);
      if (info.detectedText) {
        handleRawTextChange(info.detectedText);
        setFileNotice(`Local browser OCR extracted ${info.detectedText.length} characters from ${file.name}.`);
      } else {
        setFileNotice(
          `Loaded ${file.name} (${info.width}×${info.height}px) locally. Browser TextDetector OCR is unavailable here; paste transcript text directly into the left panel without uploading raw image pixels.`
        );
      }
    } catch (err) {
      pushToast({
        title: 'Image Inspection Error',
        description: err instanceof Error ? err.message : 'Unable to inspect image.',
        tone: 'danger',
      });
    } finally {
      setBusyAction(null);
      e.target.value = '';
    }
  };

  const handleConsentToggle = (nextChecked: boolean) => {
    setExplicitCloudConsent(nextChecked);
    const ts = nextChecked ? new Date().toISOString() : undefined;
    setConsentTimestamp(ts);
    if (nextChecked) {
      recordLedgerEvent({
        operation: 'cloud_consent_granted',
        charactersProcessedLocally: 0,
        identifiersDetected: 0,
        identifiersRedacted: 0,
        redactedBytesApproved: redactionResult.safeBytesCount,
        cloudBytesTransmitted: 0,
        cloudConsentGranted: true,
        inferenceSource: 'LOCAL_DETERMINISTIC',
        documentLabel: docTitle,
        note: 'User explicitly approved redacted payload preview for cloud reasoning.',
      });
    }
  };

  const handleRunDeepAudit = async (cloudRequested: boolean) => {
    setBusyAction('audit');
    try {
      if (cloudRequested) {
        const res = await runAirlockCloudAudit({
          redactedText: redactionResult.redactedText,
          explicitUserConsent: explicitCloudConsent,
          remoteConfig,
        });
        setDeepAudit(res);
        if (Object.keys(res.extractedCostInputs).length > 0) {
          setCostInputs((prev) => ({ ...prev, ...res.extractedCostInputs }));
        }
        recordLedgerEvent({
          operation: 'cloud_deep_audit',
          charactersProcessedLocally: 0,
          identifiersDetected: 0,
          identifiersRedacted: 0,
          redactedBytesApproved: explicitCloudConsent ? redactionResult.safeBytesCount : 0,
          cloudBytesTransmitted:
            res.inferenceSource === 'IN_CLOUD' ? redactionResult.safeBytesCount : 0,
          cloudConsentGranted: explicitCloudConsent,
          inferenceSource: res.inferenceSource,
          documentLabel: docTitle,
          note: res.errorDetail || 'Deep Audit completed on approved redacted payload.',
        });
        pushToast({
          title:
            res.inferenceSource === 'IN_CLOUD'
              ? 'Deep Audit Complete (IN_CLOUD)'
              : `Deep Audit Status: ${res.inferenceSource}`,
          description: res.errorDetail || 'Structured analysis generated on sanitized payload.',
          tone: res.inferenceSource === 'IN_CLOUD' ? 'success' : 'warning',
        });
      } else {
        const localAudit = buildLocalStructuredAudit(
          redactionResult.redactedText,
          'LOCAL_DETERMINISTIC'
        );
        setDeepAudit(localAudit);
        recordLedgerEvent({
          operation: 'on_device_airlock',
          charactersProcessedLocally: rawText.length,
          identifiersDetected: tokens.length,
          identifiersRedacted: activeTokens.length,
          redactedBytesApproved: 0,
          cloudBytesTransmitted: 0,
          cloudConsentGranted: false,
          inferenceSource: 'LOCAL_DETERMINISTIC',
          documentLabel: docTitle,
          note: 'Local structured audit completed without cloud transmission.',
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleRestoreLocally = () => {
    if (!deepAudit) return;
    const restoredSummary = restoreLocalTokens(
      deepAudit.plainLanguageSummary,
      redactionResult.tokenMappings
    );
    const restoredFacts = deepAudit.documentFacts.map(
      (f) => restoreLocalTokens(f, redactionResult.tokenMappings).restoredText
    );
    setDeepAudit({
      ...deepAudit,
      plainLanguageSummary: restoredSummary.restoredText,
      documentFacts: restoredFacts,
      restoredLocally: true,
    });
    recordLedgerEvent({
      operation: 'local_token_restore',
      charactersProcessedLocally: 0,
      identifiersDetected: 0,
      identifiersRedacted: 0,
      redactedBytesApproved: 0,
      cloudBytesTransmitted: 0,
      cloudConsentGranted: false,
      inferenceSource: 'LOCAL_DETERMINISTIC',
      documentLabel: docTitle,
      note: 'Restored original identifiers strictly in local display memory.',
    });
    pushToast({
      title: 'Identifiers Restored Locally',
      description: 'Restored text exists only in browser display state; never synced to Firestore.',
      tone: 'info',
    });
  };

  const handleSaveCapsule = async () => {
    const guardRes = analyzeTextLocally(rawText, remoteConfig.riskSensitivity);
    const capsule = buildDecisionCapsule({
      ownerUid: authState.uid,
      title: docTitle,
      sourceReference: sourceRef,
      sourceChannel,
      guardResult: guardRes,
      redactionResult,
      deepAudit,
      costInputs,
      cloudConsentGranted: explicitCloudConsent,
      cloudConsentTimestamp: consentTimestamp,
    });

    // Save reversible token map strictly in local IndexedDB vault
    await saveLocalTokenMapping(capsule.id, redactionResult.tokenMappings);
    const syncRes = await addCapsule(capsule);

    pushToast({
      title: 'Decision Capsule Saved',
      description: syncRes.synced
        ? 'Sanitized Capsule synced to Firestore; token mappings locked locally in IndexedDB.'
        : 'Sanitized Capsule saved locally; token mappings locked in IndexedDB.',
      tone: 'success',
    });
    navigate('/capsules');
  };

  // Render raw text with glitch/dissolve badge replacements for detected active PII
  const renderedRedactedSegments = useMemo(() => {
    const sorted = [...activeTokens].sort((a, b) => a.startIndex - b.startIndex);
    const nodes: React.ReactNode[] = [];
    let cursor = 0;

    sorted.forEach((tok) => {
      if (tok.startIndex < cursor) return;
      if (tok.startIndex > cursor) {
        nodes.push(
          <span key={`txt_${cursor}`}>{rawText.slice(cursor, tok.startIndex)}</span>
        );
      }
      nodes.push(
        <motion.span
          key={tok.id}
          initial={{ opacity: 0.25, scale: 1.12, filter: 'blur(3px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.35 }}
          title={`Redacted locally: "${tok.originalValue}"`}
          className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded font-mono text-[11px] font-bold"
          style={{
            backgroundColor: 'rgba(54, 217, 255, 0.16)',
            color: 'var(--accent-primary)',
            border: '1px solid rgba(54, 217, 255, 0.45)',
          }}
        >
          {tok.token}
        </motion.span>
      );
      cursor = tok.endIndex;
    });

    if (cursor < rawText.length) {
      nodes.push(<span key="txt_end">{rawText.slice(cursor)}</span>);
    }
    return nodes;
  }, [rawText, activeTokens]);

  return (
    <div className="max-w-[1440px] mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="font-ui text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--accent-primary)' }}>
            Privacy Airlock &amp; Cost Intelligence
          </span>
          <h1 className="font-display text-2xl md:text-4xl font-bold mt-0.5">
            Privacy-First Document{' '}
            <span className="font-editorial italic font-normal aegis-gradient-text text-[1.14em]">
              Airlock
            </span>
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Extract PDFs locally, tokenize personal identifiers, approve exact redacted payloads, and run Deep Audit + Cost of Signing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <InferenceSourceBadge source={deepAudit?.inferenceSource ?? 'LOCAL_DETERMINISTIC'} />
          <MagneticButton size="sm" onClick={handleSaveCapsule}>
            <Database className="w-4 h-4" /> Save Decision Capsule
          </MagneticButton>
        </div>
      </div>

      {/* Input Loader Toolbar */}
      <div className="aegis-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {SAMPLE_DOCUMENTS.map((doc) => (
            <button
              key={doc.id}
              type="button"
              onClick={() => {
                setDocTitle(doc.title);
                setSourceChannel('web_paste');
                setSourceRef(`Sample: ${doc.title}`);
                handleRawTextChange(doc.text);
                setFileNotice(null);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {doc.title}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'rgba(54, 217, 255, 0.14)',
              color: 'var(--accent-primary)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <Upload className="w-3.5 h-3.5" />
            {busyAction === 'pdf' ? 'Extracting PDF...' : 'Upload PDF (Local PDF.js)'}
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handlePdfUpload}
              className="sr-only"
            />
          </label>

          <label
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Inspect Image Locally
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageUpload}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {fileNotice && (
        <div
          className="p-3 rounded-lg text-xs flex items-center gap-2"
          style={{
            backgroundColor: 'rgba(66, 214, 164, 0.12)',
            border: '1px solid rgba(66, 214, 164, 0.35)',
            color: 'var(--status-success)',
          }}
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span>{fileNotice}</span>
        </div>
      )}

      {/* 3-Panel Airlock Workspace */}
      <div className="grid xl:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL: Original Content & Document Info */}
        <section className="xl:col-span-4 aegis-panel p-4 md:p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-sm font-bold flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" />
              1. Original Local Input
            </h2>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
              STAYS ON DEVICE
            </span>
          </div>

          <input
            type="text"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            aria-label="Document Title"
            placeholder="Capsule Title"
            className="w-full px-3 py-1.5 rounded-lg text-xs font-semibold outline-none"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border-subtle)',
            }}
          />

          <textarea
            rows={11}
            value={rawText}
            onChange={(e) => handleRawTextChange(e.target.value)}
            aria-label="Original document text"
            placeholder="Paste contract, bill, email, or upload PDF above..."
            className="w-full p-3 rounded-xl font-mono text-xs leading-relaxed outline-none resize-y"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          />

          <div className="flex flex-wrap gap-2">
            <MagneticButton
              size="sm"
              onClick={() => handleRunLocalScan(false)}
              disabled={busyAction !== null}
            >
              <RefreshCw className="w-3.5 h-3.5" /> Scan PII Locally
            </MagneticButton>
            <MagneticButton
              variant="secondary"
              size="sm"
              onClick={() => handleRunLocalScan(true)}
              disabled={busyAction !== null}
            >
              <Cpu className="w-3.5 h-3.5" /> + On-Device AI Assist
            </MagneticButton>
          </div>
        </section>

        {/* CENTER PANEL: Privacy Airlock & Editable Redaction Controls */}
        <section className="xl:col-span-4 aegis-panel p-4 md:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-sm font-bold flex items-center gap-2">
              <FileKey2 className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              2. Redaction Chamber &amp; Consent
            </h2>
            <span className="font-mono text-[11px]" style={{ color: 'var(--accent-primary)' }}>
              {activeTokens.length}/{tokens.length} Active
            </span>
          </div>

          <PadlockToShield
            stage={
              busyAction === 'local_scan'
                ? 'scanning'
                : explicitCloudConsent
                ? 'cloud_approved'
                : activeTokens.length > 0
                ? 'redacted'
                : 'idle'
            }
          />

          {/* Glitch/Dissolve Live Tokenized Preview */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
              <span>Exact Redacted Payload Preview</span>
              <span>{redactionResult.safeBytesCount} bytes</span>
            </div>
            <div
              className="p-3 rounded-xl text-xs leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {renderedRedactedSegments}
            </div>
          </div>

          {/* Editable Token Toggles */}
          <div className="space-y-2">
            <div className="text-xs font-semibold">Inspect &amp; Edit Detected Identifiers</div>
            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
              {tokens.length === 0 ? (
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  No personal identifiers matched yet. Add a custom phrase below if needed.
                </div>
              ) : (
                tokens.map((tok) => (
                  <label
                    key={tok.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={tok.enabled}
                        onChange={() => handleToggleToken(tok.id)}
                        className="accent-cyan-400"
                      />
                      <span className="font-mono font-bold text-[11px]" style={{ color: 'var(--accent-primary)' }}>
                        {tok.token}
                      </span>
                      <span className="truncate opacity-75">{tok.originalValue}</span>
                    </div>
                    <span className="font-mono text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                      {tok.detectedBy}
                    </span>
                  </label>
                ))
              )}
            </div>

            {/* Manual Redaction Adder */}
            <div className="flex gap-1.5 pt-1">
              <input
                type="text"
                value={customPhrase}
                onChange={(e) => setCustomPhrase(e.target.value)}
                placeholder="Add custom phrase to redact..."
                aria-label="Custom phrase to redact"
                className="flex-1 px-2.5 py-1.5 rounded-lg text-xs outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
              <select
                value={customType}
                onChange={(e) => setCustomType(e.target.value as PiiEntityType)}
                aria-label="Custom token type"
                className="px-2 py-1.5 rounded-lg text-xs outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <option value="CUSTOM">CUSTOM</option>
                <option value="PERSON">PERSON</option>
                <option value="BANK_ACCT">BANK</option>
                <option value="ACCOUNT_ID">ACCT_ID</option>
                <option value="ADDRESS">ADDRESS</option>
              </select>
              <button
                type="button"
                onClick={handleAddCustomRedaction}
                aria-label="Add custom redaction"
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: '#060A12',
                }}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Explicit Cloud Consent Gate */}
          <div
            className="p-3.5 rounded-xl space-y-3"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              border: `1px solid ${explicitCloudConsent ? '#36D9FF' : 'var(--border-subtle)'}`,
            }}
          >
            <label className="flex items-start gap-2.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={explicitCloudConsent}
                onChange={(e) => handleConsentToggle(e.target.checked)}
                className="mt-0.5 accent-cyan-400"
              />
              <span style={{ color: 'var(--text-secondary)' }}>
                I verified the redacted preview above and grant explicit consent to send{' '}
                <strong>only this tokenized payload</strong> to Firebase AI Logic (<code>ONLY_IN_CLOUD</code>).
              </span>
            </label>

            <div className="flex flex-wrap gap-2">
              <MagneticButton
                size="sm"
                onClick={() => handleRunDeepAudit(true)}
                disabled={!explicitCloudConsent || busyAction !== null}
                className="flex-1"
              >
                <Cloud className="w-3.5 h-3.5" />
                {busyAction === 'audit' ? 'Running Audit...' : 'Deep Audit (ONLY_IN_CLOUD)'}
              </MagneticButton>
              <MagneticButton
                variant="secondary"
                size="sm"
                onClick={() => handleRunDeepAudit(false)}
                disabled={busyAction !== null}
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Local Only Audit
              </MagneticButton>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Privacy Ledger HUD + Deep Audit + Cost of Signing */}
        <section className="xl:col-span-4 space-y-4">
          {/* Live Privacy Ledger HUD Counters */}
          <div className="aegis-panel p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
                Live Privacy Ledger HUD
              </span>
              <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                Real Session Totals
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--bg-canvas)' }}>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  Chars Local
                </div>
                <div className="text-base md:text-lg font-bold text-emerald-400">
                  <AnimatedCounter
                    value={Math.max(rawText.length, ledgerMetrics.charactersProcessedLocally)}
                  />
                </div>
              </div>
              <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--bg-canvas)' }}>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  PII Redacted
                </div>
                <div className="text-base md:text-lg font-bold text-cyan-400">
                  <AnimatedCounter value={activeTokens.length} />
                </div>
              </div>
              <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'var(--bg-canvas)' }}>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  Safe Bytes
                </div>
                <div className="text-base md:text-lg font-bold text-sky-400">
                  <AnimatedCounter value={redactionResult.safeBytesCount} />
                </div>
              </div>
            </div>
          </div>

          {/* Right Tabs: Deep Audit / Cost of Signing */}
          <div className="aegis-panel p-4 md:p-5 space-y-4">
            <div className="flex items-center gap-1.5 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
              {[
                { id: 'audit' as const, label: 'Deep Audit' },
                { id: 'cost' as const, label: 'Cost of Signing' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveRightTab(tab.id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor:
                      activeRightTab === tab.id ? 'var(--accent-primary)' : 'transparent',
                    color: activeRightTab === tab.id ? '#060A12' : 'var(--text-secondary)',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeRightTab === 'audit' ? (
              !deepAudit ? (
                <div className="py-8 text-center space-y-2">
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Run <strong>Local Only Audit</strong> or approve the redacted payload and click{' '}
                    <strong>Deep Audit (ONLY_IN_CLOUD)</strong>.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[620px] overflow-y-auto pr-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold">{deepAudit.documentClassification}</span>
                    <InferenceSourceBadge source={deepAudit.inferenceSource} compact />
                  </div>

                  {deepAudit.errorDetail && (
                    <div
                      className="p-2.5 rounded-lg text-[11px] flex items-start gap-2"
                      style={{
                        backgroundColor: 'rgba(255, 184, 77, 0.12)',
                        border: '1px solid rgba(255, 184, 77, 0.35)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                      <span>{deepAudit.errorDetail}</span>
                    </div>
                  )}

                  <div className="p-3 rounded-lg space-y-2" style={{ backgroundColor: 'var(--bg-canvas)' }}>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono uppercase" style={{ color: 'var(--accent-primary)' }}>
                        Plain-Language Summary
                      </span>
                      {!deepAudit.restoredLocally && activeTokens.length > 0 && (
                        <button
                          type="button"
                          onClick={handleRestoreLocally}
                          className="text-[11px] font-semibold underline cursor-pointer"
                          style={{ color: 'var(--status-success)' }}
                        >
                          Restore Identifiers Locally
                        </button>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed">{deepAudit.plainLanguageSummary}</p>
                  </div>

                  {/* Document Facts vs AI Interpretations */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold">Document Facts (From Source)</div>
                    <ul className="space-y-1 text-xs list-disc list-inside" style={{ color: 'var(--text-secondary)' }}>
                      {deepAudit.documentFacts.map((fact, idx) => (
                        <li key={idx}>{fact}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold">Interpretations &amp; Uncertainties</div>
                    <ul className="space-y-1 text-xs list-disc list-inside" style={{ color: 'var(--text-secondary)' }}>
                      {deepAudit.aiInterpretations.map((interp, idx) => (
                        <li key={idx}>{interp}</li>
                      ))}
                      {deepAudit.uncertainties.map((unc, idx) => (
                        <li key={`u_${idx}`} style={{ color: '#FFB84D' }}>
                          Uncertainty: {unc}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {deepAudit.deadlines.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold">Deadlines &amp; Consequences</div>
                      {deepAudit.deadlines.map((dl, idx) => (
                        <div
                          key={idx}
                          className="p-2 rounded text-xs"
                          style={{
                            backgroundColor: 'var(--bg-canvas)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <div className="font-semibold">{dl.label}: {dl.deadlineText}</div>
                          {dl.consequence && (
                            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                              {dl.consequence}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold">Verification &amp; Action Plan</div>
                    {deepAudit.actionPlan.map((act) => (
                      <div key={act.id} className="flex items-start gap-2 text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0 text-emerald-400" />
                        <span>{act.step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            ) : (
              <CostOfSigningPanel
                inputs={costInputs}
                onChangeInputs={setCostInputs}
                jargonTranslations={deepAudit?.jargonTranslations}
              />
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
