import type {
  DecisionCapsule,
  HandoverRecord,
  PrivacyLedgerEvent,
} from '../types/aegis';
import { calculateCostOfSigning } from '../features/cost-calculator/costEngine';

export const SAMPLE_DOCUMENTS = [
  {
    id: 'sample_medical_credit',
    title: 'Deferred-Interest Financing Agreement',
    category: 'Financial / Healthcare Credit',
    description: '0% promotional rate converting to 29.99% APR with deferred retroactive interest.',
    text: `FINAL APPROVAL NOTICE — PROMOTIONAL CREDIT LINE
Prepared for: Elena Vance (DOB: 04/18/1984)
Email: elena.vance@oakridge-mail.org | Phone: (415) 890-3341
Address: 742 Evergreen Terrace, Suite 4B, San Francisco, CA 94107
Account Reference: Policy ID POL-889412 | Routing No: 121000358

Your pre-approved principal amount of $12,000 is ready for immediate activation.
Promotional Terms: 0% intro APR for 12 months, after which a standard 29.99% APR applies over a repayment term of 60 months. If the full promotional balance is not paid in full by Month 12, deferred interest accrues retroactively from the original transaction date at 29.99% APR compounded daily.
Origination fee of $350 applies at funding. Late payment fee of $45 applies after a 3-day grace window and triggers a penalty APR of 34.99%.
By clicking sign within 24 hours, you agree to mandatory binding arbitration, waive all class action rights, and grant irrevocable authorization for recurring ACH debit from your designated checking account.`,
  },
  {
    id: 'sample_wire_urgency',
    title: 'Urgent Account Suspension & Wire Directive',
    category: 'Communication / Payment Alert',
    description: 'High-urgency security notice demanding wire transfer and confidentiality.',
    text: `URGENT ACTION REQUIRED — FINAL NOTICE
Dear Marcus Holloway,
Our compliance desk flagged irregular activity on Account No. 9940128834 (SSN: 123-45-6789). Your account will be suspended immediately within 24 hours unless you complete verification.
To prevent asset freeze, transmit a refundable release deposit of $1,850 via wire transfer only to Custodian Desk #441 before 5:00 PM today.
Do not contact your bank branch or discuss this audit notice with third parties; keep this strictly confidential during federal review.
Contact Officer: Daniel Brooks | Direct: +1-212-555-0194 | Desk: compliance-hold@verify-alert-desk.com`,
  },
  {
    id: 'sample_saas_renewal',
    title: 'Enterprise Software Auto-Renewal Addendum',
    category: 'Service Contract / SaaS',
    description: '90-day prior cancellation lock-in and unilateral pricing modification clause.',
    text: `SERVICE AGREEMENT RENEWAL ADDENDUM
Client: Priya Nair | Contact: priya.nair@northstar-ops.io | Phone: (650) 442-9102
Billing Address: 1850 Embarcadero Road, Palo Alto, CA 94303
Invoice ID INV-440219

This agreement auto-renews for 36 months at the standard rate of $480/month unless cancelled 90 days prior via certified physical mail. Pricing and service tiers remain subject to change without notice at vendor sole discretion. Early termination fee equals 100% of remaining contract months.`,
  },
];

const medicalInputs = {
  principal: 12000,
  apr: 29.99,
  upfrontFees: 350,
  monthlyFees: 0,
  promoMonths: 12,
  promoApr: 0,
  latePenalty: 45,
  termMonths: 60,
  compounding: 'daily' as const,
};

