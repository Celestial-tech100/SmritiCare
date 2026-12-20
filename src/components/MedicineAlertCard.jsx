import { useState } from 'react';
import { MED_SLOTS } from '../utils/patientProgress';
import { buildMedicineReminderMsg, buildMissedDoseMsg } from '../utils/alerts';
import AlertShareBar from './AlertShareBar';

// Quick bilingual WhatsApp / SMS Medicine Reminder & Missed-Dose Alert Card
export default function MedicineAlertCard({
  patientName = 'Patient',
  patientPhone = '',
  meds = {},
  medicines = [],
  lang = 'en'
}) {
  const [selectedSlot, setSelectedSlot] = useState('morning');
  const [alertType, setAlertType] = useState('reminder'); // 'reminder' | 'missed'
  const [customPhone, setCustomPhone] = useState(patientPhone || '');

  const slotMeta = MED_SLOTS.find((s) => s.key === selectedSlot) || MED_SLOTS[0];
  const slotData = meds?.[selectedSlot] || {};
  const slotMedNames = (medicines || [])
    .filter((m) => m.slot === selectedSlot)
    .map((m) => `${m.name}${m.dosage ? ` (${m.dosage})` : ''}`);

  const message = alertType === 'missed'
    ? buildMissedDoseMsg({
        patientName,
        slotLabel: lang === 'hi' ? slotMeta.labelHi : slotMeta.labelEn,
        scheduledTime: slotData.scheduled || slotMeta.defaultTime,
        medNames: slotMedNames,
        lang
      })
    : buildMedicineReminderMsg({
        patientName,
        slotLabel: lang === 'hi' ? slotMeta.labelHi : slotMeta.labelEn,
        scheduledTime: slotData.scheduled || slotMeta.defaultTime,
        medNames: slotMedNames,
        lang
      });

  return (
    <div style={{
      backgroundColor: 'white',
      borderRadius: '24px',
      padding: '24px',
      boxShadow: 'var(--shadow-sm)',
      border: '2px solid #BBF7D0'
    }}>
      <h3 style={{ margin: '0 0 4px', fontSize: 'calc(19px * var(--font-scale))', color: '#166534' }}>
        📲 {lang === 'hi' ? 'WhatsApp व SMS दवा अलर्ट' : 'WhatsApp & SMS Alerts'}
      </h3>
      <p style={{ margin: '0 0 14px', fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)' }}>
        {lang === 'hi'
          ? 'हिंदी या अंग्रेजी में दवा रिमाइंडर या छूटी हुई खुराक का अलर्ट तुरंत भेजें (बिना किसी API शुल्क के)।'
          : 'Send bilingual medicine reminders or missed-dose alerts directly via WhatsApp or SMS.'}
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', marginBottom: '12px' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {MED_SLOTS.map((slot) => (
            <button
              key={slot.key}
              type="button"
              onClick={() => setSelectedSlot(slot.key)}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: selectedSlot === slot.key ? '2px solid #16A34A' : '1px solid #CBD5E1',
                backgroundColor: selectedSlot === slot.key ? '#DCFCE7' : '#FFFFFF',
                color: selectedSlot === slot.key ? '#166534' : '#334155',
                fontWeight: '700',
                fontSize: 'calc(12.5px * var(--font-scale))',
                cursor: 'pointer'
              }}
            >
              {slot.icon} {lang === 'hi' ? slot.labelHi : slot.labelEn}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            onClick={() => setAlertType('reminder')}
            style={{
              padding: '6px 12px',
              borderRadius: '10px',
              border: alertType === 'reminder' ? '2px solid #4A2882' : '1px solid #CBD5E1',
              backgroundColor: alertType === 'reminder' ? '#F3E8FF' : '#FFFFFF',
              color: alertType === 'reminder' ? '#4A2882' : '#475569',
              fontWeight: '700',
              fontSize: 'calc(12.5px * var(--font-scale))',
              cursor: 'pointer'
            }}
          >
            ⏰ {lang === 'hi' ? 'रिमाइंडर' : 'Reminder'}
          </button>
          <button
            type="button"
            onClick={() => setAlertType('missed')}
            style={{
              padding: '6px 12px',
              borderRadius: '10px',
              border: alertType === 'missed' ? '2px solid #DC2626' : '1px solid #CBD5E1',
              backgroundColor: alertType === 'missed' ? '#FEE2E2' : '#FFFFFF',
              color: alertType === 'missed' ? '#991B1B' : '#475569',
              fontWeight: '700',
              fontSize: 'calc(12.5px * var(--font-scale))',
              cursor: 'pointer'
            }}
          >
            ⚠️ {lang === 'hi' ? 'छूटी दवा' : 'Missed Dose'}
          </button>
        </div>

        <input
          type="tel"
          value={customPhone}
          onChange={(e) => setCustomPhone(e.target.value)}
          placeholder={lang === 'hi' ? 'फ़ोन नंबर (वैकल्पिक)' : 'Phone # (optional)'}
          style={{
            padding: '7px 12px',
            borderRadius: '10px',
            border: '1.5px solid #CBD5E1',
            fontSize: 'calc(13px * var(--font-scale))',
            minWidth: '170px'
          }}
        />
      </div>

      <div style={{
        backgroundColor: '#F8FAFC',
        border: '1px solid #E2E8F0',
        borderRadius: '12px',
        padding: '12px 14px',
        marginBottom: '12px',
        whiteSpace: 'pre-line',
        fontSize: 'calc(13px * var(--font-scale))',
        color: '#1E293B',
        lineHeight: 1.5
      }}>
        {message}
      </div>

      <AlertShareBar phone={customPhone} message={message} lang={lang} />
    </div>
  );
}
