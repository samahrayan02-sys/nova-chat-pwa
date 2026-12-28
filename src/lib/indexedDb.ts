import type { ChatSession, ComposerDraft, QueuedMessage } from '../types';

const DB_NAME = 'nova_chat_db';
const DB_VERSION = 1;
const STORE_SESSIONS = 'sessions';
const STORE_DRAFTS = 'drafts';
const STORE_QUEUE = 'queue';
const STORE_KV = 'kv';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
          db.createObjectStore(STORE_SESSIONS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
          db.createObjectStore(STORE_DRAFTS, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_QUEUE)) {
          db.createObjectStore(STORE_QUEUE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV, { keyPath: 'key' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

async function idbGetAll<T>(storeName: string): Promise<T[] | null> {
  const db = await openDatabase();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbReplaceAll<T>(storeName: string, items: T[]): Promise<void> {
  const db = await openDatabase();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbGetByKey<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openDatabase();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPutItem<T>(storeName: string, item: T): Promise<void> {
  const db = await openDatabase();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDeleteByKey(storeName: string, key: string): Promise<void> {
  const db = await openDatabase();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function idbLoadSessions(): Promise<ChatSession[] | null> {
  const rows = await idbGetAll<ChatSession>(STORE_SESSIONS);
  if (!rows) return null;
  return rows.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export async function idbSaveSessions(sessions: ChatSession[]): Promise<void> {
  await idbReplaceAll(STORE_SESSIONS, sessions.slice(0, 150));
}

export async function idbLoadAllDrafts(): Promise<Record<string, ComposerDraft> | null> {
  const rows = await idbGetAll<ComposerDraft>(STORE_DRAFTS);
  if (!rows) return null;
  const map: Record<string, ComposerDraft> = {};
  for (const row of rows) {
    if (row?.key) map[row.key] = row;
  }
  return map;
}

export async function idbSaveDraft(draft: ComposerDraft): Promise<void> {
  if (!draft.text.trim() && !draft.attachment) {
    await idbDeleteByKey(STORE_DRAFTS, draft.key);
    return;
  }
  await idbPutItem(STORE_DRAFTS, draft);
}

export async function idbDeleteDraft(key: string): Promise<void> {
  await idbDeleteByKey(STORE_DRAFTS, key);
}

export async function idbLoadQueue(): Promise<QueuedMessage[] | null> {
  const rows = await idbGetAll<QueuedMessage>(STORE_QUEUE);
  if (!rows) return null;
  return rows.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}

export async function idbSaveQueue(items: QueuedMessage[]): Promise<void> {
  await idbReplaceAll(STORE_QUEUE, items);
}

export async function idbSetKV<T>(key: string, value: T): Promise<void> {
  await idbPutItem(STORE_KV, { key, value, updatedAt: Date.now() });
}

export async function idbGetKV<T>(key: string): Promise<T | null> {
  const row = await idbGetByKey<{ key: string; value: T }>(STORE_KV, key);
  return row ? row.value : null;
}
