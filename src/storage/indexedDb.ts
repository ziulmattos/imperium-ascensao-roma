const DB_NAME = 'imperium_ascensao_roma_v1';
const DB_VERSION = 1;
export const SAVES_STORE = 'saves';
export const SETTINGS_STORE = 'settings';

let dbPromise: Promise<IDBDatabase> | null = null;

export function openImperiumDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SAVES_STORE)) {
        db.createObjectStore(SAVES_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Falha ao abrir IndexedDB.'));
    };
  });

  return dbPromise;
}

export function resetDBCacheForTests(): void {
  dbPromise = null;
}
