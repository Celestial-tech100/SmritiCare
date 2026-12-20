// Unified Database Layer: Backend File DB (/api/db) + IndexedDB ('SmritiCareDB') + LocalStorage mirror
// Stores structured records for users/profiles, patient progress/reports, clinical guidance, fee invoices, and consultations.

const DB_NAME = 'SmritiCareDB';
const DB_VERSION = 2;
const STORES = ['users', 'patientProgress', 'guidance', 'invoices', 'consultations'];

const STORAGE_KEYS = {
  users: 'smriticare_users_v4',
  patientProgress: 'smriticare_patient_progress_v1',
  guidance: 'smriticare_guidance_v1',
  invoices: 'smriticare_invoices_v1',
  consultations: 'smriticare_consultations_v1'
};

let serverDbStatus = 'checking'; // 'checking' | 'connected' | 'local_only'
let serverDbEngine = 'local'; // 'mongodb' | 'file' | 'local'
let hydrationPromise = null;

function getApiBaseCandidates() {
  const candidates = [''];
  const otpUrl = import.meta.env.VITE_OTP_API_URL;
  if (otpUrl) {
    try {
      const origin = new URL(otpUrl).origin;
      if (origin && typeof window !== 'undefined' && origin !== window.location.origin) {
        candidates.push(origin);
      }
    } catch {
      // Ignore malformed VITE_OTP_API_URL
    }
  }
  return candidates;
}

async function requestDbApi(path, options = {}) {
  for (const base of getApiBaseCandidates()) {
    try {
      const resp = await fetch(`${base}${path}`, {
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options
      });
      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) continue;
      const data = await resp.json().catch(() => null);
      if (resp.ok && data?.ok) {
        serverDbStatus = 'connected';
        if (data.engine === 'mongodb' || data.engine === 'file') {
          serverDbEngine = data.engine;
        }
        return data;
      }
    } catch {
      // Try next candidate or fall back to local IndexedDB/localStorage
    }
  }
  return null;
}

