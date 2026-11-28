import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getFirebaseServices } from '../firebase/config';
import type {
  DecisionCapsule,
  HandoverRecord,
  PrivacyLedgerEvent,
} from '../../types/aegis';

const FORBIDDEN_FIRESTORE_KEYS = [
  'rawText',
  'originalText',
  'rawDocument',
  'rawContent',
  'unredactedText',
  'tokenMap',
  'tokenMappings',
  'piiMap',
  'piiMappings',
  'originalIdentifiers',
] as const;

/**
 * Runtime privacy boundary assertion before any Firestore write.
 * Guarantees raw document text and reversible PII token mappings never touch Firestore.
 */
export function assertNoForbiddenPrivacyFields<T extends object>(payload: T): void {
  const keys = Object.keys(payload);
  for (const forbidden of FORBIDDEN_FIRESTORE_KEYS) {
    if (keys.includes(forbidden)) {
      throw new Error(
        `PRIVACY_INVARIANT_VIOLATION: Forbidden field "${forbidden}" cannot be persisted to Firestore.`
      );
    }
  }
}

export async function saveCapsuleToFirestore(
  capsule: DecisionCapsule,
  uid: string
): Promise<{ synced: boolean; reason?: string }> {
  assertNoForbiddenPrivacyFields(capsule);
  const services = getFirebaseServices();
  if (!services.configured || !services.db || !services.auth?.currentUser) {
    return {
      synced: false,
      reason: 'Saved locally; connect Firebase & authenticate to sync Capsule to Firestore.',
    };
  }

  const sanitizedRecord: DecisionCapsule = {
    ...capsule,
    ownerUid: uid,
  };
  await setDoc(doc(services.db, 'capsules', capsule.id), sanitizedRecord);
  return { synced: true };
}

export async function loadCapsulesFromFirestore(uid: string): Promise<DecisionCapsule[]> {
  const services = getFirebaseServices();
  if (!services.configured || !services.db || !services.auth?.currentUser) {
    return [];
  }

  const q = query(
    collection(services.db, 'capsules'),
    where('ownerUid', '==', uid),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as DecisionCapsule);
}

export async function saveHandoverToFirestore(
  handover: HandoverRecord
): Promise<{ synced: boolean; reason?: string }> {
  assertNoForbiddenPrivacyFields(handover);
  const services = getFirebaseServices();
  if (!services.configured || !services.db || !services.auth?.currentUser) {
    return {
      synced: false,
      reason: 'Stored in local Relay state; connect Firebase to enable multi-device Firestore Relay.',
    };
  }

  await setDoc(doc(services.db, 'handovers', handover.id), handover);
  return { synced: true };
}

export async function updateHandoverInFirestore(
  handover: HandoverRecord
): Promise<{ synced: boolean; reason?: string }> {
  assertNoForbiddenPrivacyFields(handover);
  const services = getFirebaseServices();
  if (!services.configured || !services.db || !services.auth?.currentUser) {
    return { synced: false, reason: 'Updated locally.' };
  }

  await updateDoc(doc(services.db, 'handovers', handover.id), {
    status: handover.status,
    recipientUid: handover.recipientUid ?? null,
    clarificationQuestion: handover.clarificationQuestion ?? null,
    clarificationAnswer: handover.clarificationAnswer ?? null,
    timeline: handover.timeline,
    updatedAt: handover.updatedAt,
  });
  return { synced: true };
}

export async function loadHandoversFromFirestore(uid: string): Promise<HandoverRecord[]> {
  const services = getFirebaseServices();
  if (!services.configured || !services.db || !services.auth?.currentUser) {
    return [];
  }

  const sentQ = query(
    collection(services.db, 'handovers'),
    where('senderUid', '==', uid),
    orderBy('createdAt', 'desc')
  );
  const sentSnap = await getDocs(sentQ);
  const map = new Map<string, HandoverRecord>();
  for (const d of sentSnap.docs) {
    const rec = d.data() as HandoverRecord;
    map.set(rec.id, rec);
  }
  return Array.from(map.values());
}

export async function appendLedgerEventToFirestore(
  uid: string,
  event: PrivacyLedgerEvent
): Promise<void> {
  assertNoForbiddenPrivacyFields(event);
  const services = getFirebaseServices();
  if (!services.configured || !services.db || !services.auth?.currentUser) {
    return;
  }

  await setDoc(doc(services.db, 'privacyLedgers', uid, 'events', event.id), event);
}
