import { useState } from 'react';
import { getSmsUrl, getWhatsAppUrl } from '../utils/alerts';

// Compact 1-click WhatsApp, SMS & Copy alert action bar
export default function AlertShareBar({
  phone = '',
  message = '',
  lang = 'en',
  compact = false
}) {
  const [copied, setCopied] = useState(false);

  const waUrl = getWhatsAppUrl(phone, message);
  const smsUrl = getSmsUrl(phone, message);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted browsers
    }
  };

  const btnBase = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: compact ? '7px 12px' : '9px 14px',
    borderRadius: '12px',
    fontSize: compact ? 'calc(12px * var(--font-scale))' : 'calc(13px * var(--font-scale))',
    fontWeight: '700',
    textDecoration: 'none',
    cursor: 'pointer',
    border: 'none',
    whiteSpace: 'nowrap'
  };

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        style={{ ...btnBase, backgroundColor: '#16A34A', color: 'white' }}
      >
        💬 WhatsApp
      </a>
      <a
        href={smsUrl}
        style={{ ...btnBase, backgroundColor: '#0288D1', color: 'white' }}
      >
        ✉️ SMS
      </a>
      <button
        type="button"
        onClick={handleCopy}
        style={{
          ...btnBase,
          backgroundColor: copied ? '#DCFCE7' : '#F1F5F9',
          color: copied ? '#166534' : '#334155',
          border: '1px solid #CBD5E1'
        }}
      >
        {copied ? (lang === 'hi' ? '✅ कॉपी हुआ' : '✅ Copied') : (lang === 'hi' ? '📋 कॉपी' : '📋 Copy')}
      </button>
    </div>
  );
}
