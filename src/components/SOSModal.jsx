import { useEffect, useState } from 'react';
import { sound } from '../utils/audio';
import { buildSosAlertMsg } from '../utils/alerts';
import AlertShareBar from './AlertShareBar';

export default function SOSModal({ isOpen, onClose, t, lang, patientLocation, patientName = 'Patient', emergencyPhone = '' }) {
  const [liveCoords, setLiveCoords] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    if (typeof patientLocation?.lastLat === 'number' && typeof patientLocation?.lastLng === 'number') {
      return;
    }
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLiveCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        // Keep graceful fallback if permission is denied
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }, [isOpen, patientLocation]);

  if (!isOpen) return null;

  const lat = (typeof patientLocation?.lastLat === 'number' ? patientLocation.lastLat : null) ??
    (typeof patientLocation?.homeLat === 'number' ? patientLocation.homeLat : null) ??
    liveCoords?.lat ??
    null;
  const lng = (typeof patientLocation?.lastLng === 'number' ? patientLocation.lastLng : null) ??
    (typeof patientLocation?.homeLng === 'number' ? patientLocation.homeLng : null) ??
    liveCoords?.lng ??
    null;

  const hasCoords = typeof lat === 'number' && typeof lng === 'number';
  const mapsUrl = hasCoords ? `https://maps.google.com/?q=${lat},${lng}` : null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '20px',
      backdropFilter: 'blur(5px)'
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '28px',
        maxWidth: '540px',
        width: '100%',
        padding: '36px 28px',
        textAlign: 'center',
        border: '4px solid var(--alert-red)',
        boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
        animation: 'bounceCelebration 0.4s ease-out'
      }}>
        <div style={{
          width: '84px',
          height: '84px',
          borderRadius: '50%',
          backgroundColor: 'var(--alert-red-soft)',
          color: 'var(--alert-red)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 'calc(44px * var(--font-scale))',
          margin: '0 auto 20px',
          border: '3px solid var(--alert-red)'
        }}>
          🚨
        </div>

        <h2 style={{
          fontSize: 'calc(clamp(26px, 4vw, 32px) * var(--font-scale))',
          color: 'var(--alert-red)',
          margin: '0 0 12px',
          fontWeight: '800'
        }}>
          {t.emergencyModalTitle}
        </h2>

        <p style={{
          fontSize: 'calc(clamp(18px, 2.5vw, 22px) * var(--font-scale))',
          color: 'var(--text-dark)',
          lineHeight: '1.6',
          marginBottom: '24px'
        }}>
          {t.emergencyModalDesc}
        </p>

        <div style={{
          backgroundColor: '#F8F9FA',
          borderRadius: '16px',
          padding: '16px',
          textAlign: 'left',
          marginBottom: '20px',
          border: '1px solid #E0E0E0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #EEE' }}>
            <span style={{ fontWeight: 'bold' }}>👤 {lang === 'hi' ? 'राहुल (बेटा)' : 'Caregiver / Family'}</span>
            <span style={{ color: 'var(--success-green)', fontWeight: 'bold' }}>📞 {lang === 'hi' ? 'कॉल जारी...' : 'Alerting...'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #EEE' }}>
            <span style={{ fontWeight: 'bold' }}>🩺 {lang === 'hi' ? 'डॉक्टर क्लिनिक' : 'Consulting Doctor'}</span>
            <span style={{ color: 'var(--primary-purple)', fontWeight: 'bold' }}>📩 {lang === 'hi' ? 'संदेश भेजा गया' : 'Alert Ready'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 'bold' }}>📍 {lang === 'hi' ? 'लाइव जीपीएस लोकेशन' : 'Live GPS Location'}</span>
            {hasCoords ? (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#0288D1', fontWeight: '800', fontSize: 'calc(13px * var(--font-scale))', textDecoration: 'underline' }}
              >
                {lat.toFixed(4)}, {lng.toFixed(4)} ↗
              </a>
            ) : (
              <span style={{ color: 'var(--text-muted)', fontWeight: 'bold', fontSize: 'calc(13px * var(--font-scale))' }}>
                {lang === 'hi' ? 'GPS अनुमति प्रतीक्षित' : 'Allow GPS to attach pin'}
              </span>
            )}
          </div>
        </div>

        <div style={{
          backgroundColor: '#FEF2F2',
          borderRadius: '16px',
          padding: '12px 14px',
          marginBottom: '18px',
          border: '1px solid #FECACA',
          textAlign: 'left'
        }}>
          <div style={{ fontSize: 'calc(12.5px * var(--font-scale))', fontWeight: '800', color: '#991B1B', marginBottom: '8px' }}>
            📲 {lang === 'hi' ? 'तुरंत WhatsApp / SMS SOS भेजें:' : 'Send instant WhatsApp / SMS SOS:'}
          </div>
          <AlertShareBar
            phone={emergencyPhone}
            message={buildSosAlertMsg({ patientName, mapsUrl: mapsUrl || '', lang })}
            lang={lang}
            compact
          />
        </div>

        <button
          onClick={() => {
            sound.playCardFlip();
            onClose();
          }}
          className="elder-btn"
          style={{
            backgroundColor: 'var(--alert-red)',
            color: 'white',
            width: '100%',
            fontSize: 'calc(20px * var(--font-scale))'
          }}
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}