function openIndexedDB() {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      resolve(null);
      return;
    }
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        STORES.forEach((storeName) => {
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath: 'id' });
          }
        });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readAllFromIndexedDBStore(db, storeName) {
  return new Promise((resolve) => {
    try {
      if (!db.objectStoreNames.contains(storeName)) {
        resolve([]);
        return;
      }
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

/** Mirror a collection array into IndexedDB asynchronously. */
export async function syncStoreToIndexedDB(storeName, items) {
  const db = await openIndexedDB();
  if (!db || !STORES.includes(storeName)) return;
  try {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    items.forEach((item) => {
      if (item && item.id) {
        store.put(item);
      }
    });
  } catch {
    // Graceful fallback to localStorage mirror
  }
}

/** Push a full collection update to the persistent backend database asynchronously. */
export async function pushCollectionToBackend(storeName, data) {
  if (!STORES.includes(storeName)) return false;
  const res = await requestDbApi(`/api/db/collection/${encodeURIComponent(storeName)}`, {
    method: 'PUT',
    keepalive: true,
    body: JSON.stringify({ data })
  });
  return Boolean(res?.ok);
}

/** Push an atomic single-patient progress update to the backend database asynchronously. */
export async function pushPatientProgressToBackend(patientId, progressData) {
  if (!patientId || !progressData) return false;
  const res = await requestDbApi(`/api/db/progress/${encodeURIComponent(patientId)}`, {
    method: 'PATCH',
    keepalive: true,
    body: JSON.stringify({ data: progressData })
  });
  return Boolean(res?.ok);
}

export function readLocalJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeLocalJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function applyCollectionsToLocalAndIndexedDB(cols) {
  if (Array.isArray(cols.users) && cols.users.length > 0) {
    writeLocalJSON(STORAGE_KEYS.users, cols.users);
    syncStoreToIndexedDB('users', cols.users);
  }
  if (cols.patientProgress && typeof cols.patientProgress === 'object' && Object.keys(cols.patientProgress).length > 0) {
    writeLocalJSON(STORAGE_KEYS.patientProgress, cols.patientProgress);
    const rows = Object.entries(cols.patientProgress).map(([pid, data]) => ({ id: pid, ...data }));
    syncStoreToIndexedDB('patientProgress', rows);
  }
  if (Array.isArray(cols.guidance)) {
    writeLocalJSON(STORAGE_KEYS.guidance, cols.guidance);
    syncStoreToIndexedDB('guidance', cols.guidance);
  }
  if (Array.isArray(cols.invoices) && cols.invoices.length > 0) {
    writeLocalJSON(STORAGE_KEYS.invoices, cols.invoices);
    syncStoreToIndexedDB('invoices', cols.invoices);
  }
  if (Array.isArray(cols.consultations) && cols.consultations.length > 0) {
    writeLocalJSON(STORAGE_KEYS.consultations, cols.consultations);
    syncStoreToIndexedDB('consultations', cols.consultations);
  }
}

/**
 * Hydrate localStorage & IndexedDB on startup:
 * 1) Recover missing localStorage collections from browser IndexedDB if available.
 * 2) Sync with the persistent backend DB (/api/db): download saved records if initialized,
 *    or seed the backend DB file on its first run with local initialized collections.
 */
export function hydrateDatabase() {
  if (hydrationPromise) return hydrationPromise;
  hydrationPromise = (async () => {
    // Step 1: Recover from IndexedDB if localStorage was wiped
    const idb = await openIndexedDB();
    if (idb) {
      for (const storeName of STORES) {
        const lsKey = STORAGE_KEYS[storeName];
        const existingLocal = readLocalJSON(lsKey, null);
        const isMissing = storeName === 'patientProgress'
          ? !existingLocal || Object.keys(existingLocal).length === 0
          : !Array.isArray(existingLocal) || existingLocal.length === 0;
        if (isMissing) {
          const rows = await readAllFromIndexedDBStore(idb, storeName);
          if (rows.length > 0) {
            if (storeName === 'patientProgress') {
              const map = {};
              rows.forEach((row) => {
                const { id, ...rest } = row;
                if (id) map[id] = rest;
              });
              writeLocalJSON(lsKey, map);
            } else {
              writeLocalJSON(lsKey, rows);
            }
          }
        }
      }
    }

    // Step 2: Sync with persistent Backend File Database (/api/db)
    const serverRes = await requestDbApi('/api/db', { method: 'GET' });
    if (!serverRes) {
      serverDbStatus = 'local_only';
      return { ok: false, hydrated: false, source: 'local_only' };
    }

    if (serverRes.exists && serverRes.collections) {
      applyCollectionsToLocalAndIndexedDB(serverRes.collections);
      return { ok: true, hydrated: true, source: 'server', updatedAt: serverRes.updatedAt };
    }

    // First-run seeding: upload initialized local collections to create server/data/smriticare-db.json
    const currentSnapshot = {
      users: readLocalJSON(STORAGE_KEYS.users, []),
      patientProgress: readLocalJSON(STORAGE_KEYS.patientProgress, {}),
      guidance: readLocalJSON(STORAGE_KEYS.guidance, []),
      invoices: readLocalJSON(STORAGE_KEYS.invoices, []),
      consultations: readLocalJSON(STORAGE_KEYS.consultations, [])
    };
    await requestDbApi('/api/db', {
      method: 'PUT',
      body: JSON.stringify({ collections: currentSnapshot })
    });
    return { ok: true, hydrated: false, source: 'seeded_server' };
  })();
  return hydrationPromise;
}

export function getDatabaseStats() {
  const users = readLocalJSON(STORAGE_KEYS.users, []);
  const progressMap = readLocalJSON(STORAGE_KEYS.patientProgress, {});
  const guidance = readLocalJSON(STORAGE_KEYS.guidance, []);
  const invoices = readLocalJSON(STORAGE_KEYS.invoices, []);
  const consultations = readLocalJSON(STORAGE_KEYS.consultations, []);

  const browserEngine = typeof window !== 'undefined' && window.indexedDB
    ? 'IndexedDB + LocalStorage'
    : 'LocalStorage';

  return {
    engine: serverDbStatus === 'connected'
      ? (serverDbEngine === 'mongodb'
          ? `MongoDB Atlas + ${browserEngine}`
          : `Server File DB + ${browserEngine}`)
      : browserEngine,
    serverConnected: serverDbStatus === 'connected',
    serverEngine: serverDbEngine,
    serverStatus: serverDbStatus,
    usersCount: Array.isArray(users) ? users.length : 0,
    patientRecordsCount: progressMap && typeof progressMap === 'object' ? Object.keys(progressMap).length : 0,
    guidanceCount: Array.isArray(guidance) ? guidance.length : 0,
    invoicesCount: Array.isArray(invoices) ? invoices.length : 0,
    consultationsCount: Array.isArray(consultations) ? consultations.length : 0
  };
}

export function exportFullDatabaseJSON() {
  const rawUsers = readLocalJSON(STORAGE_KEYS.users, []);
  const sanitizedUsers = Array.isArray(rawUsers)
    ? rawUsers.map((u) => {
        const clone = { ...u };
        delete clone.password;
        delete clone.passwordHash;
        return clone;
      })
    : [];

  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'SmritiCare',
    version: 4,
    collections: {
      users: sanitizedUsers,
      patientProgress: readLocalJSON(STORAGE_KEYS.patientProgress, {}),
      guidance: readLocalJSON(STORAGE_KEYS.guidance, []),
      invoices: readLocalJSON(STORAGE_KEYS.invoices, []),
      consultations: readLocalJSON(STORAGE_KEYS.consultations, [])
    }
  };
  return JSON.stringify(payload, null, 2);
}

export function importFullDatabaseJSON(jsonText) {
  try {
    const parsed = JSON.parse(jsonText);
    const cols = parsed?.collections;
    if (!cols) return { ok: false };

    applyCollectionsToLocalAndIndexedDB(cols);
    requestDbApi('/api/db', {
      method: 'PUT',
      body: JSON.stringify({ collections: cols })
    });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
