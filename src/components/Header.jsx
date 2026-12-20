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
  currentUser,
  onGoHome,
  onOpenProfile,
  onOpenBilling,
  onLogout,
  onOpenSOS,
  notificationCount = 0,
  notificationLabel = ''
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
      background: 'linear-gradient(135deg, #512DA8 0%, #3A1E7E 100%)',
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
            if (currentUser?.role === 'admin') setCurrentScreen('admin');
            else if (currentUser?.role === 'doctor') setCurrentScreen('doctor');
            else if (currentUser?.role === 'caregiver') setCurrentScreen('caregiver');
            else setCurrentScreen('dashboard');
          }}
          style={{ display: 'flex', alignItems: 'center', gap: '14px', cursor: 'pointer' }}
          title={t.appName}
        >
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '14px',
            backgroundColor: '#FFFFFF',
            border: '2px solid #FBC02D',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            padding: '3px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.22)',
            flexShrink: 0
          }}>
            <img
              src="/smriticare-icon.png"
              alt="SmritiCare Logo"
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 'calc(clamp(22px, 3vw, 30px) * var(--font-scale))', fontWeight: '800', letterSpacing: '0.5px' }}>
                {t.appName}
              </span>
              {currentUser && (
                <span style={{
                  backgroundColor: currentUser.isSuperAdmin ? '#E89C19' : 'rgba(255,255,255,0.16)',
                  color: currentUser.isSuperAdmin ? '#170E2E' : '#FDE68A',
                  border: '1px solid rgba(253, 230, 138, 0.45)',
                  fontSize: 'calc(11px * var(--font-scale))',
                  fontWeight: '800',
                  padding: '3px 9px',
                  borderRadius: '999px',
                  letterSpacing: '0.5px'
                }}>
                  {currentUser.isSuperAdmin
                    ? `👑 ${currentUser.id} • SUPER ADMIN`
                    : `${currentUser.id} • ${currentUser.role.toUpperCase()}`}
                </span>
              )}
            </div>
            <p style={{ margin: 0, fontSize: 'calc(13px * var(--font-scale))', opacity: 0.85, fontWeight: '400' }}>
              {currentUser ? currentUser.name : t.appTagline}
            </p>
          </div>
        </div>

        {/* Global Accessibility & Mode Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Live Notification Badge (Pending Approvals / Overdue Meds) */}
          {notificationCount > 0 && (
            <span
              title={notificationLabel}
              style={{
                backgroundColor: '#FEF3C7',
                color: '#92400E',
                border: '1.5px solid #F59E0B',
                borderRadius: '999px',
                padding: '6px 12px',
                fontWeight: '800',
                fontSize: 'calc(12px * var(--font-scale))',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              🔔 {notificationCount}
            </span>
          )}

          {/* Emergency SOS Button */}
          {currentScreen !== 'caregiver' && currentScreen !== 'pin' && currentScreen !== 'admin' && currentScreen !== 'doctor' && (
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
                fontSize: 'calc(14px * var(--font-scale))',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                boxShadow: '0 0 12px rgba(211,47,47,0.5)',
                animation: 'goldenGlow 2s infinite'
              }}
              title={t.emergencySOS}
            >
              <span style={{ fontSize: 'calc(18px * var(--font-scale))' }}>🚨</span> {t.emergencySOS}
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
              fontSize: 'calc(14px * var(--font-scale))',
              fontWeight: '600'
            }}
            title={voiceEnabled ? t.boltiSmritiOn : t.boltiSmritiOff}
          >
            {voiceEnabled
              ? (lang === 'hi' ? '🔊 बोलती स्मृति' : '🔊 Voice On')
              : (lang === 'hi' ? '🔇 आवाज़ बंद' : '🔇 Voice Off')}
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
              fontSize: 'calc(14px * var(--font-scale))',
              fontWeight: 'bold'
            }}
            title={t.fontSize}
          >
            {fontSize === 'normal'
              ? (lang === 'hi' ? 'A (सामान्य)' : 'A (Normal)')
              : fontSize === 'large'
                ? (lang === 'hi' ? 'A+ (बड़ा)' : 'A+ (Large)')
                : (lang === 'hi' ? 'A++ (विशाल)' : 'A++ (X-Large)')}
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
              fontSize: 'calc(14px * var(--font-scale))',
              fontWeight: 'bold',
              boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
            }}
          >
            {lang === 'hi' ? 'English 🌐' : 'हिन्दी 🇮🇳'}
          </button>

          {/* Caregiver Portal Toggle (for Patient shared tablet mode) */}
          {currentScreen === 'dashboard' && (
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
                fontSize: 'calc(14px * var(--font-scale))',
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

          {currentScreen === 'caregiver' && currentUser?.role !== 'admin' && currentUser?.role !== 'doctor' && (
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
                fontSize: 'calc(14px * var(--font-scale))',
                fontWeight: 'bold'
              }}
            >
              ◀ {t.patientView}
            </button>
          )}

          {currentUser?.role === 'doctor' && currentScreen !== 'doctor' && (
            <button
              onClick={() => {
                sound.playCardFlip();
                setCurrentScreen('doctor');
              }}
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--text-dark)',
                border: 'none',
                borderRadius: '12px',
                padding: '8px 16px',
                cursor: 'pointer',
                fontSize: 'calc(14px * var(--font-scale))',
                fontWeight: 'bold'
              }}
            >
              ◀ {lang === 'hi' ? 'डॉक्टर पैनल' : 'Doctor Portal'}
            </button>
          )}

          {currentUser?.role === 'admin' && currentScreen !== 'admin' && (
            <button
              onClick={() => {
                sound.playCardFlip();
                setCurrentScreen('admin');
              }}
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--text-dark)',
                border: 'none',
                borderRadius: '12px',
                padding: '8px 16px',
                cursor: 'pointer',
                fontSize: 'calc(14px * var(--font-scale))',
                fontWeight: 'bold'
              }}
            >
              ◀ {lang === 'hi' ? 'प्रशासक पैनल' : 'Admin Panel'}
            </button>
          )}

          {/* Profile Info Page Button */}
          {currentUser && (
            <button
              onClick={() => {
                sound.playCardFlip();
                onOpenProfile();
              }}
              style={{
                backgroundColor: currentScreen === 'profile' ? 'var(--accent-gold)' : 'rgba(255,255,255,0.14)',
                color: currentScreen === 'profile' ? 'var(--text-dark)' : 'white',
                border: '1px solid rgba(255,255,255,0.35)',
                borderRadius: '12px',
                padding: '8px 12px',
                cursor: 'pointer',
                fontSize: 'calc(14px * var(--font-scale))',
                fontWeight: '700'
              }}
            >
              👤 {lang === 'hi' ? 'प्रोफ़ाइल' : 'Profile'}
            </button>
          )}

          {/* Fee & Billing Platform Button */}
          {currentUser && (
            <button
              onClick={() => {
                sound.playCardFlip();
                onOpenBilling();
              }}
              style={{
                backgroundColor: currentScreen === 'billing' ? 'var(--accent-gold)' : 'rgba(255,255,255,0.14)',
                color: currentScreen === 'billing' ? 'var(--text-dark)' : 'white',
                border: '1px solid rgba(255,255,255,0.35)',
                borderRadius: '12px',
                padding: '8px 12px',
                cursor: 'pointer',
                fontSize: 'calc(14px * var(--font-scale))',
                fontWeight: '700'
              }}
            >
              💳 {lang === 'hi' ? 'शुल्क' : 'Fees'}
            </button>
          )}

          {/* Homepage Shortcut */}
          <button
            onClick={() => {
              sound.playCardFlip();
              onGoHome();
            }}
            style={{
              backgroundColor: 'rgba(255,255,255,0.12)',
              color: 'white',
              border: '1px solid rgba(255,255,255,0.3)',
              borderRadius: '12px',
              padding: '8px 12px',
              cursor: 'pointer',
              fontSize: 'calc(14px * var(--font-scale))',
              fontWeight: '600'
            }}
          >
            🏠 {t.homeNavHome}
          </button>

          {/* Logout Button */}
          {currentUser && (
            <button
              onClick={() => {
                sound.playCardFlip();
                onLogout();
              }}
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.25)',
                color: '#FECACA',
                border: '1px solid rgba(252, 165, 165, 0.5)',
                borderRadius: '12px',
                padding: '8px 14px',
                cursor: 'pointer',
                fontSize: 'calc(14px * var(--font-scale))',
                fontWeight: '700'
              }}
            >
              🚪 {t.logoutBtn}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
