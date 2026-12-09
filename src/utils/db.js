// Unified Browser Database Layer (IndexedDB 'SmritiCareDB' + localStorage mirror)
// Stores structured records for users/profiles, patient progress/reports, clinical guidance, and fee invoices.

const DB_NAME = 'SmritiCareDB';
const DB_VERSION = 1;
const STORES = ['users', 'patientProgress', 'guidance', 'invoices'];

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

// Mirror a collection array/map into IndexedDB asynchronously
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

export function getDatabaseStats() {
  const users = readLocalJSON('smriticare_users_v3', []);
  const progressMap = readLocalJSON('smriticare_patient_progress_v1', {});
  const guidance = readLocalJSON('smriticare_guidance_v1', []);
  const invoices = readLocalJSON('smriticare_invoices_v1', []);

  return {
    engine: typeof window !== 'undefined' && window.indexedDB ? 'IndexedDB (SmritiCareDB) + LocalStorage' : 'LocalStorage',
    usersCount: Array.isArray(users) ? users.length : 0,
    patientRecordsCount: progressMap && typeof progressMap === 'object' ? Object.keys(progressMap).length : 0,
    guidanceCount: Array.isArray(guidance) ? guidance.length : 0,
    invoicesCount: Array.isArray(invoices) ? invoices.length : 0
  };
}

export function exportFullDatabaseJSON() {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'SmritiCare',
    version: 3,
    collections: {
      users: readLocalJSON('smriticare_users_v3', []),
      patientProgress: readLocalJSON('smriticare_patient_progress_v1', {}),
      guidance: readLocalJSON('smriticare_guidance_v1', []),
      invoices: readLocalJSON('smriticare_invoices_v1', [])
    }
  };
  return JSON.stringify(payload, null, 2);
}

export function importFullDatabaseJSON(jsonText) {
  try {
    const parsed = JSON.parse(jsonText);
    const cols = parsed?.collections;
    if (!cols) return { ok: false };

    if (Array.isArray(cols.users)) {
      writeLocalJSON('smriticare_users_v3', cols.users);
      syncStoreToIndexedDB('users', cols.users);
    }
    if (cols.patientProgress && typeof cols.patientProgress === 'object') {
      writeLocalJSON('smriticare_patient_progress_v1', cols.patientProgress);
      const progressRows = Object.entries(cols.patientProgress).map(([pid, data]) => ({ id: pid, ...data }));
      syncStoreToIndexedDB('patientProgress', progressRows);
    }
    if (Array.isArray(cols.guidance)) {
      writeLocalJSON('smriticare_guidance_v1', cols.guidance);
      syncStoreToIndexedDB('guidance', cols.guidance);
    }
    if (Array.isArray(cols.invoices)) {
      writeLocalJSON('smriticare_invoices_v1', cols.invoices);
      syncStoreToIndexedDB('invoices', cols.invoices);
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
