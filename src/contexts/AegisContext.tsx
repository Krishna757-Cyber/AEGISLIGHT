import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  DecisionCapsule,
  HandoverRecord,
  HandoverSharedFields,
  HandoverStatus,
  InferenceSource,
  PrivacyLedgerEvent,
  RemoteConfigState,
} from '../types/aegis';
import {
  DEMO_CAPSULES,
  DEMO_HANDOVERS,
  DEMO_LEDGER_SEED,
} from '../data/demoData';
import {
  connectAnonymousSession,
  disconnectFirebaseSession,
  subscribeToAuth,
  type AuthSnapshot,
} from '../services/auth/authService';
import {
  DEFAULT_REMOTE_CONFIG,
  fetchAegisRemoteConfig,
} from '../services/remote-config/remoteConfigService';
import {
  appendLedgerEventToFirestore,
  loadCapsulesFromFirestore,
  loadHandoversFromFirestore,
  saveCapsuleToFirestore,
  saveHandoverToFirestore,
  updateHandoverInFirestore,
} from '../services/firestore/capsuleStore';
import {
  computeLedgerMetrics,
  type LedgerMetricsSummary,
} from '../features/privacy-ledger/ledgerStore';
import { getFirebaseServices } from '../services/firebase/config';

const CAPSULES_STORAGE_KEY = 'aegislight_capsules_v1';
const HANDOVERS_STORAGE_KEY = 'aegislight_handovers_v1';
const LEDGER_STORAGE_KEY = 'aegislight_ledger_v1';

export interface ToastNotice {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}

export interface PendingAirlockDraft {
  title: string;
  text: string;
  sourceReference: string;
  sourceChannel: DecisionCapsule['sourceChannel'];
}

interface AegisContextValue {
  authState: AuthSnapshot;
  connectAnonymous: () => Promise<void>;
  disconnectAuth: () => Promise<void>;
  remoteConfig: RemoteConfigState;
  refreshRemoteConfig: () => Promise<void>;
  firebaseConfigured: boolean;
  capsules: DecisionCapsule[];
  handovers: HandoverRecord[];
  ledgerEvents: PrivacyLedgerEvent[];
  ledgerMetrics: LedgerMetricsSummary;
  currentInferenceSource: InferenceSource;
  setCurrentInferenceSource: (src: InferenceSource) => void;
  pendingAirlockDraft: PendingAirlockDraft | null;
  setPendingAirlockDraft: (draft: PendingAirlockDraft | null) => void;
  addCapsule: (capsule: DecisionCapsule) => Promise<{ synced: boolean; reason?: string }>;
  toggleCapsuleAction: (capsuleId: string, actionId: string) => void;
  recordLedgerEvent: (event: Omit<PrivacyLedgerEvent, 'id' | 'timestamp'>) => void;
  createHandover: (params: {
    capsule: DecisionCapsule;
    recipientLabel: string;
    recipientRole: string;
    recipientEmail?: string;
    sharedFields: HandoverSharedFields;
  }) => Promise<HandoverRecord>;
  transitionHandover: (
    handoverId: string,
    nextStatus: HandoverStatus,
    actor: string,
    note: string,
    clarificationText?: string
  ) => Promise<void>;
  resetDemoWorkspace: () => void;
  toasts: ToastNotice[];
  pushToast: (toast: Omit<ToastNotice, 'id'>) => void;
  dismissToast: (id: string) => void;
  landingScrollProgress: number;
  setLandingScrollProgress: (val: number) => void;
  heroPreviewStage: 'auto' | 'shield' | 'dna' | 'capsule' | 'airlock';
  setHeroPreviewStage: (stage: 'auto' | 'shield' | 'dna' | 'capsule' | 'airlock') => void;
  shieldPulseTimestamp: number;
  triggerShieldPulse: () => void;
  landingAirlockApproved: boolean;
  setLandingAirlockApproved: (val: boolean) => void;
  airlockStageVisual: 'idle' | 'scanning' | 'redacted' | 'cloud_approved';
  setAirlockStageVisual: (
    stage: 'idle' | 'scanning' | 'redacted' | 'cloud_approved'
  ) => void;
  activeCapsuleLayerIdx: number;
  setActiveCapsuleLayerIdx: (idx: number) => void;
  capsuleExploded: boolean;
  setCapsuleExploded: (val: boolean) => void;
  focusedSystem: 'guard' | 'airlock' | 'relay' | null;
  setFocusedSystem: (sys: 'guard' | 'airlock' | 'relay' | null) => void;
}

