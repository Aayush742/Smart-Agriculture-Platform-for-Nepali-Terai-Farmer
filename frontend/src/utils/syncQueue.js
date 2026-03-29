// Offline sync queue for write requests (POST/PUT/PATCH/DELETE).
// Storage: IndexedDB (preferred) with localStorage fallback.

const DB_NAME = 'agri_sync';
const DB_VERSION = 1;
const STORE = 'queue';
const LS_KEY = 'agri_sync_queue_fallback';

const openDb = () =>
  new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return resolve(null);
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const tx = (db, mode) => db.transaction(STORE, mode).objectStore(STORE);

const fallbackLoad = () => {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const fallbackSave = (items) => {
  localStorage.setItem(LS_KEY, JSON.stringify(items));
};

export async function enqueue(request) {
  const item = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
    createdAt: Date.now(),
    ...request,
  };

  const db = await openDb();
  if (!db) {
    const items = fallbackLoad();
    items.push(item);
    fallbackSave(items);
    return item;
  }

  await new Promise((resolve, reject) => {
    const store = tx(db, 'readwrite');
    const req = store.add(item);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });

  return item;
}

export async function peekAll() {
  const db = await openDb();
  if (!db) return fallbackLoad().sort((a, b) => a.createdAt - b.createdAt);

  const items = await new Promise((resolve, reject) => {
    const store = tx(db, 'readonly');
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });

  return items.sort((a, b) => a.createdAt - b.createdAt);
}

export async function remove(id) {
  const db = await openDb();
  if (!db) {
    const items = fallbackLoad().filter((x) => x.id !== id);
    fallbackSave(items);
    return;
  }

  await new Promise((resolve, reject) => {
    const store = tx(db, 'readwrite');
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function clearAll() {
  const db = await openDb();
  if (!db) {
    fallbackSave([]);
    return;
  }

  await new Promise((resolve, reject) => {
    const store = tx(db, 'readwrite');
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function flush({ api, onItemSuccess, onItemError } = {}) {
  if (!api) throw new Error('flush requires an axios api instance');
  const items = await peekAll();
  const results = { attempted: items.length, succeeded: 0, failed: 0 };

  for (const item of items) {
    try {
      const method = (item.method || 'POST').toLowerCase();
      await api.request({
        method,
        url: item.url,
        data: item.body,
        headers: item.headers,
      });
      await remove(item.id);
      results.succeeded += 1;
      onItemSuccess?.(item);
    } catch (err) {
      results.failed += 1;
      onItemError?.(item, err);
      // Stop on first failure to preserve order.
      break;
    }
  }

  return results;
}

