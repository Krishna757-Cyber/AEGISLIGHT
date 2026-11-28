import type {
  CostInputs,
  DecisionCapsule,
  DeepAuditResult,
  GuardAnalysisResult,
  InferenceSource,
  PiiEntityType,
  RedactionResult,
} from '../../types/aegis';
import { calculateCostOfSigning } from '../cost-calculator/costEngine';

export interface BuildCapsuleParams {
  ownerUid: string;
  title: string;
  sourceReference: string;
  sourceChannel: DecisionCapsule['sourceChannel'];
  guardResult: GuardAnalysisResult;
  redactionResult: RedactionResult;
  deepAudit?: DeepAuditResult | null;
  costInputs?: CostInputs | null;
  cloudConsentGranted: boolean;
  cloudConsentTimestamp?: string;
}

export function buildDecisionCapsule(params: BuildCapsuleParams): DecisionCapsule {
  const now = new Date().toISOString();
  const id = `cap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const activeTokens = params.redactionResult.tokens.filter((t) => t.enabled);
  const tokenTypesUsed = Array.from(new Set(activeTokens.map((t) => t.type))) as PiiEntityType[];

  const inferenceHistory: DecisionCapsule['inferenceHistory'] = [
    {
      stage: 'guard',
      source: params.guardResult.inferenceSource,
      timestamp: now,
    },
  ];
  if (params.deepAudit) {
    inferenceHistory.push({
      stage: params.cloudConsentGranted ? 'airlock_cloud' : 'airlock_local',
      source: params.deepAudit.inferenceSource as InferenceSource,
      timestamp: now,
    });
  }

  const financialImplications =
    params.costInputs && params.costInputs.principal && params.costInputs.termMonths
      ? {
          inputs: params.costInputs,
          projection: calculateCostOfSigning(params.costInputs),
          summary:
            params.deepAudit?.financialTermsSummary ||
            'Calculated from extracted or user-verified financial figures.',
        }
      : undefined;

  return {
    id,
    ownerUid: params.ownerUid,
    title: params.title.trim() || 'Untitled Protection Capsule',
    documentType: params.deepAudit?.documentClassification || 'Analyzed Communication / Document',
    sourceReference: params.sourceReference || 'Direct Airlock Input',
    sourceChannel: params.sourceChannel,
    riskScore: params.guardResult.riskScore,
    riskLevel: params.guardResult.riskLevel,
    riskScoreExplanation: params.guardResult.scoreExplanation,
    riskSignals: params.guardResult.signals,
    evidenceSnippets: params.guardResult.evidenceSnippets,
    plainLanguageExplanation:
      params.deepAudit?.plainLanguageSummary || params.guardResult.plainLanguageRewrite,
    jargonTranslations: params.deepAudit?.jargonTranslations || [],
    financialImplications,
    deadlines: params.deepAudit?.deadlines || [],
    verificationSteps:
      params.deepAudit?.verificationSteps && params.deepAudit.verificationSteps.length > 0
        ? params.deepAudit.verificationSteps
        : [
            'Verify sender identity independently using an official phone number or portal.',
            'Confirm deadlines and cancellation rules in writing prior to payment or signature.',
          ],
    actionPlan:
      params.deepAudit?.actionPlan && params.deepAudit.actionPlan.length > 0
        ? params.deepAudit.actionPlan.map((a) => ({
            id: a.id,
            step: a.step,
            priority: a.priority,
            completed: Boolean(a.completed),
          }))
        : [
            {
              id: `act_${Date.now()}_1`,
              step: 'Review highlighted evidence snippets before acting',
              priority: 'immediate',
              completed: false,
            },
            {
              id: `act_${Date.now()}_2`,
              step: 'Optionally delegate review to a trusted contact via Relay',
              priority: 'soon',
              completed: false,
            },
          ],
    redactionInfo: {
      localCharactersProcessed: params.redactionResult.originalLength,
      identifiersDetected: params.redactionResult.tokens.length,
      identifiersRedacted: activeTokens.length,
      redactedPayloadPreview: params.redactionResult.redactedText.slice(0, 1200),
      tokenTypesUsed,
      cloudConsentGranted: params.cloudConsentGranted,
      cloudConsentTimestamp: params.cloudConsentTimestamp,
    },
    inferenceHistory,
    handoverHistory: [
      {
        id: `he_${Date.now()}`,
        timestamp: now,
        status: 'created',
        actor: 'You',
        note: `Decision Capsule created (${activeTokens.length} identifier(s) redacted locally).`,
      },
    ],
    isDemoData: false,
    createdAt: now,
    updatedAt: now,
  };
}
