// Netlify Serverless Function for Gmail SMTP OTP delivery
// Add GMAIL_APP_PASSWORD (secret) in Netlify Dashboard -> Site configuration -> Environment variables.

import process from 'node:process';
import nodemailer from 'nodemailer';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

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

  const gmailUser = (process.env.GMAIL_USER || process.env.VITE_SENDER_EMAIL || '').trim();
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '').trim();

  if (!gmailUser || !gmailPass) {
    return {
      statusCode: 503,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ok: false,
        error: 'smtp_not_configured',
        message: 'Set GMAIL_APP_PASSWORD in Netlify Environment Variables for live Gmail delivery.'
      })
    };
  }
  if (!/^[a-zA-Z]{16}$/.test(gmailPass)) {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ok: false,
        error: 'invalid_app_password_format',
        message: `GMAIL_APP_PASSWORD has ${gmailPass.length} characters. Paste the exact 16-letter Google App Password generated for ${gmailUser}.`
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
      body: JSON.stringify({ ok: false, error: 'invalid_json' })
    };
  }

  const toEmail = String(payload.email || '').trim().toLowerCase();
  const toName = String(payload.name || 'User').trim();
  const otpCode = String(payload.otp || '').trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail) || !/^\d{6}$/.test(otpCode)) {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({ ok: false, error: 'invalid_input' })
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
      body: JSON.stringify({ ok: true, sentTo: toEmail })
    };
  } catch (err) {
    console.error('[SmritiCare Netlify OTP] Failed to send email:', err?.message || err);
    return {
      statusCode: 502,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ok: false,
        error: 'smtp_send_failed',
        message: 'Gmail SMTP rejected the request. Check GMAIL_USER and GMAIL_APP_PASSWORD in Netlify settings.'
      })
    };
  }
}
