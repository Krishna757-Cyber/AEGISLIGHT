import { getGenerativeModel, InferenceMode } from 'firebase/ai';
import { getFirebaseServices } from '../../services/firebase/config';
import type {
  DeepAuditResult,
  GuardAnalysisResult,
  InferenceSource,
  PiiEntityType,
  RemoteConfigState,
} from '../../types/aegis';
import { analyzeTextLocally } from '../risk-analysis/guardAnalyzer';
import { extractCostInputsFromText } from '../cost-calculator/costEngine';

export interface OnDeviceCapabilityStatus {
  chromePromptApiPresent: boolean;
  firebaseConfigured: boolean;
  languageModelAvailability: string;
}

export async function inspectOnDeviceCapabilities(): Promise<OnDeviceCapabilityStatus> {
  const services = getFirebaseServices();
  const win = typeof window !== 'undefined' ? (window as unknown as { LanguageModel?: { availability?: () => Promise<string> } }) : undefined;
  const chromePromptApiPresent = Boolean(win?.LanguageModel);
  let languageModelAvailability = 'unavailable';

  if (win?.LanguageModel && typeof win.LanguageModel.availability === 'function') {
    try {
      languageModelAvailability = await win.LanguageModel.availability();
    } catch {
      languageModelAvailability = 'error_checking';
    }
  }

  return {
    chromePromptApiPresent,
    firebaseConfigured: services.configured,
    languageModelAvailability,
  };
}

function normalizeSdkInferenceSource(sdkSource: unknown): InferenceSource {
  if (sdkSource === 'on_device' || sdkSource === 'ON_DEVICE') return 'ON_DEVICE';
  if (sdkSource === 'in_cloud' || sdkSource === 'IN_CLOUD') return 'IN_CLOUD';
  return 'UNAVAILABLE';
}

