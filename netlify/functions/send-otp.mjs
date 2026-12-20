// Netlify Serverless Function for Gmail SMTP OTP delivery (Hardened)
// Secrets live strictly in Netlify Environment Variables (never exposed to clients or logs).

import process from 'node:process';
import nodemailer from 'nodemailer';
import { checkRateLimit, getApiSecurityHeaders, getClientIpFromHeaders } from '../../server/security.mjs';

const JSON_HEADERS = getApiSecurityHeaders('POST, OPTIONS');

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: JSON_HEADERS, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: JSON_HEADERS,
      body: JSON.stringify({ ok: false, error: 'method_not_allowed' })
    };
  }

  // Per-IP rate limit: max 5 OTP emails per 15 minutes
  const clientIp = getClientIpFromHeaders(event.headers);
  const ipLimit = checkRateLimit('otp-ip', clientIp, 5, 15 * 60_000);
  if (!ipLimit.allowed) {
    return {
      statusCode: 429,
      headers: { ...JSON_HEADERS, 'Retry-After': String(ipLimit.retryAfterSec) },
      body: JSON.stringify({
        ok: false,
        error: 'rate_limited',
        message: 'Too many verification requests. Please wait a few minutes before retrying.'
      })
    };
  }

  const gmailUser = (process.env.GMAIL_USER || '').trim();
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '').trim();

  // Never expose server email address, password length, or config details to callers
  if (!gmailUser || !gmailPass || !/^[a-zA-Z]{16}$/.test(gmailPass)) {
    return {
      statusCode: 503,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ok: false,
        error: 'service_unavailable',
        message: 'Email verification service is temporarily unavailable.'
      })
    };
  }

  let payload;
  try {
    payload = event.body ? JSON.parse(event.body) : {};
  } catch {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({ ok: false, error: 'invalid_request' })
    };
  }

  const toEmail = String(payload.email || '').trim().toLowerCase();
  const toName = String(payload.name || 'User').trim().slice(0, 80);
  const otpCode = String(payload.otp || '').trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail) || !/^\d{6}$/.test(otpCode)) {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({ ok: false, error: 'invalid_input' })
    };
  }

  // Per-email rate limit: max 3 OTP sends per 10 minutes
  const emailLimit = checkRateLimit('otp-email', toEmail, 3, 10 * 60_000);
  if (!emailLimit.allowed) {
    return {
      statusCode: 429,
      headers: { ...JSON_HEADERS, 'Retry-After': String(emailLimit.retryAfterSec) },
      body: JSON.stringify({
        ok: false,
        error: 'rate_limited',
        message: 'Too many codes sent to this email. Please wait before requesting another code.'
      })
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: gmailUser, pass: gmailPass }
    });

    await transporter.sendMail({
      from: `"SmritiCare Verification" <${gmailUser}>`,
      to: toEmail,
      subject: 'SmritiCare Verification Code',
      text: `Namaste ${toName},\n\nYour SmritiCare verification code is: ${otpCode}\n\nThis code is valid for 5 minutes.\n\n- SmritiCare Team`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 2px solid #4A2882; border-radius: 16px; overflow: hidden;">
          <div style="background: #4A2882; color: white; padding: 20px 24px;">
            <h2 style="margin: 0;">🪔 SmritiCare</h2>
            <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Cognitive Care & Memory Assistance</p>
          </div>
          <div style="padding: 24px; color: #1F1F1F;">
            <p style="font-size: 16px; margin-top: 0;">Namaste <strong>${toName.replace(/[<>]/g, '')}</strong>,</p>
            <p style="font-size: 15px;">Use the 6-digit verification code below to verify your Mail ID on SmritiCare:</p>
            <div style="background: #FFF9E6; border: 2px dashed #E89C19; border-radius: 12px; padding: 16px; text-align: center; margin: 20px 0;">
              <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #4A2882;">${otpCode}</span>
            </div>
            <p style="font-size: 13px; color: #555;">This code expires in <strong>5 minutes</strong>.</p>
          </div>
        </div>
      `
    });

    
    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({ ok: true })
    };
  } catch (err) {
    // Log error only server-side; never leak SMTP details or credentials to clients
    console.error('[SmritiCare OTP Error]:', err?.code || 'smtp_failure');
    return {
      statusCode: 502,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ok: false,
        error: 'delivery_failed',
        message: 'Could not send verification email right now. Please try again later.'
      })
    };
  }
}
