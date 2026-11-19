import React from 'react';
import { sound } from '../utils/audio';
import { speech } from '../utils/speech';

export default function Header({
  lang,
  setLang,
  t,
  fontSize,
  setFontSize,
  voiceEnabled,
  setVoiceEnabled,
  currentScreen,
  setCurrentScreen,
  onOpenSOS
}) {
  const toggleVoice = () => {
    const nextVal = !voiceEnabled;
    setVoiceEnabled(nextVal);
    sound.playCardFlip();
    if (nextVal) {
      speech.speak(lang === 'hi' ? 'बोलती स्मृति चालू है' : 'Voice guidance enabled', lang);
    }
  };

  const cycleFontSize = () => {
    sound.playCardFlip();
    if (fontSize === 'normal') setFontSize('large');
    else if (fontSize === 'large') setFontSize('xlarge');
    else setFontSize('normal');
  };

  const toggleLanguage = () => {
    const nextLang = lang === 'hi' ? 'en' : 'hi';
    setLang(nextLang);
    sound.playCardFlip();
    speech.speak(nextLang === 'hi' ? 'हिंदी भाषा चुनी गई' : 'English selected', nextLang);
  };

  return (
    <header style={{
      background: 'linear-gradient(135deg, var(--primary-purple) 0%, #35185A 100%)',
      color: 'white',
      padding: '16px 24px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
      position: 'relative',
      zIndex: 100
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        {/* Brand / Logo Area */}
        <div 
          onClick={() => {
            sound.playCardFlip();
            setCurrentScreen('dashboard');
          }}
          style={{ display: 'flex', alignItems: 'center', gap: '14px', cursor: 'pointer' }}
          title={t.patientView}
        >
          <div style={{
            fontSize: '38px',
            lineHeight: 1,
            filter: 'drop-shadow(0 0 10px rgba(255,193,7,0.6))',
            animation: 'goldenGlow 3s infinite'
          }}>
            🪔
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: 'clamp(24px, 3.5vw, 32px)', fontWeight: '800', letterSpacing: '0.5px' }}>
                {t.appName}
              </span>
              <span style={{ 
                backgroundColor: 'var(--accent-gold)', 
                color: 'var(--text-dark)', 
                fontSize: '11px', 
                fontWeight: '800', 
                padding: '3px 8px', 
                borderRadius: '8px', 
                letterSpacing: '1px' 
              }}>
                SIH 2026
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '13px', opacity: 0.85, fontWeight: '400' }}>
              {t.appTagline}
            </p>
          </div>
        </div>

        {/* Global Accessibility & Mode Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Emergency SOS Button */}
          {currentScreen !== 'caregiver' && currentScreen !== 'pin' && (
            <button
              onClick={() => {
                sound.playSOSAlert();
                onOpenSOS();
              }}
              style={{
                backgroundColor: 'var(--alert-red)',
                color: 'white',
                border: '2px solid white',
                borderRadius: '12px',
                padding: '8px 16px',
                fontWeight: 'bold',
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                boxShadow: '0 0 12px rgba(211,47,47,0.5)',
                animation: 'goldenGlow 2s infinite'
              }}
              title={t.emergencySOS}
            >
              <span style={{ fontSize: '18px' }}>🚨</span> {t.emergencySOS}
            </button>
          )}

          {/* Voice Narrator Toggle */}
          <button
            onClick={toggleVoice}
            style={{
              backgroundColor: voiceEnabled ? 'rgba(232, 156, 25, 0.25)' : 'rgba(255,255,255,0.1)',
              border: voiceEnabled ? '2px solid var(--accent-gold)' : '1px solid rgba(255,255,255,0.3)',
              color: 'white',
              borderRadius: '12px',
              padding: '8px 14px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600'
            }}
            title={voiceEnabled ? t.boltiSmritiOn : t.boltiSmritiOff}
          >
            {voiceEnabled ? '🔊 बोलती स्मृति' : '🔇 आवाज़ बंद'}
          </button>

          {/* Font Scaler Toggle */}
          <button
            onClick={cycleFontSize}
            style={{
              backgroundColor: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.3)',
              color: 'white',
              borderRadius: '12px',
              padding: '8px 12px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 'bold'
            }}
            title={t.fontSize}
          >
            {fontSize === 'normal' ? 'A (सामान्य)' : fontSize === 'large' ? 'A+ (बड़ा)' : 'A++ (विशाल)'}
          </button>

          {/* Hindi / English Toggle */}
          <button
            onClick={toggleLanguage}
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: 'var(--text-dark)',
              border: 'none',
              borderRadius: '12px',
              padding: '8px 16px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 'bold',
              boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
            }}
          >
            {lang === 'hi' ? 'English 🌐' : 'हिन्दी 🇮🇳'}
          </button>

          {/* Caregiver Portal Toggle */}
          {currentScreen !== 'caregiver' && currentScreen !== 'pin' && (
            <button
              onClick={() => {
                sound.playCardFlip();
                setCurrentScreen('pin');
              }}
              style={{
                backgroundColor: 'rgba(255,255,255,0.15)',
                color: 'white',
                border: '1px solid rgba(255,255,255,0.4)',
                borderRadius: '12px',
                padding: '8px 14px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
              title={t.caregiverPortal}
            >
              <span>🔒</span> {t.caregiverPortal}
            </button>
          )}

          {currentScreen === 'caregiver' && (
            <button
              onClick={() => {
                sound.playCardFlip();
                setCurrentScreen('dashboard');
              }}
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--text-dark)',
                border: 'none',
                borderRadius: '12px',
                padding: '8px 16px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 'bold'
              }}
            >
              ◀ {t.patientView}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
