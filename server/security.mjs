// Shared Server-Side Security Utilities for SmritiCare
// Provides rate limiting, safe CORS/security headers, secret/password stripping,
// and authoritative server-side pricing calculation (never trust client amounts).

const rateBuckets = new Map();

export function getClientIpFromHeaders(headers = {}, fallbackIp = 'unknown') {
  const lower = Object.fromEntries(
    Object.entries(headers || {}).map(([k, v]) => [k.toLowerCase(), String(v || '')])
  );
  return (
    lower['x-nf-client-connection-ip'] ||
    (lower['x-forwarded-for'] ? lower['x-forwarded-for'].split(',')[0].trim() : '') ||
    lower['x-real-ip'] ||
    fallbackIp ||
    'unknown'
  );
}

/** Simple sliding-window in-memory rate limiter. Returns { allowed, retryAfterSec }. */
export function checkRateLimit(bucket, key, maxRequests = 30, windowMs = 60_000) {
  const now = Date.now();
  const id = `${bucket}:${key}`;
  const existing = rateBuckets.get(id) || [];
  const active = existing.filter((ts) => now - ts < windowMs);

  if (active.length >= maxRequests) {
    const oldest = active[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateBuckets.set(id, active);
    return { allowed: false, retryAfterSec };
  }

  active.push(now);
  rateBuckets.set(id, active);

  // Opportunistic cleanup so memory stays bounded
  if (rateBuckets.size > 2000) {
    for (const [k, list] of rateBuckets.entries()) {
      const fresh = list.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) rateBuckets.delete(k);
      else rateBuckets.set(k, fresh);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function getApiSecurityHeaders(methods = 'GET, POST, OPTIONS') {
  const allowedOrigin = (process.env.ALLOWED_ORIGIN || '').trim() || 'same-origin';
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'Pragma': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Access-Control-Allow-Methods': methods,
    'Access-Control-Allow-Headers': 'Content-Type'
  };
  if (allowedOrigin !== 'same-origin') {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
  }
  return headers;
}

/** Never store or return plaintext password fields across the API boundary. */
export function stripSensitiveUserFields(user) {
  if (!user || typeof user !== 'object') return user;
  const { password: _ignored, ...safe } = user;
  void _ignored;
  return safe;
}

export function stripUsersCollection(users) {
  if (!Array.isArray(users)) return [];
  return users.map(stripSensitiveUserFields);
}

// Authoritative server-side fee schedule (INR) — single source of truth
export const SERVER_PRICE_TABLE = {
  'plan-basic': { amount: 0, label: 'Smriti Basic (Free Plan)', category: 'Care Plan' },
  'plan-pro': { amount: 499, label: 'Family Care Pro — Monthly Subscription', category: 'Care Plan' },
  'plan-clinic': { amount: 1499, label: 'Neuro-Clinic Complete — Monthly Subscription', category: 'Doctor + Care Plan' },
  consultation: { amount: 800, label: 'Neuro-Geriatrics Consultation', category: 'Doctor Consultation' }
};

/** Calculate invoice amount strictly on the server, ignoring any client-supplied price. */
export function calculateServerQuote({ planId, itemType } = {}) {
  const key = String(planId || itemType || '').trim().toLowerCase();
  const entry = SERVER_PRICE_TABLE[key];
  if (!entry) {
    return { ok: false, error: 'unknown_plan_or_service' };
  }
  return {
    ok: true,
    itemKey: key,
    service: entry.label,
    category: entry.category,
    currency: 'INR',
    amount: entry.amount,
    calculatedBy: 'server'
  };
}