export const DEMO_CAPSULES: DecisionCapsule[] = [
  {
    id: 'cap_demo_med_01',
    ownerUid: 'demo_local_user',
    title: 'Promotional Medical Financing Agreement',
    documentType: 'Consumer Credit & Financing Contract',
    sourceReference: 'Demonstration Document #1 (Sanitized)',
    sourceChannel: 'web_paste',
    riskScore: 78,
    riskLevel: 'high_concern',
    riskScoreExplanation:
      'High signal concentration across financial pressure (retroactive 29.99% deferred interest), hidden conditions (binding arbitration waiver), and 24-hour signature urgency.',
    riskSignals: [
      {
        id: 'sig_demo_1',
        category: 'financial_pressure',
        severity: 'high',
        label: 'Retroactive deferred-interest cliff after 12 months',
        description:
          'Unpaid balance at month 12 triggers retroactive 29.99% APR from day one, compounded daily.',
        evidenceSnippet: '...deferred interest accrues retroactively from the original transaction date at 29.99% APR compounded daily.',
        startIndex: 0,
        endIndex: 0,
        source: 'deterministic',
      },
      {
        id: 'sig_demo_2',
        category: 'hidden_conditions',
        severity: 'medium',
        label: 'Mandatory binding arbitration & class action waiver',
        description:
          'Limits dispute resolution options to private arbitration and authorizes irrevocable recurring ACH.',
        evidenceSnippet: '...agree to mandatory binding arbitration, waive all class action rights...',
        startIndex: 0,
        endIndex: 0,
        source: 'deterministic',
      },
      {
        id: 'sig_demo_3',
        category: 'urgency_pressure',
        severity: 'high',
        label: '24-hour signature countdown',
        description: 'Pressures rapid commitment without independent review.',
        evidenceSnippet: 'By clicking sign within 24 hours...',
        startIndex: 0,
        endIndex: 0,
        source: 'deterministic',
      },
    ],
    evidenceSnippets: [
      '0% intro APR for 12 months, after which a standard 29.99% APR applies over 60 months.',
      'Deferred interest accrues retroactively from the original transaction date at 29.99% APR compounded daily.',
      'Late payment fee of $45 triggers a penalty APR of 34.99%.',
    ],
    plainLanguageExplanation:
      'Although advertised as 0% for 12 months, missing full payoff by Month 12 triggers backdated 29.99% daily-compounded interest plus a $350 upfront fee and mandatory arbitration.',
    jargonTranslations: [
      {
        original: 'Deferred interest accrues retroactively from the original transaction date at 29.99% APR compounded daily.',
        plainEnglish: 'If even $1 remains unpaid after month 12, you owe 29.99% interest on the entire original $12,000 back to day one.',
        category: 'Financial Trap',
        highlightSeverity: 'high',
      },
      {
        original: 'Mandatory binding arbitration and irrevocable authorization for recurring ACH debit.',
        plainEnglish: 'You give up your right to sue in public court and allow automatic bank withdrawals that are hard to revoke.',
        category: 'Legal Waiver',
        highlightSeverity: 'medium',
      },
    ],
    financialImplications: {
      inputs: medicalInputs,
      projection: calculateCostOfSigning(medicalInputs),
      summary: '5-year total repayment rises substantially once promotional window ends at 29.99% APR.',
    },
    deadlines: [
      {
        label: 'Promotional Payoff Cutoff',
        deadlineText: 'Month 12 from activation',
        consequence: 'Triggers retroactive 29.99% interest calculation',
      },
      {
        label: 'Signature Offer Expiration',
        deadlineText: '24 hours from receipt',
        consequence: 'Promotional quote expires (verify directly with provider)',
      },
    ],
    verificationSteps: [
      'Confirm whether the provider offers standard installment financing without deferred interest.',
      'Request an itemized payoff schedule showing exact payoff needed before Month 12.',
      'Check if health savings (HSA/FSA) or hospital zero-fee payment plans apply instead.',
    ],
    actionPlan: [
      { id: 'act_1', step: 'Compare total 60-month cost against local credit union rate', priority: 'immediate', completed: false },
      { id: 'act_2', step: 'Share sanitized Capsule with trusted family financial advocate via Relay', priority: 'soon', completed: false },
      { id: 'act_3', step: 'Request written confirmation of ACH cancellation procedure', priority: 'optional', completed: false },
    ],
    redactionInfo: {
      localCharactersProcessed: 984,
      identifiersDetected: 6,
      identifiersRedacted: 6,
      redactedPayloadPreview:
        'Prepared for: [PERSON_1] (DOB: [DOB_1]) | Email: [EMAIL_1] | Phone: [PHONE_1] | Address: [ADDRESS_1] | [ACCOUNT_ID_1]',
      tokenTypesUsed: ['PERSON', 'DOB', 'EMAIL', 'PHONE', 'ADDRESS', 'ACCOUNT_ID'],
      cloudConsentGranted: false,
    },
    inferenceHistory: [
      {
        stage: 'guard',
        source: 'LOCAL_DETERMINISTIC',
        timestamp: '2026-11-26T14:20:00.000Z',
      },
    ],
    handoverHistory: [
      {
        id: 'he_demo_1',
        timestamp: '2026-11-26T14:22:00.000Z',
        status: 'created',
        actor: 'You (Demo Workspace)',
        note: 'Decision Capsule compiled locally with 6 PII identifiers stripped.',
      },
    ],
    isDemoData: true,
    createdAt: '2026-11-26T14:20:00.000Z',
    updatedAt: '2026-11-26T14:22:00.000Z',
  },
  {
    id: 'cap_demo_wire_02',
    ownerUid: 'demo_local_user',
    title: 'Urgent Account Suspension & Wire Directive',
    documentType: 'Suspicious Compliance Alert',
    sourceReference: 'Demonstration Document #2 (Sanitized)',
    sourceChannel: 'guard_import',
    riskScore: 91,
    riskLevel: 'high_concern',
    riskScoreExplanation:
      'Extreme concentration of urgency ultimatum, irreversible wire-transfer demand, and secrecy instruction ("do not contact your bank").',
    riskSignals: [
      {
        id: 'sig_demo_w1',
        category: 'suspicious_payment_instructions',
        severity: 'high',
        label: 'Wire-only release deposit requested',
        description: 'Legitimate compliance departments do not require wire deposits to unfreeze accounts.',
        evidenceSnippet: '...transmit a refundable release deposit of $1,850 via wire transfer only...',
        startIndex: 0,
        endIndex: 0,
        source: 'deterministic',
      },
      {
        id: 'sig_demo_w2',
        category: 'manipulative_wording',
        severity: 'high',
        label: 'Isolation instruction',
        description: 'Explicitly tells recipient not to contact their bank branch or third parties.',
        evidenceSnippet: 'Do not contact your bank branch or discuss this audit notice with third parties...',
        startIndex: 0,
        endIndex: 0,
        source: 'deterministic',
      },
    ],
    evidenceSnippets: [
      'Your account will be suspended immediately within 24 hours',
      'Transmit a refundable release deposit of $1,850 via wire transfer only',
      'Do not contact your bank branch or discuss this audit notice',
    ],
    plainLanguageExplanation:
      'This message combines an artificial 24-hour account-freeze threat with a demand to wire $1,850 while forbidding you from calling your bank. Do not send funds.',
    jargonTranslations: [
      {
        original: 'Transmit a refundable release deposit via wire transfer only during federal review.',
        plainEnglish: 'Asking for an irreversible wire transfer while telling you not to call your bank is a classic pressure tactic.',
        category: 'Payment Risk',
        highlightSeverity: 'high',
      },
    ],
    deadlines: [
      {
        label: 'Claimed Suspension Cutoff',
        deadlineText: 'Today 5:00 PM (Unverified)',
        consequence: 'Sender threatens immediate account freeze',
      },
    ],
    verificationSteps: [
      'Call the phone number printed on the back of your physical bank card directly.',
      'Do NOT reply to the sender email or dial numbers inside the notice.',
    ],
    actionPlan: [
      { id: 'act_w1', step: 'Verify account standing via official bank mobile app', priority: 'immediate', completed: true },
      { id: 'act_w2', step: 'Notify household co-owner via Relay Capsule', priority: 'soon', completed: false },
    ],
    redactionInfo: {
      localCharactersProcessed: 642,
      identifiersDetected: 5,
      identifiersRedacted: 5,
      redactedPayloadPreview:
        'Dear [PERSON_1], irregular activity on [BANK_ACCT_1] ([SSN_ID_1])... Contact [PERSON_2] at [PHONE_1] / [EMAIL_1]',
      tokenTypesUsed: ['PERSON', 'BANK_ACCT', 'SSN_ID', 'PHONE', 'EMAIL'],
      cloudConsentGranted: false,
    },
    inferenceHistory: [
      {
        stage: 'guard',
        source: 'LOCAL_DETERMINISTIC',
        timestamp: '2026-11-25T09:10:00.000Z',
      },
    ],
    handoverHistory: [
      {
        id: 'he_demo_2',
        timestamp: '2026-11-25T09:12:00.000Z',
        status: 'shared',
        actor: 'You (Demo Workspace)',
        note: 'Shared threat capsule with Trusted Advocate without exposing account number.',
      },
    ],
    isDemoData: true,
    createdAt: '2026-11-25T09:10:00.000Z',
    updatedAt: '2026-11-25T09:12:00.000Z',
  },
];

