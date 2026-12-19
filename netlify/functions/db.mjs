// Netlify Serverless Function: MongoDB Atlas Cloud DB Sync for SmritiCare
// Handles: GET /api/db, PUT /api/db, PUT /api/db/collection/:name, PATCH /api/db/progress/:patientId
import {
  isMongoConfigured,
  patchMongoPatientProgress,
  readMongoState,
  writeMongoCollection,
  writeMongoState
} from '../../server/mongo-adapter.mjs';

const VALID_COLLECTIONS = new Set(['users', 'patientProgress', 'guidance', 'invoices', 'consultations']);

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    },
    body: JSON.stringify(payload)
  };
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return jsonResponse(204, {});
  }
  if (!isMongoConfigured()) {
    return jsonResponse(503, {
      ok: false,
      error: 'mongo_not_configured',
      message: 'Set MONGODB_URI in Netlify Environment Variables (and install the mongodb package) to enable live cloud sync.'
    });
  }

  const rawPath = event.path || '';
  const apiPath = rawPath.replace(/^\/\.netlify\/functions\/db/, '/api/db');

  try {
    if (event.httpMethod === 'GET' && apiPath === '/api/db') {
      const state = await readMongoState();
      return jsonResponse(200, { ok: true, ...state });
    }

    const body = event.body ? JSON.parse(event.body) : {};

    if ((event.httpMethod === 'PUT' || event.httpMethod === 'POST') && apiPath === '/api/db') {
      const cols = body.collections || body;
      const saved = await writeMongoState({
        users: Array.isArray(cols.users) ? cols.users : [],
        patientProgress: cols.patientProgress && typeof cols.patientProgress === 'object' ? cols.patientProgress : {},
        guidance: Array.isArray(cols.guidance) ? cols.guidance : [],
        invoices: Array.isArray(cols.invoices) ? cols.invoices : [],
        consultations: Array.isArray(cols.consultations) ? cols.consultations : []
      });
      return jsonResponse(200, { ok: true, updatedAt: saved.updatedAt });
    }

    if (event.httpMethod === 'PUT' && apiPath.startsWith('/api/db/collection/')) {
      const colName = decodeURIComponent(apiPath.replace('/api/db/collection/', '').trim());
      if (!VALID_COLLECTIONS.has(colName)) {
        return jsonResponse(400, { ok: false, error: 'invalid_collection' });
      }
      const saved = await writeMongoCollection(colName, body.data);
      return jsonResponse(200, { ok: true, updatedAt: saved.updatedAt });
    }

    if (event.httpMethod === 'PATCH' && apiPath.startsWith('/api/db/progress/')) {
      const patientId = decodeURIComponent(apiPath.replace('/api/db/progress/', '').trim());
      if (!patientId || !body.data || typeof body.data !== 'object') {
        return jsonResponse(400, { ok: false, error: 'invalid_progress_payload' });
      }
      const saved = await patchMongoPatientProgress(patientId, body.data);
      return jsonResponse(200, { ok: true, updatedAt: saved.updatedAt });
    }

    return jsonResponse(404, { ok: false, error: 'not_found' });
  } catch (err) {
    console.error('[SmritiCare MongoDB Function] Error:', err?.message || err);
    return jsonResponse(500, { ok: false, error: 'mongo_error', message: err?.message || 'Database error' });
  }
}
