// Local SmritiCare Backend Server: Persistent File Database + Gmail SMTP OTP
// Reads GMAIL_USER and GMAIL_APP_PASSWORD strictly from server-side .env (never bundled to frontend)

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import nodemailer from 'nodemailer';
import {
  calculateServerQuote,
  checkRateLimit,
  getApiSecurityHeaders,
  getClientIpFromHeaders,
  stripUsersCollection
} from './security.mjs';
import {
  isMongoConfigured,
  patchMongoPatientProgress,
  readMongoState,
  writeMongoCollection,
  writeMongoState
} from './mongo-adapter.mjs';

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.resolve(process.cwd(), '.env'));

const PORT = Number(process.env.OTP_SERVER_PORT || 5050);
const GMAIL_USER = (process.env.GMAIL_USER || process.env.VITE_SENDER_EMAIL || '').trim();
const GMAIL_APP_PASSWORD = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '').trim();
const DB_DIR = path.resolve(process.cwd(), 'server', 'data');
const DB_FILE = path.join(DB_DIR, 'smriticare-db.json');
const VALID_COLLECTIONS = new Set(['users', 'patientProgress', 'guidance', 'invoices', 'consultations']);

function createEmptyCollections() {
  return {
    users: [],
    patientProgress: {},
    guidance: [],
    invoices: [],
    consultations: []
  };
}

function readServerDb() {
  if (!fs.existsSync(DB_FILE)) {
    return { exists: false, updatedAt: null, collections: createEmptyCollections() };
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const cols = parsed?.collections || {};
    return {
      exists: true,
      updatedAt: parsed?.updatedAt || null,
      collections: {
        users: Array.isArray(cols.users) ? cols.users : [],
        patientProgress: cols.patientProgress && typeof cols.patientProgress === 'object' ? cols.patientProgress : {},
        guidance: Array.isArray(cols.guidance) ? cols.guidance : [],
        invoices: Array.isArray(cols.invoices) ? cols.invoices : [],
        consultations: Array.isArray(cols.consultations) ? cols.consultations : []
      }
    };
  } catch {
    return { exists: false, updatedAt: null, collections: createEmptyCollections() };
  }
}

function writeServerDb(collections) {
  fs.mkdirSync(DB_DIR, { recursive: true });
  const updatedAt = new Date().toISOString();
  const payload = {
    app: 'SmritiCare',
    version: 4,
    updatedAt,
    collections: {
      users: Array.isArray(collections.users) ? collections.users : [],
      patientProgress: collections.patientProgress && typeof collections.patientProgress === 'object' ? collections.patientProgress : {},
      guidance: Array.isArray(collections.guidance) ? collections.guidance : [],
      invoices: Array.isArray(collections.invoices) ? collections.invoices : [],
      consultations: Array.isArray(collections.consultations) ? collections.consultations : []
    }
  };
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
  return payload;
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const baseHeaders = getApiSecurityHeaders('GET, POST, PUT, PATCH, OPTIONS');
  res.writeHead(statusCode, { ...baseHeaders, ...extraHeaders });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 16384) {
  return new Promise((resolve, reject) => {
    let body = '';
    let bytes = 0;
    req.on('data', (chunk) => {
      bytes += chunk.length;
      if (bytes > maxBytes) {
        reject(new Error('payload_too_large'));
        req.destroy();
        return;
      }
      body += chunk.toString('utf8');
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('invalid_json'));
      }
    });
    req.on('error', reject);
  });
}

function createTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: GMAIL_USER,
      pass: GMAIL_APP_PASSWORD
    }
  });
}

