export type AppearanceMode = 'dark_command' | 'light_intelligence' | 'custom_studio';

export type BackgroundPreset = 'obsidian' | 'midnight' | 'pearl' | 'high_contrast' | 'custom';

export interface CustomThemeConfig {
  primaryAccent: string;
  secondaryAccent: string;
  backgroundPreset: BackgroundPreset;
  customBgColor: string;
  surfaceTransparency: number; // 0.35 to 0.96
  borderIntensity: number; // 0.1 to 1.0
  glowIntensity: number; // 0 to 1.0
  animationIntensity: number; // 0 to 1.0
  cornerRadius: number; // 0 to 20 px
  typographyScale: number; // 0.9 to 1.15
  spacingDensity: 'compact' | 'comfortable';
  highContrastPreset: boolean;
}

export type InferenceSource =
  | 'ON_DEVICE'
  | 'IN_CLOUD'
  | 'UNAVAILABLE'
  | 'PROCESSING_ERROR'
  | 'LOCAL_DETERMINISTIC';

export type HybridModeRequest = 'ONLY_ON_DEVICE' | 'ONLY_IN_CLOUD' | 'PREFER_ON_DEVICE';

export type RiskLevel =
  | 'low_concern'
  | 'needs_review'
  | 'high_concern'
  | 'insufficient_evidence';

export type RiskCategory =
  | 'urgency_pressure'
  | 'financial_pressure'
  | 'unverified_claims'
  | 'suspicious_payment_instructions'
  | 'hidden_conditions'
  | 'manipulative_wording';

export interface RiskSignal {
  id: string;
  category: RiskCategory;
  severity: 'low' | 'medium' | 'high';
  label: string;
  description: string;
  evidenceSnippet: string;
  startIndex: number;
  endIndex: number;
  source: 'deterministic' | 'on_device_ai' | 'cloud_ai';
}

export interface GuardAnalysisResult {
  riskScore: number;
  riskLevel: RiskLevel;
  scoreExplanation: string;
  signals: RiskSignal[];
  evidenceSnippets: string[];
  plainLanguageRewrite: string;
  categoryScores: Record<RiskCategory, number>;
  inferenceSource: InferenceSource;
  analyzedCharacters: number;
  errorDetail?: string;
}

export type PiiEntityType =
  | 'PERSON'
  | 'EMAIL'
  | 'PHONE'
  | 'ADDRESS'
  | 'BANK_ACCT'
  | 'CARD_NUM'
  | 'SSN_ID'
  | 'ACCOUNT_ID'
  | 'DOB'
  | 'IP_ADDR'
  | 'CUSTOM';

export interface RedactionToken {
  id: string;
  token: string;
  type: PiiEntityType;
  originalValue: string;
  startIndex: number;
  endIndex: number;
  enabled: boolean;
  confidence: 'high' | 'medium';
  detectedBy: 'deterministic' | 'on_device_ai' | 'manual';
}

export interface RedactionResult {
  originalLength: number;
  tokens: RedactionToken[];
  redactedText: string;
  safeBytesCount: number;
  tokenMappings: Record<string, string>; // Strictly local memory / IndexedDB only! Never persisted to Firestore.
}

export interface CostInputs {
  principal: number | null;
  apr: number | null;
  upfrontFees: number | null;
  monthlyFees: number | null;
  promoMonths: number | null;
  promoApr: number | null;
  latePenalty: number | null;
  termMonths: number | null;
  compounding: 'monthly' | 'daily';
}

export interface MonthlyCostPoint {
  month: number;
  year: number;
  monthlyPayment: number;
  cumulativePrincipal: number;
  cumulativeInterest: number;
  cumulativeFees: number;
  remainingBalance: number;
  totalOutflow: number;
  penaltyExposure: number;
}

export interface CostScenario {
  label: string;
  description: string;
  monthlyPayment: number;
  totalRepayment: number;
  totalInterest: number;
  totalFees: number;
  fiveYearCost: number;
}

export interface CostProjection {
  isComplete: boolean;
  estimatedMonthlyPayment: number;
  totalRepayment: number;
  totalInterest: number;
  totalFees: number;
  fiveYearCost: number;
  effectiveApr: number;
  schedule: MonthlyCostPoint[];
  scenarios: CostScenario[];
  assumptions: string[];
  missingWarnings: string[];
  disclaimer: string;
}

export interface JargonTranslation {
  original: string;
  plainEnglish: string;
  category: string;
  highlightSeverity: 'low' | 'medium' | 'high';
}

