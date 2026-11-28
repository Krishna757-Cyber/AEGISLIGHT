import { initializeApp, getApps, deleteApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getRemoteConfig, type RemoteConfig } from 'firebase/remote-config';
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from 'firebase/app-check';
import { getAI, GoogleAIBackend, type AI } from 'firebase/ai';
import type { FirebaseRuntimeConfig } from '../../types/aegis';

const RUNTIME_CONFIG_STORAGE_KEY = 'aegislight_firebase_runtime_config_v1';

export interface FirebaseServiceBundle {
  configured: boolean;
  app: FirebaseApp | null;
  auth: Auth | null;
  db: Firestore | null;
  remoteConfig: RemoteConfig | null;
  appCheck: AppCheck | null;
  ai: AI | null;
  activeConfig: FirebaseRuntimeConfig | null;
  initError: string | null;
}

let cachedBundle: FirebaseServiceBundle | null = null;

export function getEnvFirebaseConfig(): FirebaseRuntimeConfig | null {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const apiKey = env.VITE_FIREBASE_API_KEY?.trim() || '';
  const projectId = env.VITE_FIREBASE_PROJECT_ID?.trim() || '';
  const appId = env.VITE_FIREBASE_APP_ID?.trim() || '';

  if (!apiKey || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || `${projectId}.firebasestorage.app`,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
    appId,
    measurementId: env.VITE_FIREBASE_MEASUREMENT_ID?.trim() || undefined,
    recaptchaSiteKey: env.VITE_FIREBASE_RECAPTCHA_SITE_KEY?.trim() || undefined,
  };
}

export function getStoredRuntimeFirebaseConfig(): FirebaseRuntimeConfig | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(RUNTIME_CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FirebaseRuntimeConfig>;
    if (!parsed.apiKey || !parsed.projectId || !parsed.appId) return null;
    return {
      apiKey: parsed.apiKey.trim(),
      authDomain: parsed.authDomain?.trim() || `${parsed.projectId.trim()}.firebaseapp.com`,
      projectId: parsed.projectId.trim(),
      storageBucket: parsed.storageBucket?.trim() || `${parsed.projectId.trim()}.firebasestorage.app`,
      messagingSenderId: parsed.messagingSenderId?.trim() || '',
      appId: parsed.appId.trim(),
      measurementId: parsed.measurementId?.trim() || undefined,
      recaptchaSiteKey: parsed.recaptchaSiteKey?.trim() || undefined,
    };
  } catch {
    return null;
  }
}

export function saveRuntimeFirebaseConfig(config: FirebaseRuntimeConfig): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(RUNTIME_CONFIG_STORAGE_KEY, JSON.stringify(config));
  }
  cachedBundle = null;
}

export function clearRuntimeFirebaseConfig(): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(RUNTIME_CONFIG_STORAGE_KEY);
  }
  cachedBundle = null;
}

export function getActiveFirebaseConfig(): FirebaseRuntimeConfig | null {
  return getStoredRuntimeFirebaseConfig() ?? getEnvFirebaseConfig();
}

export function getFirebaseServices(): FirebaseServiceBundle {
  if (cachedBundle) return cachedBundle;

  const config = getActiveFirebaseConfig();
  if (!config) {
    cachedBundle = {
      configured: false,
      app: null,
      auth: null,
      db: null,
      remoteConfig: null,
      appCheck: null,
      ai: null,
      activeConfig: null,
      initError: null,
    };
    return cachedBundle;
  }

  try {
    const existing = getApps();
    const app =
      existing.length > 0
        ? existing[0]
        : initializeApp({
            apiKey: config.apiKey,
            authDomain: config.authDomain,
            projectId: config.projectId,
            storageBucket: config.storageBucket,
            messagingSenderId: config.messagingSenderId,
            appId: config.appId,
            ...(config.measurementId ? { measurementId: config.measurementId } : {}),
          });

    let appCheck: AppCheck | null = null;
    if (typeof window !== 'undefined' && config.recaptchaSiteKey) {
      try {
        appCheck = initializeAppCheck(app, {
          provider: new ReCaptchaV3Provider(config.recaptchaSiteKey),
          isTokenAutoRefreshEnabled: true,
        });
      } catch {
        // App Check may already be initialized or fail in non-browser/restricted contexts
      }
    }

    const auth = getAuth(app);
    const db = getFirestore(app);
    let remoteConfig: RemoteConfig | null = null;
    if (typeof window !== 'undefined') {
      try {
        remoteConfig = getRemoteConfig(app);
      } catch {
        remoteConfig = null;
      }
    }
    const ai = getAI(app, { backend: new GoogleAIBackend() });

    cachedBundle = {
      configured: true,
      app,
      auth,
      db,
      remoteConfig,
      appCheck,
      ai,
      activeConfig: config,
      initError: null,
    };
  } catch (err) {
    cachedBundle = {
      configured: false,
      app: null,
      auth: null,
      db: null,
      remoteConfig: null,
      appCheck: null,
      ai: null,
      activeConfig: config,
      initError: err instanceof Error ? err.message : 'Failed to initialize Firebase SDK.',
    };
  }

  return cachedBundle;
}

export async function reinitializeFirebaseServices(): Promise<FirebaseServiceBundle> {
  const existing = getApps();
  for (const app of existing) {
    try {
      await deleteApp(app);
    } catch {
      // Ignore cleanup errors
    }
  }
  cachedBundle = null;
  return getFirebaseServices();
}