function tryParseJsonBlock<T>(rawText: string): T | null {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export interface HybridGuardResponse {
  result: GuardAnalysisResult;
  aiDiagnostics: string;
}

/**
 * Executes Guard analysis with local deterministic baseline + Firebase AI Logic ONLY_ON_DEVICE.
 * Privacy invariant: NEVER falls back silently to cloud when ONLY_ON_DEVICE is unavailable.
 */
export async function runGuardWithOnDeviceAi(
  rawText: string,
  remoteConfig: RemoteConfigState
): Promise<HybridGuardResponse> {
  const deterministic = analyzeTextLocally(rawText, remoteConfig.riskSensitivity);
  const services = getFirebaseServices();

  if (!services.configured || !services.ai) {
    return {
      result: {
        ...deterministic,
        inferenceSource: 'UNAVAILABLE',
        errorDetail:
          'Firebase AI Logic is not configured yet. Showing local deterministic Guard scan; zero data left your device.',
      },
      aiDiagnostics:
        'Firebase SDK unconfigured (ON_DEVICE AI requires Firebase App initialization + Chrome Gemini Nano).',
    };
  }

  try {
    const model = getGenerativeModel(services.ai, {
      mode: InferenceMode.ONLY_ON_DEVICE,
      onDeviceParams: {
        createOptions: {
          expectedInputs: [{ type: 'text', languages: ['en'] }],
          expectedOutputs: [{ type: 'text', languages: ['en'] }],
        },
      },
    });

    const prompt = [
      `PromptVersion: ${remoteConfig.promptVersion}`,
      'Analyze this text strictly on-device for consumer safety and manipulative framing.',
      'Never accuse of confirmed fraud without verification; use cautious language.',
      'Return JSON with keys: "plainLanguageRewrite" (string), "extraSignals" (array of {label, category, severity, description, evidenceSnippet}).',
      `Text:\n${rawText.slice(0, 6000)}`,
    ].join('\n\n');

    const responseResult = await model.generateContent(prompt);
    const actualSource = normalizeSdkInferenceSource(responseResult.response.inferenceSource);
    const modelText = responseResult.response.text();

    const parsed = tryParseJsonBlock<{
      plainLanguageRewrite?: string;
      extraSignals?: Array<{
        label: string;
        category: string;
        severity: 'low' | 'medium' | 'high';
        description: string;
        evidenceSnippet: string;
      }>;
    }>(modelText);

    const mergedSignals = [...deterministic.signals];
    if (parsed?.extraSignals) {
      for (const [idx, es] of parsed.extraSignals.entries()) {
        if (!es?.label) continue;
        mergedSignals.push({
          id: `ondev_${Date.now()}_${idx}`,
          category:
            es.category === 'urgency_pressure' ||
            es.category === 'financial_pressure' ||
            es.category === 'unverified_claims' ||
            es.category === 'suspicious_payment_instructions' ||
            es.category === 'hidden_conditions'
              ? es.category
              : 'manipulative_wording',
          severity: es.severity === 'high' || es.severity === 'low' ? es.severity : 'medium',
          label: es.label,
          description: es.description || 'Identified by on-device Gemini Nano model.',
          evidenceSnippet: es.evidenceSnippet || '',
          startIndex: 0,
          endIndex: 0,
          source: 'on_device_ai',
        });
      }
    }

    return {
      result: {
        ...deterministic,
        signals: mergedSignals,
        plainLanguageRewrite: parsed?.plainLanguageRewrite || modelText || deterministic.plainLanguageRewrite,
        inferenceSource: actualSource,
      },
      aiDiagnostics: `Completed via Firebase AI Logic (${actualSource}).`,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'On-device model unavailable.';
    const isUnavailable =
      /unavailable|not supported|LanguageModel|download|device/i.test(message);

    return {
      result: {
        ...deterministic,
        inferenceSource: isUnavailable ? 'UNAVAILABLE' : 'PROCESSING_ERROR',
        errorDetail: `On-device AI blocked cloud fallback (ONLY_ON_DEVICE): ${message}`,
      },
      aiDiagnostics: message,
    };
  }
}

export interface OnDevicePiiAssistResult {
  entities: Array<{ value: string; type: PiiEntityType }>;
  inferenceSource: InferenceSource;
  diagnostic: string;
}

/**
 * Optional ONLY_ON_DEVICE structured PII assist for names/entities missed by regex.
 */
export async function detectAdditionalPiiOnDevice(
  rawText: string
): Promise<OnDevicePiiAssistResult> {
  const services = getFirebaseServices();
  if (!services.configured || !services.ai) {
    return {
      entities: [],
      inferenceSource: 'UNAVAILABLE',
      diagnostic: 'Firebase AI Logic not configured; deterministic PII detector handled scan locally.',
    };
  }

  try {
    const model = getGenerativeModel(services.ai, {
      mode: InferenceMode.ONLY_ON_DEVICE,
    });
    const prompt = [
      'Extract personal identifiers (person names, street addresses, account numbers) from the text below.',
      'Return JSON: {"entities":[{"value":"exact substring","type":"PERSON|ADDRESS|BANK_ACCT|ACCOUNT_ID"}]}',
      rawText.slice(0, 4500),
    ].join('\n');

    const res = await model.generateContent(prompt);
    const source = normalizeSdkInferenceSource(res.response.inferenceSource);
    const parsed = tryParseJsonBlock<{ entities?: Array<{ value: string; type: PiiEntityType }> }>(
      res.response.text()
    );
    return {
      entities: parsed?.entities ?? [],
      inferenceSource: source,
      diagnostic: `On-device PII assist executed (${source}).`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'On-device model unavailable.';
    return {
      entities: [],
      inferenceSource: /unavailable|not supported|LanguageModel/i.test(msg)
        ? 'UNAVAILABLE'
        : 'PROCESSING_ERROR',
      diagnostic: `On-device PII assist unavailable (${msg}); raw text kept strictly local.`,
    };
  }
}

export interface CloudAuditRequest {
  redactedText: string;
  explicitUserConsent: boolean;
  remoteConfig: RemoteConfigState;
}

/**
 * Executes Deep Audit ONLY after explicit user approval of the redacted payload,
 * strictly using InferenceMode.ONLY_IN_CLOUD. Never fabricates IN_CLOUD status.
 */
export async function runAirlockCloudAudit(req: CloudAuditRequest): Promise<DeepAuditResult> {
  const localDeterministicFallback = buildLocalStructuredAudit(
    req.redactedText,
    'UNAVAILABLE',
    'Cloud deep analysis skipped or unavailable.'
  );

  if (!req.explicitUserConsent) {
    return {
      ...localDeterministicFallback,
      inferenceSource: 'UNAVAILABLE',
      errorDetail:
        'Cloud consent not granted. Redacted payload remained local and was not transmitted.',
    };
  }

  if (req.remoteConfig.cloudProcessingKillSwitch) {
    return {
      ...localDeterministicFallback,
      inferenceSource: 'UNAVAILABLE',
      errorDetail:
        'Cloud processing kill switch is enabled via Firebase Remote Config. Execution halted safely.',
    };
  }

  const services = getFirebaseServices();
  if (!services.configured || !services.ai) {
    return {
      ...localDeterministicFallback,
      inferenceSource: 'UNAVAILABLE',
      errorDetail:
        'Firebase Web SDK is not configured. Add Firebase keys in Settings or .env to run Firebase AI Logic ONLY_IN_CLOUD.',
    };
  }

  const boundedPayload = req.redactedText.slice(0, req.remoteConfig.maxCloudPayloadChars);

  try {
    const model = getGenerativeModel(services.ai, {
      mode: InferenceMode.ONLY_IN_CLOUD,
      inCloudParams: {
        model: req.remoteConfig.cloudModelName || 'gemini-2.5-flash',
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      },
    });

    const prompt = [
      `PromptVersion: ${req.remoteConfig.promptVersion}`,
      'You are AEGISLIGHT Airlock Deep Audit analyzing a USER-REDACTED document (tokens like [PERSON_1] must be preserved verbatim).',
      'Rules: Distinguish explicit documentFacts from aiInterpretations. Never invent legal rights, financial terms, or medical advice. Highlight uncertainties clearly.',
      'Return strict JSON with keys:',
      '{',
      '  "documentClassification": string,',
      '  "plainLanguageSummary": string,',
      '  "documentFacts": string[],',
      '  "aiInterpretations": string[],',
      '  "potentialRisks": [{"title": string, "severity": "low"|"medium"|"high", "detail": string, "evidence": string}],',
      '  "obligations": string[],',
      '  "financialTermsSummary": string,',
      '  "importantDates": [{"label": string, "dateText": string}],',
      '  "deadlines": [{"label": string, "deadlineText": string, "consequence": string}],',
      '  "statedConsequences": string[],',
      '  "uncertainties": string[],',
      '  "verificationSteps": string[],',
      '  "actionPlan": [{"id": string, "step": string, "priority": "immediate"|"soon"|"optional"}],',
      '  "jargonTranslations": [{"original": string, "plainEnglish": string, "category": string, "highlightSeverity": "low"|"medium"|"high"}]',
      '}',
      `Approved Redacted Payload:\n${boundedPayload}`,
    ].join('\n');

    const result = await model.generateContent(prompt);
    const actualSource = normalizeSdkInferenceSource(result.response.inferenceSource);
    const parsed = tryParseJsonBlock<Partial<DeepAuditResult>>(result.response.text());

    if (!parsed) {
      return {
        ...localDeterministicFallback,
        plainLanguageSummary: result.response.text() || localDeterministicFallback.plainLanguageSummary,
        inferenceSource: actualSource,
      };
    }

    return {
      documentClassification:
        parsed.documentClassification || localDeterministicFallback.documentClassification,
      plainLanguageSummary:
        parsed.plainLanguageSummary || localDeterministicFallback.plainLanguageSummary,
      documentFacts: parsed.documentFacts ?? localDeterministicFallback.documentFacts,
      aiInterpretations: parsed.aiInterpretations ?? localDeterministicFallback.aiInterpretations,
      potentialRisks: parsed.potentialRisks ?? localDeterministicFallback.potentialRisks,
      obligations: parsed.obligations ?? localDeterministicFallback.obligations,
      financialTermsSummary:
        parsed.financialTermsSummary || localDeterministicFallback.financialTermsSummary,
      extractedCostInputs: extractCostInputsFromText(req.redactedText),
      importantDates: parsed.importantDates ?? [],
      deadlines: parsed.deadlines ?? localDeterministicFallback.deadlines,
      statedConsequences: parsed.statedConsequences ?? localDeterministicFallback.statedConsequences,
      uncertainties: parsed.uncertainties ?? localDeterministicFallback.uncertainties,
      verificationSteps: parsed.verificationSteps ?? localDeterministicFallback.verificationSteps,
      actionPlan: parsed.actionPlan ?? localDeterministicFallback.actionPlan,
      jargonTranslations: parsed.jargonTranslations ?? localDeterministicFallback.jargonTranslations,
      inferenceSource: actualSource,
      restoredLocally: false,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Cloud inference request failed.';
    return buildLocalStructuredAudit(
      req.redactedText,
      'PROCESSING_ERROR',
      `Firebase AI Logic ONLY_IN_CLOUD failed: ${message}`
    );
  }
}

/**
 * Deterministic structural parser for redacted text when cloud AI is unconfigured or offline.
 * Preserves strict inferenceSource honesty (never reports IN_CLOUD or ON_DEVICE falsely).
 */
export function buildLocalStructuredAudit(
  redactedText: string,
  inferenceSource: InferenceSource,
  errorDetail?: string
): DeepAuditResult {
  const guard = analyzeTextLocally(redactedText);
  const costInputs = extractCostInputsFromText(redactedText);

  const sentences = redactedText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12);

  const deadlines: DeepAuditResult['deadlines'] = [];
  const deadlineMatches = [
    ...redactedText.matchAll(
      /\b(?:within\s+\d+\s+(?:hours?|days?|months?)|by\s+Month\s+\d+|before\s+\d{1,2}:\d{2}\s*(?:AM|PM)|unless\s+cancelled\s+\d+\s+days\s+prior)\b/gi
    ),
  ];
  for (const dm of deadlineMatches.slice(0, 4)) {
    deadlines.push({
      label: 'Detected Time Window',
      deadlineText: dm[0],
      consequence: 'Verify exact cutoff date in full agreement.',
    });
  }

  const jargonTranslations: DeepAuditResult['jargonTranslations'] = [];
  if (/deferred\s+interest|retroactively/i.test(redactedText)) {
    jargonTranslations.push({
      original:
        'Deferred interest accrues retroactively from the original transaction date.',
      plainEnglish:
        'If any balance remains after the promotional window, back-interest is charged from day one.',
      category: 'Financing Clause',
      highlightSeverity: 'high',
    });
  }
  if (/binding\s+arbitration|waive.*class\s+action/i.test(redactedText)) {
    jargonTranslations.push({
      original: 'Mandatory binding arbitration and class action waiver.',
      plainEnglish:
        'Disputes must go to private arbitration instead of public court or group lawsuits.',
      category: 'Dispute Rights',
      highlightSeverity: 'medium',
    });
  }
  if (/auto-?renew|unless\s+cancelled\s+\d+\s+days/i.test(redactedText)) {
    jargonTranslations.push({
      original: 'Automatic multi-year renewal unless advance written notice is received.',
      plainEnglish:
        'The contract locks into another term automatically if you miss an early cancellation deadline.',
      category: 'Renewal Lock-In',
      highlightSeverity: 'medium',
    });
  }

  const docClass = costInputs.principal
    ? 'Financing / Credit Agreement (Redacted)'
    : /wire\s+transfer|suspended/i.test(redactedText)
    ? 'Urgent Account / Payment Notice (Redacted)'
    : 'General Agreement / Communication (Redacted)';

  return {
    documentClassification: docClass,
    plainLanguageSummary: guard.plainLanguageRewrite,
    documentFacts: sentences.slice(0, 4),
    aiInterpretations: [
      'Deterministic clause inspection completed locally on your device.',
      ...(guard.signals.length > 0
        ? [`Detected ${guard.signals.length} reviewable risk signal(s) requiring independent confirmation.`]
        : ['No overt pressure keywords detected; inspect terms and pricing manually.']),
    ],
    potentialRisks: guard.signals.map((s) => ({
      title: s.label,
      severity: s.severity,
      detail: s.description,
      evidence: s.evidenceSnippet,
    })),
    obligations: sentences
      .filter((s) => /\b(must|agree|shall|required|authorize|liable|fee)\b/i.test(s))
      .slice(0, 4),
    financialTermsSummary:
      costInputs.principal || costInputs.apr
        ? `Explicit figures detected: ${
            costInputs.principal ? `Principal $${costInputs.principal.toLocaleString()}` : 'Principal unspecified'
          }, ${costInputs.apr !== undefined ? `${costInputs.apr}% APR` : 'APR unspecified'}, ${
            costInputs.termMonths ? `${costInputs.termMonths} months` : 'Term unspecified'
          }.`
        : 'No structured loan/APR figures were automatically extracted.',
    extractedCostInputs: costInputs,
    importantDates: [],
    deadlines,
    statedConsequences: sentences
      .filter((s) => /\b(suspend|penalty|retroactively|terminate|fee|forfeit|arrest)\b/i.test(s))
      .slice(0, 3),
    uncertainties: [
      'Connect Firebase AI Logic (Cloud Gemini) in Settings to unlock full semantic cross-clause synthesis on approved redacted text.',
    ],
    verificationSteps: [
      'Confirm sender or counterparty identity via an independent official channel.',
      'Check cancellation windows, fees, and arbitration clauses before signing.',
    ],
    actionPlan: [
      {
        id: 'loc_act_1',
        step: 'Review every detected evidence snippet and cost projection.',
        priority: 'immediate',
      },
      {
        id: 'loc_act_2',
        step: 'Export or share a sanitized Decision Capsule via Relay for a second pair of eyes.',
        priority: 'soon',
      },
    ],
    jargonTranslations,
    inferenceSource,
    restoredLocally: false,
    errorDetail,
  };
}