export const DEMO_HANDOVERS: HandoverRecord[] = [
  {
    id: 'handover_demo_outgoing_1',
    capsuleId: 'cap_demo_med_01',
    shareCode: 'AEGIS-7842-REL',
    senderUid: 'demo_local_user',
    senderLabel: 'You (Demo Owner)',
    recipientLabel: 'Jordan Vance (Trusted Financial Advocate)',
    recipientRole: 'Family Financial Reviewer',
    status: 'shared',
    sharedFields: {
      explanation: true,
      riskSignals: true,
      deadlines: true,
      actionItems: true,
      evidence: true,
      financialEstimates: true,
    },
    sharedPayload: {
      capsuleTitle: 'Promotional Medical Financing Agreement',
      documentType: 'Consumer Credit & Financing Contract',
      riskLevel: 'high_concern',
      riskScore: 78,
      explanation: DEMO_CAPSULES[0].plainLanguageExplanation,
      riskSignals: DEMO_CAPSULES[0].riskSignals.map((s) => ({
        label: s.label,
        severity: s.severity,
        description: s.description,
      })),
      deadlines: DEMO_CAPSULES[0].deadlines,
      actionItems: DEMO_CAPSULES[0].actionPlan.map((a) => ({
        id: a.id,
        step: a.step,
        priority: a.priority,
      })),
      evidence: DEMO_CAPSULES[0].evidenceSnippets,
      financialEstimates: {
        estimatedMonthlyPayment: DEMO_CAPSULES[0].financialImplications!.projection.estimatedMonthlyPayment,
        totalRepayment: DEMO_CAPSULES[0].financialImplications!.projection.totalRepayment,
        totalInterest: DEMO_CAPSULES[0].financialImplications!.projection.totalInterest,
        fiveYearCost: DEMO_CAPSULES[0].financialImplications!.projection.fiveYearCost,
      },
    },
    timeline: [
      {
        id: 'tl_1',
        timestamp: '2026-11-26T14:22:00.000Z',
        status: 'created',
        actor: 'You (Demo Owner)',
        note: 'Capsule packaged from Airlock sanitized review.',
      },
      {
        id: 'tl_2',
        timestamp: '2026-11-26T14:25:00.000Z',
        status: 'shared',
        actor: 'You (Demo Owner)',
        note: 'Transferred sanitized summary & 5-year cost projection to Jordan Vance. Raw contract & SSN/DOB excluded.',
      },
    ],
    allowClaimByAuthenticatedUser: true,
    isDemoData: true,
    createdAt: '2026-11-26T14:22:00.000Z',
    updatedAt: '2026-11-26T14:25:00.000Z',
  },
  {
    id: 'handover_demo_incoming_1',
    capsuleId: 'cap_demo_wire_02',
    shareCode: 'AEGIS-3109-IN',
    senderUid: 'demo_peer_sender',
    senderLabel: 'Aunt Maya (Demo Peer)',
    recipientUid: 'demo_local_user',
    recipientLabel: 'You (Trusted Advocate)',
    recipientRole: 'Designated Verification Contact',
    status: 'viewed',
    sharedFields: {
      explanation: true,
      riskSignals: true,
      deadlines: true,
      actionItems: true,
      evidence: true,
      financialEstimates: false,
    },
    sharedPayload: {
      capsuleTitle: 'Urgent Account Suspension & Wire Directive',
      documentType: 'Suspicious Compliance Alert',
      riskLevel: 'high_concern',
      riskScore: 91,
      explanation: DEMO_CAPSULES[1].plainLanguageExplanation,
      riskSignals: DEMO_CAPSULES[1].riskSignals.map((s) => ({
        label: s.label,
        severity: s.severity,
        description: s.description,
      })),
      deadlines: DEMO_CAPSULES[1].deadlines,
      actionItems: DEMO_CAPSULES[1].actionPlan.map((a) => ({
        id: a.id,
        step: a.step,
        priority: a.priority,
      })),
      evidence: DEMO_CAPSULES[1].evidenceSnippets,
    },
    timeline: [
      {
        id: 'tl_in_1',
        timestamp: '2026-11-26T10:00:00.000Z',
        status: 'created',
        actor: 'Aunt Maya',
        note: 'Created sanitized Decision Capsule from flagged email.',
      },
      {
        id: 'tl_in_2',
        timestamp: '2026-11-26T10:04:00.000Z',
        status: 'shared',
        actor: 'Aunt Maya',
        note: 'Invited you to verify whether the $1,850 wire notice is legitimate.',
      },
      {
        id: 'tl_in_3',
        timestamp: '2026-11-26T10:15:00.000Z',
        status: 'viewed',
        actor: 'You',
        note: 'Opened sanitized capsule preview.',
      },
    ],
    allowClaimByAuthenticatedUser: true,
    isDemoData: true,
    createdAt: '2026-11-26T10:00:00.000Z',
    updatedAt: '2026-11-26T10:15:00.000Z',
  },
];

export const DEMO_LEDGER_SEED: PrivacyLedgerEvent[] = [
  {
    id: 'led_seed_1',
    timestamp: '2026-11-26T14:20:00.000Z',
    operation: 'local_pii_scan',
    charactersProcessedLocally: 984,
    identifiersDetected: 6,
    identifiersRedacted: 6,
    redactedBytesApproved: 0,
    cloudBytesTransmitted: 0,
    cloudConsentGranted: false,
    inferenceSource: 'LOCAL_DETERMINISTIC',
    documentLabel: 'Promotional Medical Financing Agreement (Demo)',
    capsuleId: 'cap_demo_med_01',
    note: 'Baseline demonstration scan (all PII retained strictly on-device).',
  },
];