const AegisContext = createContext<AegisContextValue | null>(null);

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSave<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export const AegisProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthSnapshot>({
    uid: 'local_offline_session',
    isAnonymous: true,
    isFirebaseAuthenticated: false,
    displayLabel: 'Local-Only Session',
    status: 'firebase_unconfigured',
  });
  const [remoteConfig, setRemoteConfig] = useState<RemoteConfigState>(DEFAULT_REMOTE_CONFIG);
  const [capsules, setCapsules] = useState<DecisionCapsule[]>(() =>
    safeLoad(CAPSULES_STORAGE_KEY, DEMO_CAPSULES)
  );
  const [handovers, setHandovers] = useState<HandoverRecord[]>(() =>
    safeLoad(HANDOVERS_STORAGE_KEY, DEMO_HANDOVERS)
  );
  const [ledgerEvents, setLedgerEvents] = useState<PrivacyLedgerEvent[]>(() =>
    safeLoad(LEDGER_STORAGE_KEY, DEMO_LEDGER_SEED)
  );
  const [currentInferenceSource, setCurrentInferenceSource] =
    useState<InferenceSource>('LOCAL_DETERMINISTIC');
  const [pendingAirlockDraft, setPendingAirlockDraft] = useState<PendingAirlockDraft | null>(
    null
  );
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [landingScrollProgress, setLandingScrollProgress] = useState(0);
  const [heroPreviewStage, setHeroPreviewStage] = useState<
    'auto' | 'shield' | 'dna' | 'capsule' | 'airlock'
  >('auto');
  const [shieldPulseTimestamp, setShieldPulseTimestamp] = useState(0);
  const [landingAirlockApproved, setLandingAirlockApproved] = useState(false);
  const [airlockStageVisual, setAirlockStageVisual] = useState<
    'idle' | 'scanning' | 'redacted' | 'cloud_approved'
  >('idle');
  const [activeCapsuleLayerIdx, setActiveCapsuleLayerIdx] = useState<number>(0);
  const [capsuleExploded, setCapsuleExploded] = useState<boolean>(true);
  const [focusedSystem, setFocusedSystem] = useState<'guard' | 'airlock' | 'relay' | null>(null);

  const triggerShieldPulse = useCallback(() => {
    setShieldPulseTimestamp(Date.now());
  }, []);

  const firebaseConfigured = getFirebaseServices().configured;

  const pushToast = useCallback((toast: Omit<ToastNotice, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const unsub = subscribeToAuth(async (snap) => {
      setAuthState(snap);
      if (snap.isFirebaseAuthenticated) {
        try {
          const [remoteCaps, remoteHands] = await Promise.all([
            loadCapsulesFromFirestore(snap.uid),
            loadHandoversFromFirestore(snap.uid),
          ]);
          if (remoteCaps.length > 0) {
            setCapsules((prev) => {
              const merged = new Map<string, DecisionCapsule>();
              for (const c of remoteCaps) merged.set(c.id, c);
              for (const c of prev) if (!merged.has(c.id)) merged.set(c.id, c);
              const list = Array.from(merged.values());
              safeSave(CAPSULES_STORAGE_KEY, list);
              return list;
            });
          }
          if (remoteHands.length > 0) {
            setHandovers((prev) => {
              const merged = new Map<string, HandoverRecord>();
              for (const h of remoteHands) merged.set(h.id, h);
              for (const h of prev) if (!merged.has(h.id)) merged.set(h.id, h);
              const list = Array.from(merged.values());
              safeSave(HANDOVERS_STORAGE_KEY, list);
              return list;
            });
          }
        } catch {
          // Firestore rules or indexes may require setup; keep local functional
        }
      }
    });
    return unsub;
  }, []);

  const refreshRemoteConfig = useCallback(async () => {
    const cfg = await fetchAegisRemoteConfig();
    setRemoteConfig(cfg);
  }, []);

  useEffect(() => {
    refreshRemoteConfig();
  }, [refreshRemoteConfig]);

  // Listen for Chrome Extension handoff query parameters or postMessage events
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const extText = params.get('aegisText');
    const extSource = params.get('aegisSource');
    if (extText) {
      setPendingAirlockDraft({
        title: params.get('aegisTitle') || 'Captured Browser Selection',
        text: extText,
        sourceReference: extSource || 'Chrome Extension Capture',
        sourceChannel: 'chrome_extension',
      });
    }
  }, []);

  const connectAnonymous = useCallback(async () => {
    try {
      const snap = await connectAnonymousSession();
      setAuthState(snap);
      if (snap.isFirebaseAuthenticated) {
        pushToast({
          title: 'Firebase Session Connected',
          description: `Authenticated as ${snap.displayLabel}`,
          tone: 'success',
        });
      } else {
        pushToast({
          title: 'Firebase Configuration Required',
          description: snap.errorMessage,
          tone: 'warning',
        });
      }
    } catch (err) {
      pushToast({
        title: 'Authentication Error',
        description: err instanceof Error ? err.message : 'Unable to connect anonymous session.',
        tone: 'danger',
      });
    }
  }, [pushToast]);

  const disconnectAuth = useCallback(async () => {
    await disconnectFirebaseSession();
    pushToast({
      title: 'Signed Out',
      description: 'Cloud sync paused; local Protection Vault remains available.',
      tone: 'info',
    });
  }, [pushToast]);

  const recordLedgerEvent = useCallback(
    (event: Omit<PrivacyLedgerEvent, 'id' | 'timestamp'>) => {
      const fullEvent: PrivacyLedgerEvent = {
        ...event,
        id: `led_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
      };
      setCurrentInferenceSource(fullEvent.inferenceSource);
      setLedgerEvents((prev) => {
        const next = [fullEvent, ...prev].slice(0, 200);
        safeSave(LEDGER_STORAGE_KEY, next);
        return next;
      });
      if (authState.isFirebaseAuthenticated) {
        appendLedgerEventToFirestore(authState.uid, fullEvent).catch(() => {});
      }
    },
    [authState.isFirebaseAuthenticated, authState.uid]
  );

  const addCapsule = useCallback(
    async (capsule: DecisionCapsule) => {
      const owned: DecisionCapsule = {
        ...capsule,
        ownerUid: authState.uid,
      };
      setCapsules((prev) => {
        const next = [owned, ...prev];
        safeSave(CAPSULES_STORAGE_KEY, next);
        return next;
      });
      recordLedgerEvent({
        operation: 'capsule_created',
        charactersProcessedLocally: owned.redactionInfo.localCharactersProcessed,
        identifiersDetected: owned.redactionInfo.identifiersDetected,
        identifiersRedacted: owned.redactionInfo.identifiersRedacted,
        redactedBytesApproved: owned.redactionInfo.cloudConsentGranted
          ? new TextEncoder().encode(owned.redactionInfo.redactedPayloadPreview).length
          : 0,
        cloudBytesTransmitted: 0,
        cloudConsentGranted: owned.redactionInfo.cloudConsentGranted,
        inferenceSource:
          owned.inferenceHistory[owned.inferenceHistory.length - 1]?.source ??
          'LOCAL_DETERMINISTIC',
        documentLabel: owned.title,
        capsuleId: owned.id,
        note: 'Decision Capsule stored without raw text or PII mappings.',
      });

      try {
        return await saveCapsuleToFirestore(owned, authState.uid);
      } catch (err) {
        return {
          synced: false,
          reason: err instanceof Error ? err.message : 'Firestore write failed.',
        };
      }
    },
    [authState.uid, recordLedgerEvent]
  );

  const toggleCapsuleAction = useCallback((capsuleId: string, actionId: string) => {
    setCapsules((prev) => {
      const next = prev.map((cap) => {
        if (cap.id !== capsuleId) return cap;
        return {
          ...cap,
          updatedAt: new Date().toISOString(),
          actionPlan: cap.actionPlan.map((act) =>
            act.id === actionId ? { ...act, completed: !act.completed } : act
          ),
        };
      });
      safeSave(CAPSULES_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const createHandover = useCallback(
    async (params: {
      capsule: DecisionCapsule;
      recipientLabel: string;
      recipientRole: string;
      recipientEmail?: string;
      sharedFields: HandoverSharedFields;
    }): Promise<HandoverRecord> => {
      const now = new Date().toISOString();
      const id = `ho_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const shareCode = `AEGIS-${Math.floor(1000 + Math.random() * 9000)}-${Math.random()
        .toString(36)
        .slice(2, 4)
        .toUpperCase()}`;

      const { capsule, sharedFields } = params;
      const sharedPayload: HandoverRecord['sharedPayload'] = {
        capsuleTitle: capsule.title,
        documentType: capsule.documentType,
        riskLevel: capsule.riskLevel,
        riskScore: capsule.riskScore,
        ...(sharedFields.explanation ? { explanation: capsule.plainLanguageExplanation } : {}),
        ...(sharedFields.riskSignals
          ? {
              riskSignals: capsule.riskSignals.map((s) => ({
                label: s.label,
                severity: s.severity,
                description: s.description,
              })),
            }
          : {}),
        ...(sharedFields.deadlines ? { deadlines: capsule.deadlines } : {}),
        ...(sharedFields.actionItems
          ? {
              actionItems: capsule.actionPlan.map((a) => ({
                id: a.id,
                step: a.step,
                priority: a.priority,
              })),
            }
          : {}),
        ...(sharedFields.evidence ? { evidence: capsule.evidenceSnippets } : {}),
        ...(sharedFields.financialEstimates && capsule.financialImplications
          ? {
              financialEstimates: {
                estimatedMonthlyPayment:
                  capsule.financialImplications.projection.estimatedMonthlyPayment,
                totalRepayment: capsule.financialImplications.projection.totalRepayment,
                totalInterest: capsule.financialImplications.projection.totalInterest,
                fiveYearCost: capsule.financialImplications.projection.fiveYearCost,
              },
            }
          : {}),
      };

      const record: HandoverRecord = {
        id,
        capsuleId: capsule.id,
        shareCode,
        senderUid: authState.uid,
        senderLabel: authState.displayLabel,
        recipientLabel: params.recipientLabel.trim(),
        recipientRole: params.recipientRole.trim() || 'Trusted Contact',
        recipientEmail: params.recipientEmail?.trim() || undefined,
        status: 'shared',
        sharedFields,
        sharedPayload,
        timeline: [
          {
            id: `he_${Date.now()}_1`,
            timestamp: now,
            status: 'created',
            actor: authState.displayLabel,
            note: 'Handover bundle compiled with selective field masking.',
          },
          {
            id: `he_${Date.now()}_2`,
            timestamp: now,
            status: 'shared',
            actor: authState.displayLabel,
            note: `Shared approved Capsule view with ${params.recipientLabel.trim()}. Raw text excluded.`,
          },
        ],
        allowClaimByAuthenticatedUser: true,
        isDemoData: false,
        createdAt: now,
        updatedAt: now,
      };

      setHandovers((prev) => {
        const next = [record, ...prev];
        safeSave(HANDOVERS_STORAGE_KEY, next);
        return next;
      });

      setCapsules((prev) => {
        const next = prev.map((c) =>
          c.id === capsule.id
            ? {
                ...c,
                updatedAt: now,
                handoverHistory: [...c.handoverHistory, record.timeline[1]],
              }
            : c
        );
        safeSave(CAPSULES_STORAGE_KEY, next);
        return next;
      });

      recordLedgerEvent({
        operation: 'relay_handover_created',
        charactersProcessedLocally: 0,
        identifiersDetected: 0,
        identifiersRedacted: 0,
        redactedBytesApproved: 0,
        cloudBytesTransmitted: 0,
        cloudConsentGranted: false,
        inferenceSource: 'LOCAL_DETERMINISTIC',
        documentLabel: capsule.title,
        capsuleId: capsule.id,
        note: `Created Relay handover ${shareCode} (approved Capsule fields only).`,
      });

      await saveHandoverToFirestore(record).catch(() => {});
      pushToast({
        title: 'Relay Handover Created',
        description: `Share code ${shareCode} ready for ${record.recipientLabel}.`,
        tone: 'success',
      });
      return record;
    },
    [authState.displayLabel, authState.uid, pushToast, recordLedgerEvent]
  );

  const transitionHandover = useCallback(
    async (
      handoverId: string,
      nextStatus: HandoverStatus,
      actor: string,
      note: string,
      clarificationText?: string
    ) => {
      const now = new Date().toISOString();
      let updatedRecord: HandoverRecord | null = null;

      setHandovers((prev) => {
        const next = prev.map((h) => {
          if (h.id !== handoverId) return h;
          const event = {
            id: `he_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            timestamp: now,
            status: nextStatus,
            actor,
            note,
          };
          updatedRecord = {
            ...h,
            status: nextStatus,
            recipientUid:
              nextStatus === 'accepted' ? authState.uid : h.recipientUid,
            clarificationQuestion:
              nextStatus === 'clarification_requested'
                ? clarificationText || note
                : h.clarificationQuestion,
            clarificationAnswer:
              nextStatus === 'shared' && clarificationText
                ? clarificationText
                : h.clarificationAnswer,
            timeline: [...h.timeline, event],
            updatedAt: now,
          };
          return updatedRecord;
        });
        safeSave(HANDOVERS_STORAGE_KEY, next);
        return next;
      });

      if (updatedRecord) {
        await updateHandoverInFirestore(updatedRecord).catch(() => {});
      }

      pushToast({
        title: `Relay Updated: ${nextStatus.replace('_', ' ')}`,
        description: note,
        tone: nextStatus === 'returned' ? 'warning' : 'success',
      });
    },
    [authState.uid, pushToast]
  );

  const resetDemoWorkspace = useCallback(() => {
    setCapsules(DEMO_CAPSULES);
    setHandovers(DEMO_HANDOVERS);
    setLedgerEvents(DEMO_LEDGER_SEED);
    safeSave(CAPSULES_STORAGE_KEY, DEMO_CAPSULES);
    safeSave(HANDOVERS_STORAGE_KEY, DEMO_HANDOVERS);
    safeSave(LEDGER_STORAGE_KEY, DEMO_LEDGER_SEED);
    pushToast({
      title: 'Workspace Reset',
      description: 'Restored demonstration Decision Capsules, Relay handovers, and Ledger seed.',
      tone: 'info',
    });
  }, [pushToast]);

  const ledgerMetrics = useMemo(() => computeLedgerMetrics(ledgerEvents), [ledgerEvents]);

  return (
    <AegisContext.Provider
      value={{
        authState,
        connectAnonymous,
        disconnectAuth,
        remoteConfig,
        refreshRemoteConfig,
        firebaseConfigured,
        capsules,
        handovers,
        ledgerEvents,
        ledgerMetrics,
        currentInferenceSource,
        setCurrentInferenceSource,
        pendingAirlockDraft,
        setPendingAirlockDraft,
        addCapsule,
        toggleCapsuleAction,
        recordLedgerEvent,
        createHandover,
        transitionHandover,
        resetDemoWorkspace,
        toasts,
        pushToast,
        dismissToast,
        landingScrollProgress,
        setLandingScrollProgress,
        heroPreviewStage,
        setHeroPreviewStage,
        shieldPulseTimestamp,
        triggerShieldPulse,
        landingAirlockApproved,
        setLandingAirlockApproved,
        airlockStageVisual,
        setAirlockStageVisual,
        activeCapsuleLayerIdx,
        setActiveCapsuleLayerIdx,
        capsuleExploded,
        setCapsuleExploded,
        focusedSystem,
        setFocusedSystem,
      }}
    >
      {children}
    </AegisContext.Provider>
  );
};

export function useAegis(): AegisContextValue {
  const ctx = useContext(AegisContext);
  if (!ctx) throw new Error('useAegis must be used inside AegisProvider');
  return ctx;
}
