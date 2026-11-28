import {
  onAuthStateChanged,
  signInAnonymously,
  signOut,
  type User,
} from 'firebase/auth';
import { getFirebaseServices } from '../firebase/config';

export interface AuthSnapshot {
  uid: string;
  isAnonymous: boolean;
  isFirebaseAuthenticated: boolean;
  displayLabel: string;
  status: 'authenticated' | 'signed_out' | 'firebase_unconfigured' | 'error';
  errorMessage?: string;
}

const LOCAL_GUEST_UID = 'local_offline_session';

export function subscribeToAuth(callback: (snapshot: AuthSnapshot) => void): () => void {
  const services = getFirebaseServices();
  if (!services.configured || !services.auth) {
    callback({
      uid: LOCAL_GUEST_UID,
      isAnonymous: true,
      isFirebaseAuthenticated: false,
      displayLabel: 'Local-Only Session (Firebase Setup Optional)',
      status: 'firebase_unconfigured',
    });
    return () => {};
  }

  return onAuthStateChanged(
    services.auth,
    (user: User | null) => {
      if (user) {
        callback({
          uid: user.uid,
          isAnonymous: user.isAnonymous,
          isFirebaseAuthenticated: true,
          displayLabel: user.email || `Anonymous Guard (${user.uid.slice(0, 6)})`,
          status: 'authenticated',
        });
      } else {
        callback({
          uid: LOCAL_GUEST_UID,
          isAnonymous: true,
          isFirebaseAuthenticated: false,
          displayLabel: 'Signed Out (Local Vault Active)',
          status: 'signed_out',
        });
      }
    },
    (err) => {
      callback({
        uid: LOCAL_GUEST_UID,
        isAnonymous: true,
        isFirebaseAuthenticated: false,
        displayLabel: 'Auth Unavailable',
        status: 'error',
        errorMessage: err.message,
      });
    }
  );
}

export async function connectAnonymousSession(): Promise<AuthSnapshot> {
  const services = getFirebaseServices();
  if (!services.configured || !services.auth) {
    return {
      uid: LOCAL_GUEST_UID,
      isAnonymous: true,
      isFirebaseAuthenticated: false,
      displayLabel: 'Firebase Not Configured',
      status: 'firebase_unconfigured',
      errorMessage: 'Configure Firebase credentials in Settings or .env to enable cloud auth.',
    };
  }

  const cred = await signInAnonymously(services.auth);
  return {
    uid: cred.user.uid,
    isAnonymous: cred.user.isAnonymous,
    isFirebaseAuthenticated: true,
    displayLabel: `Anonymous Guard (${cred.user.uid.slice(0, 6)})`,
    status: 'authenticated',
  };
}

export async function disconnectFirebaseSession(): Promise<void> {
  const services = getFirebaseServices();
  if (services.configured && services.auth) {
    await signOut(services.auth);
  }
}
