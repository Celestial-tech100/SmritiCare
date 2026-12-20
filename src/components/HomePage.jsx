import { sound } from '../utils/audio';
import { speech } from '../utils/speech';

export default function HomePage({
  lang,
  setLang,
  t,
  voiceEnabled,
  setVoiceEnabled,
  currentUser,
  onOpenAuth,
  onOpenPortal,
  onOpenSOS
}) {
  const toggleLanguage = () => {
    const nextLang = lang === 'hi' ? 'en' : 'hi';
    setLang(nextLang);
    sound.playCardFlip();
    speech.speak(nextLang === 'hi' ? 'हिंदी भाषा चुनी गई' : 'English selected', nextLang);
  };

  const toggleVoice = () => {
    const nextVal = !voiceEnabled;
    setVoiceEnabled(nextVal);
    sound.playCardFlip();
    if (nextVal) {
      speech.speak(lang === 'hi' ? 'बोलती स्मृति चालू है' : 'Voice guidance enabled', lang);
    }
  };

  const visualPillars = [
    {
      icon: '🪔',
      title: t.homeVisualPillar1Title,
      sub: t.homeVisualPillar1Sub,
      border: '2px solid #E89C19',
      glow: '0 0 24px rgba(232, 156, 25, 0.22)'
    },
    {
      icon: '🪷',
      title: t.homeVisualPillar2Title,
      sub: t.homeVisualPillar2Sub,
      border: '1.5px solid rgba(139, 92, 246, 0.35)',
      glow: 'none'
    },
    {
      icon: '🦚',
      title: t.homeVisualPillar3Title,
      sub: t.homeVisualPillar3Sub,
      border: '1.5px solid rgba(139, 92, 246, 0.35)',
      glow: 'none'
    },
    {
      icon: '🛕',
      title: t.homeVisualPillar4Title,
      sub: t.homeVisualPillar4Sub,
      border: '2px solid #8B5CF6',
      glow: '0 0 24px rgba(139, 92, 246, 0.22)'
    }
  ];

  const roleCards = [
    {
      role: 'patient',
      icon: '🧓',
      title: t.authRolePatient,
      demoId: 'SC-PAT-•••',
      desc: t.homeRolePatientDesc,
      accent: '#E89C19',
      pillBg: 'rgba(232, 156, 25, 0.16)',
      pillBorder: 'rgba(232, 156, 25, 0.5)'
    },
    {
      role: 'caregiver',
      icon: '🤝',
      title: t.authRoleCaregiver,
      demoId: 'SC-CG-•••',
      desc: t.homeRoleCaregiverDesc,
      accent: '#34D399',
      pillBg: 'rgba(52, 211, 153, 0.14)',
      pillBorder: 'rgba(52, 211, 153, 0.45)'
    },
    {
      role: 'doctor',
      icon: '🩺',
      title: t.authRoleDoctor,
      demoId: 'SC-DOC-•••',
      desc: t.homeRoleDoctorDesc,
      accent: '#38BDF8',
      pillBg: 'rgba(56, 189, 248, 0.14)',
      pillBorder: 'rgba(56, 189, 248, 0.45)'
    },
    {
      role: 'admin',
      icon: '🛡️',
      title: t.authRoleAdmin,
      demoId: 'SC-ADM-•••',
      desc: t.homeRoleAdminDesc,
      accent: '#A78BFA',
      pillBg: 'rgba(167, 139, 250, 0.16)',
      pillBorder: 'rgba(167, 139, 250, 0.45)'
    }
  ];

  return (
    <div style={{
      minHeight: '100vh',
      width: '100%',
      background: 'radial-gradient(620px circle at var(--mx) var(--my), rgba(251, 192, 45, 0.25), rgba(116, 80, 200, 0.26) 40%, rgba(81, 45, 168, 0.14) 66%, transparent 84%), linear-gradient(160deg, #3A1E7E 0%, #512DA8 52%, #2F1866 100%)',
      color: '#F8FAFC',
      padding: '24px clamp(16px, 4vw, 48px) 60px',
      position: 'relative',
      overflow: 'hidden'
    }}>
      <div style={{ maxWidth: '1180px', margin: '0 auto', position: 'relative', zIndex: 2 }}>

        {/* Top Rounded Pill Navigation Bar (Matching Uploaded Visual Style) */}
        <nav style={{
          backgroundColor: 'rgba(28, 18, 56, 0.85)',
          border: '1.5px solid rgba(139, 92, 246, 0.35)',
          borderRadius: '20px',
          padding: '14px 22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)',
          backdropFilter: 'blur(12px)',
          marginBottom: '42px'
        }}>
          {/* Brand Emblem */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              border: '2px solid #FBC02D',
              backgroundColor: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              padding: '3px',
              boxShadow: '0 0 16px rgba(251, 192, 45, 0.35)',
              flexShrink: 0
            }}>
              <img
                src="/smriticare-icon.png"
                alt="SmritiCare Logo"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
            <div>
              <div style={{ fontSize: 'calc(20px * var(--font-scale))', fontWeight: '800', letterSpacing: '0.4px', color: 'white' }}>
                {t.appName}
              </div>
              <div style={{ fontSize: 'calc(13px * var(--font-scale))', color: '#A78BFA' }}>
                {t.appTagline}
              </div>
            </div>
          </div>

          {/* Right Action Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={toggleLanguage}
              style={{
                backgroundColor: 'rgba(67, 41, 128, 0.5)',
                border: '1.5px solid rgba(167, 139, 250, 0.45)',
                color: '#E9D5FF',
                borderRadius: '999px',
                padding: '8px 18px',
                fontSize: 'calc(14px * var(--font-scale))',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              {lang === 'hi' ? 'English 🌐' : 'Hindi 🌐'}
            </button>

            <button
              onClick={toggleVoice}
              style={{
                backgroundColor: voiceEnabled ? 'rgba(22, 101, 52, 0.45)' : 'rgba(255, 255, 255, 0.08)',
                border: voiceEnabled ? '1.5px solid #22C55E' : '1.5px solid rgba(255,255,255,0.2)',
                color: voiceEnabled ? '#86EFAC' : '#CBD5E1',
                borderRadius: '999px',
                padding: '8px 18px',
                fontSize: 'calc(14px * var(--font-scale))',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              {voiceEnabled ? 'Voice' : 'Muted'}
            </button>

            <button
              onClick={() => {
                sound.playSOSAlert();
                onOpenSOS();
              }}
              style={{
                backgroundColor: 'rgba(127, 29, 29, 0.45)',
                border: '1.5px solid #EF4444',
                color: '#FCA5A5',
                borderRadius: '999px',
                padding: '8px 18px',
                fontSize: 'calc(14px * var(--font-scale))',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              S.O.S
            </button>

            {currentUser ? (
              <button
                onClick={() => {
                  sound.playCardFlip();
                  onOpenPortal();
                }}
                style={{
                  backgroundColor: '#E89C19',
                  border: 'none',
                  color: '#1A1128',
                  borderRadius: '999px',
                  padding: '9px 20px',
                  fontSize: 'calc(14px * var(--font-scale))',
                  fontWeight: '800',
                  cursor: 'pointer',
                  boxShadow: '0 4px 16px rgba(232, 156, 25, 0.35)'
                }}
              >
                {currentUser.id} • {lang === 'hi' ? 'पोर्टल खोलें' : 'Open Portal'}
              </button>
            ) : (
              <button
                onClick={() => {
                  sound.playCardFlip();
                  onOpenAuth('login');
                }}
                style={{
                  backgroundColor: '#E89C19',
                  border: 'none',
                  color: '#1A1128',
                  borderRadius: '999px',
                  padding: '9px 20px',
                  fontSize: 'calc(14px * var(--font-scale))',
                  fontWeight: '800',
                  cursor: 'pointer',
                  boxShadow: '0 4px 16px rgba(232, 156, 25, 0.35)'
                }}
              >
                {t.homeNavLogin}
              </button>
            )}
          </div>
        </nav>

        {/* Hero Intro Strip */}
        <section style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '24px',
          marginBottom: '34px'
        }}>
          <div style={{ maxWidth: '680px' }}>
            <span style={{
              display: 'inline-block',
              backgroundColor: 'rgba(139, 92, 246, 0.2)',
              border: '1px solid rgba(167, 139, 250, 0.45)',
              color: '#DDD6FE',
              padding: '6px 14px',
              borderRadius: '999px',
              fontSize: 'calc(13px * var(--font-scale))',
              fontWeight: '700',
              marginBottom: '14px'
            }}>
              {t.homeHeroBadge}
            </span>
            <h1 style={{
              margin: '0 0 12px',
              fontSize: 'calc(clamp(28px, 4.2vw, 46px) * var(--font-scale))',
              lineHeight: 1.15,
              fontWeight: '800',
              color: 'white'
            }}>
              {t.homeHeroTitle}
            </h1>
            <p style={{
              margin: 0,
              fontSize: 'calc(clamp(16px, 2vw, 19px) * var(--font-scale))',
              color: '#CBD5E1',
              lineHeight: 1.6
            }}>
              {t.homeHeroSubtitle}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                sound.playCardFlip();
                onOpenAuth('login');
              }}
              style={{
                backgroundColor: '#E89C19',
                color: '#170E2E',
                border: 'none',
                borderRadius: '14px',
                padding: '14px 26px',
                fontSize: 'calc(16px * var(--font-scale))',
                fontWeight: '800',
                cursor: 'pointer',
                boxShadow: '0 8px 24px rgba(232, 156, 25, 0.3)'
              }}
            >
              🔑 {t.homeCtaPrimary}
            </button>
            <button
              onClick={() => {
                sound.playCardFlip();
                onOpenAuth('register');
              }}
              style={{
                backgroundColor: 'rgba(43, 28, 82, 0.8)',
                color: '#F8FAFC',
                border: '1.5px solid rgba(167, 139, 250, 0.5)',
                borderRadius: '14px',
                padding: '14px 24px',
                fontSize: 'calc(16px * var(--font-scale))',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              ✨ {t.homeCtaSecondary}
            </button>
          </div>
        </section>

        {/* Graphical Bento Showcase Template (Adapted from Uploaded Picture — No Open Game) */}
        <section style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '22px',
          marginBottom: '48px'
        }}>
          {/* Left Bento Panel: Visual Overview Pillars (Replaces Open Game) */}
          <div style={{
            backgroundColor: 'rgba(26, 17, 52, 0.9)',
            border: '1.5px solid rgba(139, 92, 246, 0.32)',
            borderRadius: '24px',
            padding: '24px',
            boxShadow: '0 16px 36px rgba(0, 0, 0, 0.35)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '20px',
              gap: '12px'
            }}>
              <h2 style={{ margin: 0, fontSize: 'calc(20px * var(--font-scale))', fontWeight: '800', color: 'white' }}>
                {t.homeVisualTitle}
              </h2>
              <span style={{
                backgroundColor: 'rgba(94, 53, 177, 0.45)',
                color: '#FBBF24',
                border: '1px solid rgba(251, 191, 36, 0.35)',
                padding: '5px 14px',
                borderRadius: '999px',
                fontSize: 'calc(12px * var(--font-scale))',
                fontWeight: '800'
              }}>
                © 2026
              </span>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '16px'
            }}>
              {visualPillars.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: 'rgba(36, 23, 72, 0.85)',
                    border: item.border,
                    boxShadow: item.glow,
                    borderRadius: '18px',
                    padding: '22px 14px',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: '132px'
                  }}
                >
                  <div style={{ fontSize: 'calc(36px * var(--font-scale))', lineHeight: 1, marginBottom: '12px' }}>
                    {item.icon}
                  </div>
                  <div style={{ fontSize: 'calc(14px * var(--font-scale))', fontWeight: '700', color: '#F8FAFC', marginBottom: '4px' }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: '#A5B4FC' }}>
                    {item.sub}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Bento Stack: Caregiver Telemetry Graph + Din-Charya + Tasveer Vault */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Top Telemetry Graph Card */}
            <div style={{
              backgroundColor: 'rgba(26, 17, 52, 0.9)',
              border: '1.5px solid rgba(139, 92, 246, 0.32)',
              borderRadius: '24px',
              padding: '24px',
              boxShadow: '0 16px 36px rgba(0, 0, 0, 0.35)',
              flex: 1
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '16px',
                gap: '12px'
              }}>
                <h2 style={{ margin: 0, fontSize: 'calc(20px * var(--font-scale))', fontWeight: '800', color: 'white' }}>
                  {t.homeTelemetryTitle}
                </h2>
                <span style={{ color: '#34D399', fontSize: 'calc(16px * var(--font-scale))', fontWeight: '800' }}>
                  {t.homeTelemetryBadge}
                </span>
              </div>

              {/* Smooth Golden Spline Chart matching the attached image */}
              <div style={{ width: '100%', height: '165px' }}>
                <svg viewBox="0 0 460 155" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                  <defs>
                    <linearGradient id="homeTelemetryArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
                    </linearGradient>
                    <filter id="goldLineGlow" x="-10%" y="-20%" width="120%" height="140%">
                      <feGaussianBlur stdDeviation="3" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {/* Dashed Grid Lines */}
                  {[30, 68, 106, 138].map((y, idx) => (
                    <line
                      key={idx}
                      x1="10"
                      y1={y}
                      x2="450"
                      y2={y}
                      stroke="rgba(148, 163, 184, 0.22)"
                      strokeWidth="1.5"
                      strokeDasharray="6 6"
                    />
                  ))}

                  {/* Subtle Area Under Curve */}
                  <path
                    d="M 24 128 C 90 112, 135 72, 228 72 C 308 72, 365 36, 434 22 L 434 138 L 24 138 Z"
                    fill="url(#homeTelemetryArea)"
                  />

                  {/* Glowing Golden Spline Curve */}
                  <path
                    d="M 24 128 C 90 112, 135 72, 228 72 C 308 72, 365 36, 434 22"
                    fill="none"
                    stroke="#FBBF24"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    filter="url(#goldLineGlow)"
                  />

                  {/* Midpoint Purple Node & End Gold Node */}
                  <circle cx="228" cy="72" r="7" fill="#8B5CF6" stroke="#1A1134" strokeWidth="2.5" />
                  <circle cx="434" cy="22" r="8" fill="#FBBF24" stroke="#1A1134" strokeWidth="2.5" />

                  {/* Day Axis Labels */}
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => (
                    <text
                      key={d}
                      x={24 + i * 68}
                      y="153"
                      fontSize="11"
                      fill="#94A3B8"
                      textAnchor="middle"
                    >
                      {d}
                    </text>
                  ))}
                </svg>
              </div>
            </div>

            {/* Bottom Two Split Cards */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '18px'
            }}>
              {/* Din-Charya Visual Card */}
              <div style={{
                backgroundColor: 'rgba(26, 17, 52, 0.9)',
                border: '1.5px solid rgba(139, 92, 246, 0.32)',
                borderRadius: '22px',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px'
              }}>
                <div>
                  <div style={{ fontSize: 'calc(20px * var(--font-scale))', fontWeight: '800', color: 'white', marginBottom: '4px' }}>
                    {lang === 'hi' ? 'दिनचर्या' : 'Din-Charya'}
                  </div>
                  <div style={{ fontSize: 'calc(14px * var(--font-scale))', color: '#94A3B8' }}>
                    {t.homeDinCharyaSub}
                  </div>
                </div>
                <div style={{
                  backgroundColor: 'rgba(94, 53, 177, 0.35)',
                  border: '1px solid rgba(139, 92, 246, 0.45)',
                  color: '#C4B5FD',
                  borderRadius: '10px',
                  padding: '8px 14px',
                  fontSize: 'calc(13px * var(--font-scale))',
                  fontWeight: '700',
                  textAlign: 'center'
                }}>
                  {t.homeDinCharyaPill}
                </div>
              </div>

              {/* Tasveer Vault Visual Card */}
              <div style={{
                backgroundColor: 'rgba(26, 17, 52, 0.9)',
                border: '1.5px solid rgba(139, 92, 246, 0.32)',
                borderRadius: '22px',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px'
              }}>
                <div>
                  <div style={{ fontSize: 'calc(20px * var(--font-scale))', fontWeight: '800', color: '#FBBF24', marginBottom: '4px' }}>
                    {t.homeVaultTitle}
                  </div>
                  <div style={{ fontSize: 'calc(14px * var(--font-scale))', color: '#94A3B8' }}>
                    {t.homeVaultSub}
                  </div>
                </div>
                <div style={{
                  backgroundColor: 'rgba(20, 83, 45, 0.45)',
                  border: '1px solid rgba(34, 197, 94, 0.4)',
                  color: '#86EFAC',
                  borderRadius: '10px',
                  padding: '8px 14px',
                  fontSize: 'calc(13px * var(--font-scale))',
                  fontWeight: '700',
                  textAlign: 'center'
                }}>
                  {t.homeVaultPill}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three Dedicated Role Portals Section */}
        <section>
          <div style={{ marginBottom: '22px' }}>
            <h2 style={{ margin: '0 0 6px', fontSize: 'calc(clamp(22px, 3vw, 30px) * var(--font-scale))', fontWeight: '800', color: 'white' }}>
              {t.homeRolesSectionTitle}
            </h2>
            <p style={{ margin: 0, fontSize: 'calc(16px * var(--font-scale))', color: '#94A3B8' }}>
              {t.homeRolesSectionSub}
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '20px'
          }}>
            {roleCards.map((card) => (
              <div
                key={card.role}
                style={{
                  backgroundColor: 'rgba(26, 17, 52, 0.88)',
                  border: `1.5px solid ${card.pillBorder}`,
                  borderRadius: '22px',
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '18px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ fontSize: 'calc(36px * var(--font-scale))' }}>{card.icon}</span>
                    <span style={{
                      backgroundColor: card.pillBg,
                      border: `1px solid ${card.pillBorder}`,
                      color: card.accent,
                      padding: '4px 12px',
                      borderRadius: '999px',
                      fontSize: 'calc(12px * var(--font-scale))',
                      fontWeight: '800'
                    }}>
                      ID: {card.demoId}
                    </span>
                  </div>
                  <h3 style={{ margin: '0 0 8px', fontSize: 'calc(21px * var(--font-scale))', fontWeight: '800', color: 'white' }}>
                    {card.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: 'calc(14px * var(--font-scale))', color: '#CBD5E1', lineHeight: 1.55 }}>
                    {card.desc}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => {
                      sound.playCardFlip();
                      onOpenAuth('login', card.role);
                    }}
                    style={{
                      flex: 1,
                      backgroundColor: card.accent,
                      color: '#111827',
                      border: 'none',
                      borderRadius: '12px',
                      padding: '10px 14px',
                      fontSize: 'calc(14px * var(--font-scale))',
                      fontWeight: '800',
                      cursor: 'pointer'
                    }}
                  >
                    {t.authLoginTab}
                  </button>
                  <button
                    onClick={() => {
                      sound.playCardFlip();
                      onOpenAuth('register', card.role);
                    }}
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.08)',
                      color: '#F8FAFC',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '12px',
                      padding: '10px 14px',
                      fontSize: 'calc(14px * var(--font-scale))',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    {t.authRegisterTab}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
