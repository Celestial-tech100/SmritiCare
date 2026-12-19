// Registration & Super Admin Email / Gmail OTP Verification Utility
// Sends live verification emails via custom Gmail SMTP backend (/api/send-otp) or EmailJS.

const PENDING_OTP_KEY = 'smriticare_pending_otp_v1';
const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const SENDER_GMAIL = import.meta.env.VITE_SENDER_EMAIL || 'cloudvaulteclipse@gmail.com';

function generate6DigitOtp() {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function clearPendingOtp() {
  try {
    window.sessionStorage.removeItem(PENDING_OTP_KEY);
    window.localStorage.removeItem(PENDING_OTP_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function sendRegistrationOtp({ email, name }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanName = (name || '').trim() || 'SmritiCare User';
  const code = generate6DigitOtp();
  const expiresAt = Date.now() + OTP_TTL_MS;

  try {
    const serialized = JSON.stringify({ email: cleanEmail, code, expiresAt });
    window.sessionStorage.setItem(PENDING_OTP_KEY, serialized);
    window.localStorage.setItem(PENDING_OTP_KEY, serialized);
  } catch {
    return { ok: false, error: 'storage_error' };
  }

  const customApiUrl = import.meta.env.VITE_OTP_API_URL || '/api/send-otp';
  const emailJsService = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const emailJsTemplate = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const emailJsKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  // Option 1: Live Gmail SMTP API (local server/otp-server.mjs or Netlify Function /.netlify/functions/send-otp)
  if (customApiUrl) {
    try {
      const resp = await fetch(customApiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, name: cleanName, otp: code, fromEmail: SENDER_GMAIL })
      });
      const contentType = resp.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await resp.json().catch(() => ({})) : {};
      if (resp.ok && data.ok) {
        return { ok: true, mode: 'live_api', email: cleanEmail, sender: SENDER_GMAIL };
      }
      const fallbackMsg = !contentType.includes('application/json')
        ? (resp.status >= 500
            ? 'Local OTP server is not running on port 5050. Restart "npm run dev" (or run "npm run server").'
            : 'OTP function (/api/send-otp) is not deployed yet. Push netlify.toml & netlify/functions/send-otp.mjs and redeploy on Netlify.')
        : 'Could not send Gmail OTP. Verify GMAIL_APP_PASSWORD in .env (local) or Netlify Environment Variables.';
      if (!(emailJsService && emailJsTemplate && emailJsKey)) {
        return {
          ok: false,
          error: data.error || 'send_failed',
          message: data.message || fallbackMsg
        };
      }
    } catch {
      if (!(emailJsService && emailJsTemplate && emailJsKey)) {
        return {
          ok: false,
          error: 'server_unreachable',
          message: 'OTP email server is unreachable. Start it with: npm run server'
        };
      }
    }
  }

  // Option 2: Live EmailJS connected to Gmail
  if (emailJsService && emailJsTemplate && emailJsKey) {
    try {
      const resp = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: emailJsService,
          template_id: emailJsTemplate,
          user_id: emailJsKey,
          template_params: {
            to_email: cleanEmail,
            to_name: cleanName,
            otp_code: code,
            from_email: SENDER_GMAIL,
            reply_to: SENDER_GMAIL,
            app_name: 'SmritiCare'
          }
        })
      });
      if (!resp.ok) {
        return { ok: false, error: 'send_failed', message: 'EmailJS failed to send verification email.' };
      }
      return { ok: true, mode: 'live_emailjs', email: cleanEmail, sender: SENDER_GMAIL };
    } catch {
      return { ok: false, error: 'network_error', message: 'Network error while sending verification email.' };
    }
  }

  return {
    ok: false,
    error: 'otp_service_not_configured',
    message: 'Gmail OTP service is not configured. Start "npm run server" locally or set GMAIL_APP_PASSWORD on Netlify.'
  };
}

export function verifyRegistrationOtp({ email, enteredCode }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanCode = String(enteredCode || '').replace(/\D/g, '').trim();

  try {
    const raw =
      window.sessionStorage.getItem(PENDING_OTP_KEY) ||
      window.localStorage.getItem(PENDING_OTP_KEY);
    if (!raw) return { ok: false, reason: 'missing' };
    const record = JSON.parse(raw);

    if (Date.now() > record.expiresAt) {
      clearPendingOtp();
      return { ok: false, reason: 'expired' };
    }
    if (record.email !== cleanEmail) {
      return { ok: false, reason: 'email_mismatch' };
    }
    if (record.code !== cleanCode) {
      return { ok: false, reason: 'invalid_code' };
    }

    clearPendingOtp();
    return { ok: true };
  } catch {
    return { ok: false, reason: 'missing' };
  }
}
