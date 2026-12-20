// Netlify Serverless Function: Hardened MongoDB Atlas Cloud DB + Server-Side Billing Quote
// Handles: GET /api/db, PUT /api/db, PUT /api/db/collection/:name, PATCH /api/db/progress/:patientId, POST /api/billing/quote
import {
  isMongoConfigured,
  patchMongoPatientProgress,
  readMongoState,
  writeMongoCollection,
  writeMongoState
} from '../../server/mongo-adapter.mjs';
import {
  calculateServerQuote,
  checkRateLimit,
  getApiSecurityHeaders,
  getClientIpFromHeaders,
  stripUsersCollection
} from '../../server/security.mjs';

const VALID_COLLECTIONS = new Set(['users', 'patientProgress', 'guidance', 'invoices', 'consultations']);
const JSON_HEADERS = getApiSecurityHeaders('GET, POST, PUT, PATCH, OPTIONS');

function jsonResponse(statusCode, payload, extraHeaders = {}) {
  return {
    statusCode,
    headers: { ...JSON_HEADERS, ...extraHeaders },
    body: JSON.stringify(payload)
  };
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return jsonResponse(204, {});
  }

  // Per-IP rate limit: max 60 requests per minute
  const clientIp = getClientIpFromHeaders(event.headers);
  const limit = checkRateLimit('db-api', clientIp, 60, 60_000);
  if (!limit.allowed) {
    return jsonResponse(
      429,
      { ok: false, error: 'rate_limited', message: 'Too many requests. Please slow down.' },
      { 'Retry-After': String(limit.retryAfterSec) }
    );
  }

  const rawPath = event.path || '';
  const apiPath = rawPath.replace(/^\/\.netlify\/functions\/db/, '/api/db');

  // Authoritative server-side money/fee calculation (works even before DB connects)
  if (event.httpMethod === 'POST' && (apiPath === '/api/billing/quote' || apiPath === '/api/db/billing/quote')) {
    let body = {};
    try {
      body = event.body ? JSON.parse(event.body) : {};
    } catch {
      return jsonResponse(400, { ok: false, error: 'invalid_request' });
    }
    const quote = calculateServerQuote(body);
    return jsonResponse(quote.ok ? 200 : 400, quote);
  }

  if (!isMongoConfigured()) {
    return jsonResponse(503, {
      ok: false,
      error: 'service_unavailable',
      message: 'Cloud database is temporarily unavailable.'
    });
  }

  try {
    if (event.httpMethod === 'GET' && apiPath === '/api/db') {
      const state = await readMongoState();
      return jsonResponse(200, {
        ok: true,
        engine: 'mongodb',
        exists: state.exists,
        updatedAt: state.updatedAt,
        collections: {
          ...state.collections,
          users: stripUsersCollection(state.collections?.users)
        }
      });
    }

    let body = {};
    try {
      body = event.body ? JSON.parse(event.body) : {};
    } catch {
      return jsonResponse(400, { ok: false, error: 'invalid_request' });
    }

    if ((event.httpMethod === 'PUT' || event.httpMethod === 'POST') && apiPath === '/api/db') {
      const cols = body.collections || body;
      const saved = await writeMongoState({
        users: stripUsersCollection(cols.users),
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
      const dataToStore = colName === 'users' ? stripUsersCollection(body.data) : body.data;
      const saved = await writeMongoCollection(colName, dataToStore);
      return jsonResponse(200, { ok: true, updatedAt: saved.updatedAt });
    }

    if (event.httpMethod === 'PATCH' && apiPath.startsWith('/api/db/progress/')) {
      const patientId = decodeURIComponent(apiPath.replace('/api/db/progress/', '').trim());
      if (!patientId || !/^[A-Za-z0-9_-]{3,40}$/.test(patientId) || !body.data || typeof body.data !== 'object') {
        return jsonResponse(400, { ok: false, error: 'invalid_request' });
      }
      const saved = await patchMongoPatientProgress(patientId, body.data);
      return jsonResponse(200, { ok: true, updatedAt: saved.updatedAt });
    }

    return jsonResponse(404, { ok: false, error: 'not_found' });
  } catch (err) {
    // Log strictly server-side; never expose stack traces, URIs, usernames, or internal file paths
    console.error('[SmritiCare DB Function Error]:', err?.name || 'db_error');
    return jsonResponse(500, {
      ok: false,
      error: 'server_error',
      message: 'A server error occurred. Please try again later.'
    });
  }
}