export interface DeepAuditResult {
  documentClassification: string;
  plainLanguageSummary: string;
  documentFacts: string[];
  aiInterpretations: string[];
  potentialRisks: Array<{
    title: string;
    severity: 'low' | 'medium' | 'high';
    detail: string;
    evidence: string;
  }>;
  obligations: string[];
  financialTermsSummary: string;
  extractedCostInputs: Partial<CostInputs>;
  importantDates: Array<{ label: string; dateText: string }>;
  deadlines: Array<{ label: string; deadlineText: string; consequence?: string }>;
  statedConsequences: string[];
  uncertainties: string[];
  verificationSteps: string[];
  actionPlan: Array<{ id: string; step: string; priority: 'immediate' | 'soon' | 'optional'; completed?: boolean }>;
  jargonTranslations: JargonTranslation[];
  inferenceSource: InferenceSource;
  restoredLocally: boolean;
  errorDetail?: string;
}

export interface PrivacyLedgerEvent {
  id: string;
  timestamp: string;
  operation:
    | 'local_pdf_extract'
    | 'local_pii_scan'
    | 'on_device_guard'
    | 'on_device_airlock'
    | 'cloud_consent_granted'
    | 'cloud_deep_audit'
    | 'local_token_restore'
    | 'capsule_created'
    | 'relay_handover_created';
  charactersProcessedLocally: number;
  identifiersDetected: number;
  identifiersRedacted: number;
  redactedBytesApproved: number;
  cloudBytesTransmitted: number;
  cloudConsentGranted: boolean;
  inferenceSource: InferenceSource;
  documentLabel: string;
  capsuleId?: string;
  note?: string;
}

export type HandoverStatus =
  | 'created'
  | 'shared'
  | 'viewed'
  | 'accepted'
  | 'clarification_requested'
  | 'in_progress'
  | 'returned'
  | 'completed';

export interface HandoverEvent {
  id: string;
  timestamp: string;
  status: HandoverStatus;
  actor: string;
  note: string;
}

export interface HandoverSharedFields {
  explanation: boolean;
  riskSignals: boolean;
  deadlines: boolean;
  actionItems: boolean;
  evidence: boolean;
  financialEstimates: boolean;
}

export interface HandoverPayloadSnapshot {
  capsuleTitle: string;
  documentType: string;
  riskLevel: RiskLevel;
  riskScore: number;
  explanation?: string;
  riskSignals?: Array<{ label: string; severity: string; description: string }>;
  deadlines?: Array<{ label: string; deadlineText: string; consequence?: string }>;
  actionItems?: Array<{ id: string; step: string; priority: string }>;
  evidence?: string[];
  financialEstimates?: {
    estimatedMonthlyPayment: number;
    totalRepayment: number;
    totalInterest: number;
    fiveYearCost: number;
  };
}

export interface HandoverRecord {
  id: string;
  capsuleId: string;
  shareCode: string;
  senderUid: string;
  senderLabel: string;
  recipientUid?: string;
  recipientLabel: string;
  recipientRole: string;
  recipientEmail?: string;
  status: HandoverStatus;
  sharedFields: HandoverSharedFields;
  sharedPayload: HandoverPayloadSnapshot;
  clarificationQuestion?: string;
  clarificationAnswer?: string;
  timeline: HandoverEvent[];
  allowClaimByAuthenticatedUser: boolean;
  isDemoData?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DecisionCapsule {
  id: string;
  ownerUid: string;
  title: string;
  documentType: string;
  sourceReference: string;
  sourceChannel: 'web_paste' | 'pdf_upload' | 'image_ocr' | 'guard_import' | 'chrome_extension';
  riskScore: number;
  riskLevel: RiskLevel;
  riskScoreExplanation: string;
  riskSignals: RiskSignal[];
  evidenceSnippets: string[];
  plainLanguageExplanation: string;
  jargonTranslations: JargonTranslation[];
  financialImplications?: {
    inputs: CostInputs;
    projection: CostProjection;
    summary: string;
  };
  deadlines: Array<{ label: string; deadlineText: string; consequence?: string }>;
  verificationSteps: string[];
  actionPlan: Array<{ id: string; step: string; priority: 'immediate' | 'soon' | 'optional'; completed: boolean }>;
  redactionInfo: {
    localCharactersProcessed: number;
    identifiersDetected: number;
    identifiersRedacted: number;
    redactedPayloadPreview: string;
    tokenTypesUsed: PiiEntityType[];
    cloudConsentGranted: boolean;
    cloudConsentTimestamp?: string;
  };
  inferenceHistory: Array<{
    stage: 'guard' | 'airlock_local' | 'airlock_cloud';
    source: InferenceSource;
    timestamp: string;
  }>;
  handoverHistory: HandoverEvent[];
  isDemoData?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RemoteConfigState {
  promptVersion: string;
  riskSensitivity: 'conservative' | 'balanced' | 'strict';
  cloudProcessingKillSwitch: boolean;
  maxCloudPayloadChars: number;
  cloudModelName: string;
  source: 'remote_config' | 'defaults';
  lastFetchedAt?: string;
}

export interface FirebaseRuntimeConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
  recaptchaSiteKey?: string;
}