const server = http.createServer(async (req, res) => {
  const pathname = (req.url || '').split('?')[0];

  if (req.method === 'OPTIONS') {
    res.writeHead(204, getApiSecurityHeaders('GET, POST, PUT, PATCH, OPTIONS'));
    res.end();
    return;
  }

  const clientIp = getClientIpFromHeaders(req.headers, req.socket?.remoteAddress || 'local');
  const generalLimit = checkRateLimit('local-api', clientIp, 120, 60_000);
  if (!generalLimit.allowed) {
    sendJson(res, 429, { ok: false, error: 'rate_limited', message: 'Too many requests.' }, { 'Retry-After': String(generalLimit.retryAfterSec) });
    return;
  }

  // Authoritative server-side fee calculation endpoint
  if (req.method === 'POST' && pathname === '/api/billing/quote') {
    let payload;
    try {
      payload = await readJsonBody(req, 4096);
    } catch {
      sendJson(res, 400, { ok: false, error: 'invalid_request' });
      return;
    }
    const quote = calculateServerQuote(payload);
    sendJson(res, quote.ok ? 200 : 400, quote);
    return;
  }

  if (req.method === 'GET' && pathname === '/api/health') {
    const dbState = readServerDb();
    sendJson(res, 200, {
      ok: true,
      smtpConfigured: Boolean(GMAIL_USER && GMAIL_APP_PASSWORD),
      dbReady: true,
      dbEngine: isMongoConfigured() ? 'mongodb' : 'file',
      dbExists: dbState.exists,
      dbStats: {
        usersCount: dbState.collections.users.length,
        patientRecordsCount: Object.keys(dbState.collections.patientProgress).length,
        guidanceCount: dbState.collections.guidance.length,
        invoicesCount: dbState.collections.invoices.length,
        consultationsCount: dbState.collections.consultations.length
      }
    });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/db') {
    if (isMongoConfigured()) {
      try {
        const mongoState = await readMongoState();
        sendJson(res, 200, {
          ok: true,
          engine: 'mongodb',
          exists: mongoState.exists,
          updatedAt: mongoState.updatedAt,
          collections: {
            ...mongoState.collections,
            users: stripUsersCollection(mongoState.collections.users)
          }
        });
        return;
      } catch (err) {
        console.error('[SmritiCare MongoDB Read Error]:', err?.name || 'mongo_error');
      }
    }
    const dbState = readServerDb();
    sendJson(res, 200, {
      ok: true,
      engine: 'file',
      exists: dbState.exists,
      updatedAt: dbState.updatedAt,
      collections: {
        ...dbState.collections,
        users: stripUsersCollection(dbState.collections.users)
      }
    });
    return;
  }

  if ((req.method === 'PUT' || req.method === 'POST') && pathname === '/api/db') {
    let payload;
    try {
      payload = await readJsonBody(req, 2 * 1024 * 1024);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
      return;
    }
    const cols = payload?.collections || payload || {};
    const existing = readServerDb().collections;
    const saved = writeServerDb({
      users: stripUsersCollection(Array.isArray(cols.users) ? cols.users : existing.users),
      patientProgress: cols.patientProgress && typeof cols.patientProgress === 'object' ? cols.patientProgress : existing.patientProgress,
      guidance: Array.isArray(cols.guidance) ? cols.guidance : existing.guidance,
      invoices: Array.isArray(cols.invoices) ? cols.invoices : existing.invoices,
      consultations: Array.isArray(cols.consultations) ? cols.consultations : existing.consultations
    });
    if (isMongoConfigured()) {
      try {
        await writeMongoState(saved.collections);
        sendJson(res, 200, { ok: true, engine: 'mongodb', updatedAt: saved.updatedAt });
        return;
      } catch (err) {
        console.error('[SmritiCare MongoDB Write Error]:', err?.name || 'mongo_error');
      }
    }
    sendJson(res, 200, { ok: true, engine: 'file', updatedAt: saved.updatedAt });
    return;
  }

  if (req.method === 'PUT' && pathname.startsWith('/api/db/collection/')) {
    const colName = decodeURIComponent(pathname.replace('/api/db/collection/', '').trim());
    if (!VALID_COLLECTIONS.has(colName)) {
      sendJson(res, 400, { ok: false, error: 'invalid_collection' });
      return;
    }
    let payload;
    try {
      payload = await readJsonBody(req, 2 * 1024 * 1024);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
      return;
    }
    const current = readServerDb().collections;
    const nextValue = payload?.data;
    if (colName === 'patientProgress') {
      if (!nextValue || typeof nextValue !== 'object' || Array.isArray(nextValue)) {
        sendJson(res, 400, { ok: false, error: 'invalid_progress_map' });
        return;
      }
      current.patientProgress = nextValue;
    } else {
      if (!Array.isArray(nextValue)) {
        sendJson(res, 400, { ok: false, error: 'invalid_collection_array' });
        return;
      }
      current[colName] = nextValue;
    }
    const saved = writeServerDb(current);
    if (isMongoConfigured()) {
      try {
        await writeMongoCollection(colName, nextValue);
        sendJson(res, 200, { ok: true, engine: 'mongodb', updatedAt: saved.updatedAt });
        return;
      } catch (err) {
        console.error('[SmritiCare MongoDB Collection Error]:', err?.name || 'mongo_error');
      }
    }
    sendJson(res, 200, { ok: true, engine: 'file', updatedAt: saved.updatedAt });
    return;
  }

  if (req.method === 'PATCH' && pathname.startsWith('/api/db/progress/')) {
    const patientId = decodeURIComponent(pathname.replace('/api/db/progress/', '').trim());
    if (!patientId) {
      sendJson(res, 400, { ok: false, error: 'missing_patient_id' });
      return;
    }
    let payload;
    try {
      payload = await readJsonBody(req, 512 * 1024);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
      return;
    }
    const progressData = payload?.data;
    if (!progressData || typeof progressData !== 'object') {
      sendJson(res, 400, { ok: false, error: 'invalid_progress_data' });
      return;
    }
    const current = readServerDb().collections;
    current.patientProgress = {
      ...(current.patientProgress || {}),
      [patientId]: progressData
    };
    const saved = writeServerDb(current);
    if (isMongoConfigured()) {
      try {
        await patchMongoPatientProgress(patientId, progressData);
        sendJson(res, 200, { ok: true, engine: 'mongodb', updatedAt: saved.updatedAt });
        return;
      } catch (err) {
        console.error('[SmritiCare MongoDB Progress Error]:', err?.name || 'mongo_error');
      }
    }
    sendJson(res, 200, { ok: true, engine: 'file', updatedAt: saved.updatedAt });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/send-otp') {
    const otpLimit = checkRateLimit('local-otp-ip', clientIp, 5, 15 * 60_000);
    if (!otpLimit.allowed) {
      sendJson(res, 429, { ok: false, error: 'rate_limited', message: 'Too many OTP requests. Please wait.' }, { 'Retry-After': String(otpLimit.retryAfterSec) });
      return;
    }
    if (!GMAIL_USER || !GMAIL_APP_PASSWORD || !/^[a-zA-Z]{16}$/.test(GMAIL_APP_PASSWORD)) {
      sendJson(res, 503, {
        ok: false,
        error: 'service_unavailable',
        message: 'Email verification service is temporarily unavailable.'
      });
      return;
    }

    let payload;
    try {
      payload = await readJsonBody(req);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
      return;
    }

    const toEmail = String(payload.email || '').trim().toLowerCase();
    const toName = String(payload.name || 'User').trim();
    const otpCode = String(payload.otp || '').trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail) || !/^\d{6}$/.test(otpCode)) {
      sendJson(res, 400, { ok: false, error: 'invalid_input' });
      return;
    }

    try {
      const transporter = createTransporter();
      await transporter.sendMail({
        from: `"SmritiCare Verification" <${GMAIL_USER}>`,
        to: toEmail,
        subject: 'SmritiCare Registration Verification Code',
        text: `Namaste ${toName},\n\nYour SmritiCare registration verification code is: ${otpCode}\n\nThis code is valid for 5 minutes. Do not share this code with anyone.\n\n- SmritiCare Team`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 2px solid #4A2882; border-radius: 16px; overflow: hidden;">
            <div style="background: #4A2882; color: white; padding: 20px 24px;">
              <h2 style="margin: 0;">🪔 SmritiCare</h2>
              <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Cognitive Care & Memory Assistance</p>
            </div>
            <div style="padding: 24px; color: #1F1F1F;">
              <p style="font-size: 16px; margin-top: 0;">Namaste <strong>${toName.replace(/[<>]/g, '')}</strong>,</p>
              <p style="font-size: 15px;">Use the 6-digit verification code below to verify your Mail ID and complete your SmritiCare registration:</p>
              <div style="background: #FFF9E6; border: 2px dashed #E89C19; border-radius: 12px; padding: 16px; text-align: center; margin: 20px 0;">
                <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #4A2882;">${otpCode}</span>
              </div>
              <p style="font-size: 13px; color: #555;">This code expires in <strong>5 minutes</strong>. If you did not request this, you can safely ignore this email.</p>
            </div>
          </div>
        `
      });

      sendJson(res, 200, { ok: true });
    } catch (err) {
      console.error('[SmritiCare OTP Server] Failed:', err?.code || 'smtp_failure');
      sendJson(res, 502, {
        ok: false,
        error: 'delivery_failed',
        message: 'Could not send verification email right now. Please try again later.'
      });
    }
    return;
  }

  sendJson(res, 404, { ok: false, error: 'not_found' });
});

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.log(`[SmritiCare Server] Port ${PORT} is already active — reusing existing backend instance.`);
    process.exit(0);
  }
  console.error('[SmritiCare Server] Startup error:', err);
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
  const status = GMAIL_USER && GMAIL_APP_PASSWORD
    ? `Ready (Gmail SMTP configured for ${GMAIL_USER})`
    : 'Waiting for GMAIL_APP_PASSWORD in .env';
  console.log(`[SmritiCare Server] Listening on http://127.0.0.1:${PORT} — File DB: ${DB_FILE} — OTP: ${status}`);
});
