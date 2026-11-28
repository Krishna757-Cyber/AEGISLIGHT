/**
 * Strictly local token-mapping vault backed by IndexedDB with in-memory fallback.
 * Privacy invariant: Token mappings and raw text MUST NEVER be written to Firestore.
 */

const DB_NAME = 'aegislight_local_vault';
const DB_VERSION = 1;
const STORE_NAME = 'token_mappings';

const memoryFallback = new Map<string, Record<string, string>>();

function openVaultDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveLocalTokenMapping(
  capsuleId: string,
  tokenMappings: Record<string, string>
): Promise<void> {
  memoryFallback.set(capsuleId, { ...tokenMappings });
  const db = await openVaultDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(
        {
          mappings: tokenMappings,
          updatedAt: new Date().toISOString(),
        },
        capsuleId
      );
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function getLocalTokenMapping(
  capsuleId: string
): Promise<Record<string, string> | null> {
  const mem = memoryFallback.get(capsuleId);
  if (mem) return mem;

  const db = await openVaultDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(capsuleId);
      req.onsuccess = () => {
        db.close();
        const rec = req.result as { mappings?: Record<string, string> } | undefined;
        resolve(rec?.mappings ?? null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function clearAllLocalTokenMappings(): Promise<void> {
  memoryFallback.clear();
  const db = await openVaultDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
