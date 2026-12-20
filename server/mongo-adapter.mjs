// Optional MongoDB Atlas Adapter for SmritiCare
// Activates automatically when MONGODB_URI is set in .env or Netlify Environment Variables.
// Uses dynamic import('mongodb') so local dev continues smoothly on file DB until mongodb is installed.

const DB_DOC_ID = 'smriticare_state_v1';
let cachedClient = null;
let cachedDb = null;

export function isMongoConfigured() {
  return Boolean((process.env.MONGODB_URI || '').trim());
}

export async function getMongoDb() {
  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri) return null;
  if (cachedDb) return cachedDb;

  const dbName = (process.env.MONGODB_DB_NAME || 'smriticare').trim();
  const { MongoClient } = await import('mongodb');
  cachedClient = new MongoClient(uri, {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000
  });
  await cachedClient.connect();
  cachedDb = cachedClient.db(dbName);
  return cachedDb;
}

export async function readMongoState() {
  const db = await getMongoDb();
  if (!db) return null;
  const doc = await db.collection('app_state').findOne({ _id: DB_DOC_ID });
  if (!doc) {
    return {
      exists: false,
      updatedAt: null,
      collections: {
        users: [],
        patientProgress: {},
        guidance: [],
        invoices: [],
        consultations: []
      }
    };
  }
  const cols = doc.collections || {};
  return {
    exists: true,
    updatedAt: doc.updatedAt || null,
    collections: {
      users: Array.isArray(cols.users) ? cols.users : [],
      patientProgress: cols.patientProgress && typeof cols.patientProgress === 'object' ? cols.patientProgress : {},
      guidance: Array.isArray(cols.guidance) ? cols.guidance : [],
      invoices: Array.isArray(cols.invoices) ? cols.invoices : [],
      consultations: Array.isArray(cols.consultations) ? cols.consultations : []
    }
  };
}

export async function writeMongoState(collections) {
  const db = await getMongoDb();
  if (!db) return null;
  const updatedAt = new Date().toISOString();
  await db.collection('app_state').updateOne(
    { _id: DB_DOC_ID },
    { $set: { app: 'SmritiCare', version: 4, updatedAt, collections } },
    { upsert: true }
  );
  return { updatedAt };
}

export async function writeMongoCollection(colName, data) {
  const db = await getMongoDb();
  if (!db) return null;
  const updatedAt = new Date().toISOString();
  await db.collection('app_state').updateOne(
    { _id: DB_DOC_ID },
    {
      $set: {
        app: 'SmritiCare',
        version: 4,
        updatedAt,
        [`collections.${colName}`]: data
      }
    },
    { upsert: true }
  );
  return { updatedAt };
}

export async function patchMongoPatientProgress(patientId, progressData) {
  const db = await getMongoDb();
  if (!db) return null;
  const updatedAt = new Date().toISOString();
  await db.collection('app_state').updateOne(
    { _id: DB_DOC_ID },
    {
      $set: {
        app: 'SmritiCare',
        version: 4,
        updatedAt,
        [`collections.patientProgress.${patientId}`]: progressData
      }
    },
    { upsert: true }
  );
  return { updatedAt };
}
