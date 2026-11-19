import React from 'react';
import { sound } from '../utils/audio';

export default function SOSModal({ isOpen, onClose, t, lang }) {
  if (!isOpen) return null;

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
          fontSize: '44px',
          margin: '0 auto 20px',
          border: '3px solid var(--alert-red)'
        }}>
          🚨
        </div>

        <h2 style={{
          fontSize: 'clamp(26px, 4vw, 32px)',
          color: 'var(--alert-red)',
          margin: '0 0 12px',
          fontWeight: '800'
        }}>
          {t.emergencyModalTitle}
        </h2>

        <p style={{
          fontSize: 'clamp(18px, 2.5vw, 22px)',
          color: 'var(--text-dark)',
          lineHeight: '1.6',
          marginBottom: '24px'
        }}>
          {t.emergencyModalDesc}
        </p>

        {/* Dispatch Simulation Status */}
        <div style={{
          backgroundColor: '#F8F9FA',
          borderRadius: '16px',
          padding: '16px',
          textAlign: 'left',
          marginBottom: '28px',
          border: '1px solid #E0E0E0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #EEE' }}>
            <span style={{ fontWeight: 'bold' }}>👤 {lang === 'hi' ? 'राहुल (बेटा)' : 'Rahul (Son)'}</span>
            <span style={{ color: 'var(--success-green)', fontWeight: 'bold' }}>📞 {lang === 'hi' ? 'कॉल जारी...' : 'Dialing...'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #EEE' }}>
            <span style={{ fontWeight: 'bold' }}>🩺 {lang === 'hi' ? 'डॉ. वर्मा (फैमिली डॉक्टर)' : 'Dr. Verma (Clinic)'}</span>
            <span style={{ color: 'var(--primary-purple)', fontWeight: 'bold' }}>📩 {lang === 'hi' ? 'संदेश भेजा गया' : 'SMS Alert Sent'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0' }}>
            <span style={{ fontWeight: 'bold' }}>📍 {lang === 'hi' ? 'लाइव जीपीएस लोकेशन' : 'GPS Location'}</span>
            <span style={{ color: 'var(--success-green)', fontWeight: 'bold' }}>✓ {lang === 'hi' ? 'साझा कर दी गई' : 'Shared (Home)'}</span>
          </div>
        </div>

        <button
          onClick={() => {
            sound.playCardFlip();
            onClose();
          }}
          className="elder-btn"
          style={{
            backgroundColor: 'var(--primary-purple)',
            color: 'white',
            width: '100%',
            fontSize: '20px'
          }}
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}
