import { lazy, Suspense, useState, useEffect } from 'react';
import Header from './components/Header';
import HomePage from './components/HomePage';
import AuthPage from './components/AuthPage';
import PatientDashboard from './components/PatientDashboard';
import SOSModal from './components/SOSModal';

// Code-split heavy portals and cognitive games to shrink initial bundle size
const DinCharya = lazy(() => import('./components/games/DinCharya'));
const TasveerPehchano = lazy(() => import('./components/games/TasveerPehchano'));
const SmritiMel = lazy(() => import('./components/games/SmritiMel'));
const LeftRightRecall = lazy(() => import('./components/games/LeftRightRecall'));
const RouteMapGame = lazy(() => import('./components/games/RouteMapGame'));
const CaregiverPin = lazy(() => import('./components/CaregiverPin'));
const CaregiverPortal = lazy(() => import('./components/CaregiverPortal'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const DoctorDashboard = lazy(() => import('./components/DoctorDashboard'));
const ProfilePage = lazy(() => import('./components/ProfilePage'));
const BillingPortal = lazy(() => import('./components/BillingPortal'));
import { translations } from './utils/translations';
import { speech } from './utils/speech';
import { clearSession, getGuidanceList, getSession, getUsers } from './utils/auth';
import { getConsultations, getInvoices } from './utils/billing';
import { hydrateDatabase } from './utils/db';
import {
  GAMES_CATALOG,
  getOverdueMedSlots,
  getPatientProgress,
  incrementPatientWater,
  recordPatientGameWin,
  setPatientMood,
  togglePatientMedicine
} from './utils/patientProgress';

function getScreenForRole(role) {
  if (role === 'admin') return 'admin';
  if (role === 'doctor') return 'doctor';
  if (role === 'caregiver') return 'caregiver';
  return 'dashboard';
}

export default function App() {
  const [lang, setLang] = useState('en'); // Default English; toggleable to Hindi anytime
  const [fontSize, setFontSize] = useState(() => {
    try {
      const saved = localStorage.getItem('smriticare_font_size');
      if (saved === 'large' || saved === 'xlarge' || saved === 'normal') return saved;
    } catch {
      // ignore storage errors
    }
    return 'normal';
  }); // 'normal', 'large', 'xlarge'
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [currentUser, setCurrentUser] = useState(() => getSession());
  const [currentScreen, setCurrentScreen] = useState(() => {
    const existing = getSession();
    return existing ? getScreenForRole(existing.role) : 'home';
  });
  const [authIntent, setAuthIntent] = useState({ mode: 'login', role: 'patient' });
  const [isSOSOpen, setIsSOSOpen] = useState(false);
  const [unlockBanner, setUnlockBanner] = useState('');
  const [inspectedUser, setInspectedUser] = useState(null);
  const [reportTargetPatientId, setReportTargetPatientId] = useState('SC-PAT-101');
  const [dbSyncTick, setDbSyncTick] = useState(0);

  const activePatientId = currentUser?.role === 'patient' ? currentUser.id : 'SC-PAT-101';
  const activePatientUser =
    currentUser?.role === 'patient'
      ? (getUsers().find((u) => u.id === currentUser.id) || currentUser)
      : (getUsers().find((u) => u.id === activePatientId) || null);
  const [patientProgress, setPatientProgress] = useState(() => getPatientProgress(activePatientId));

  const t = translations[lang];

  // Live top-bar notification badge count (Pending Approvals for Super Admin / Overdue Doses for Patient & Caregiver)
  const pendingApprovalCount = currentUser?.isSuperAdmin
    ? getUsers().filter((u) => u.status === 'pending_approval' && (u.role === 'admin' || u.role === 'doctor')).length
    : 0;
  const overdueDoseCount = (currentUser?.role === 'patient' || currentUser?.role === 'caregiver')
    ? getOverdueMedSlots(patientProgress.meds, 30).length
    : 0;
  const notificationCount = currentUser?.isSuperAdmin ? pendingApprovalCount : overdueDoseCount;
  const notificationLabel = currentUser?.isSuperAdmin
    ? `${pendingApprovalCount} pending Admin/Doctor approval(s)`
    : `${overdueDoseCount} overdue medicine dose(s)`;

  // Hydrate persistent Database (Backend Server File DB + IndexedDB + LocalStorage) on startup
  useEffect(() => {
    let active = true;
    getUsers();
    getGuidanceList();
    getInvoices();
    getConsultations();
    hydrateDatabase().then((res) => {
      if (!active) return;
      if (res?.hydrated) {
        const refreshedSession = getSession();
        setCurrentUser(refreshedSession);
        const pid = refreshedSession?.role === 'patient' ? refreshedSession.id : 'SC-PAT-101';
        setPatientProgress(getPatientProgress(pid));
      }
      setDbSyncTick((tick) => tick + 1);
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync Voice Engine
  useEffect(() => {
    speech.setEnabled(voiceEnabled);
  }, [voiceEnabled]);

  // Sync font size class to document root & body and persist preference
  useEffect(() => {
    document.documentElement.classList.remove('font-large', 'font-xlarge');
    document.body.classList.remove('font-large', 'font-xlarge');
    if (fontSize === 'large') {
      document.documentElement.classList.add('font-large');
      document.body.classList.add('font-large');
    }
    if (fontSize === 'xlarge') {
      document.documentElement.classList.add('font-xlarge');
      document.body.classList.add('font-xlarge');
    }
    try {
      localStorage.setItem('smriticare_font_size', fontSize);
    } catch {
      // ignore storage errors
    }
  }, [fontSize]);

  // Zero-rerender interactive cursor spotlight coordinates (--mx, --my)
  useEffect(() => {
    const handleMove = (e) => {
      document.documentElement.style.setProperty('--mx', `${e.clientX}px`);
      document.documentElement.style.setProperty('--my', `${e.clientY}px`);
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);

  const handleToggleMed = (slot) => {
    setPatientProgress(togglePatientMedicine(activePatientId, slot));
  };

  const handleAddWater = () => {
    setPatientProgress(incrementPatientWater(activePatientId));
  };

  const handleSelectMood = (mood) => {
    setPatientProgress(setPatientMood(activePatientId, mood));
  };

  const handleGameWin = (gameId, details = {}) => {
    const { progress, unlockedNewGame } = recordPatientGameWin(activePatientId, gameId, details);
    setPatientProgress(progress);
    if (unlockedNewGame) {
      const nextGame = GAMES_CATALOG.find((g) => g.id === unlockedNewGame);
      if (nextGame) {
        const msg = lang === 'hi'
          ? `🎉 नया खेल खुल गया: ${nextGame.titleHi} (${nextGame.tierLabelHi})!`
          : `🎉 New Tier Unlocked: ${nextGame.titleEn} (${nextGame.tierLabelEn})!`;
        setUnlockBanner(msg);
        setTimeout(() => setUnlockBanner(''), 5000);
      }
    }
  };

  const handleOpenAuth = (mode = 'login', role = 'patient') => {
    setAuthIntent({ mode, role });
    setCurrentScreen('auth');
  };

  const handleAuthSuccess = (user) => {
    setCurrentUser(user);
    const pid = user.role === 'patient' ? user.id : 'SC-PAT-101';
    setPatientProgress(getPatientProgress(pid));
    setUnlockBanner('');
    setCurrentScreen(getScreenForRole(user.role));
  };

  const handleLogout = () => {
    clearSession();
    setCurrentUser(null);
    setUnlockBanner('');
    setCurrentScreen('home');
  };

  // Full-bleed dark-indigo Homepage and Auth views
  if (currentScreen === 'home') {
    return (
      <>
        <HomePage
          lang={lang}
          setLang={setLang}
          t={t}
          voiceEnabled={voiceEnabled}
          setVoiceEnabled={setVoiceEnabled}
          currentUser={currentUser}
          onOpenAuth={handleOpenAuth}
          onOpenPortal={() => setCurrentScreen(getScreenForRole(currentUser?.role))}
          onOpenSOS={() => setIsSOSOpen(true)}
        />
        <SOSModal
          isOpen={isSOSOpen}
          onClose={() => setIsSOSOpen(false)}
          t={t}
          lang={lang}
          patientUser={activePatientUser}
        />
      </>
    );
  }

  if (currentScreen === 'auth') {
    return (
      <AuthPage
        key={`${authIntent.mode}-${authIntent.role}`}
        t={t}
        lang={lang}
        setLang={setLang}
        initialMode={authIntent.mode}
        initialRole={authIntent.role}
        onAuthSuccess={handleAuthSuccess}
        onBackHome={() => setCurrentScreen('home')}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: 'transparent' }}>
      {/* Top Application Header */}
      <Header
        lang={lang}
        setLang={setLang}
        t={t}
        fontSize={fontSize}
        setFontSize={setFontSize}
        voiceEnabled={voiceEnabled}
        setVoiceEnabled={setVoiceEnabled}
        currentScreen={currentScreen}
        setCurrentScreen={setCurrentScreen}
        currentUser={currentUser}
        onGoHome={() => setCurrentScreen('home')}
        onOpenProfile={() => {
          setInspectedUser(null);
          setCurrentScreen('profile');
        }}
        onOpenBilling={() => setCurrentScreen('billing')}
        onLogout={handleLogout}
        onOpenSOS={() => setIsSOSOpen(true)}
        notificationCount={notificationCount}
        notificationLabel={notificationLabel}
      />

      {unlockBanner && (
        <div style={{
          backgroundColor: '#1E123B',
          color: '#FDE68A',
          borderBottom: '3px solid #E89C19',
          padding: '12px 20px',
          textAlign: 'center',
          fontWeight: '800',
          fontSize: 'calc(17px * var(--font-scale))'
        }}>
          {unlockBanner}
        </div>
      )}

      {/* Main View Area */}
      <main style={{
        flex: 1,
        padding: 'clamp(16px, 3.5vw, 36px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <Suspense fallback={<div style={{ padding: '40px', fontSize: 'calc(18px * var(--font-scale))', fontWeight: '700', color: 'var(--primary-purple)' }}>Loading...</div>}>
        {currentScreen === 'dashboard' && (
          <PatientDashboard
            t={t}
            lang={lang}
            patientId={activePatientId}
            carePlan={activePatientUser?.carePlan || 'Smriti Basic'}
            patientJoinedDate={activePatientUser?.createdAt || null}
            patientProgress={patientProgress}
            onToggleMed={handleToggleMed}
            onAddWater={handleAddWater}
            onSelectMood={handleSelectMood}
            onStartGame={(gameKey) => setCurrentScreen(gameKey)}
            onOpenBilling={() => setCurrentScreen('billing')}
          />
        )}

        {/* Game 1: Beginner (Easy) — Sequence Order */}
        {currentScreen === 'dincharya' && (
          <DinCharya
            t={t}
            lang={lang}
            onEndGame={() => setCurrentScreen('dashboard')}
            onWinGame={(details) => handleGameWin(1, details)}
          />
        )}

        {/* Game 2: Intermediate (Normal) — Family Vault */}
        {currentScreen === 'tasveer' && (
          <TasveerPehchano
            t={t}
            lang={lang}
            familyPhotos={patientProgress.familyPhotos || []}
            onEndGame={() => setCurrentScreen('dashboard')}
            onWinGame={(details) => handleGameWin(2, details)}
          />
        )}

        {/* Game 3: Advanced (Hard) — Tile Match */}
        {currentScreen === 'smritimel' && (
          <SmritiMel
            t={t}
            lang={lang}
            highestRound={patientProgress.highestTileRound}
            setHighestRound={() => {}}
            onEndGame={() => setCurrentScreen('dashboard')}
            onWinGame={(details) => handleGameWin(3, details)}
          />
        )}

        {/* Game 4: Expert — Left-Right Picture Thinking */}
        {currentScreen === 'leftright' && (
          <LeftRightRecall
            t={t}
            lang={lang}
            onEndGame={() => setCurrentScreen('dashboard')}
            onWinGame={(details) => handleGameWin(4, details)}
          />
        )}

        {/* Game 5: Master — Route Map */}
        {currentScreen === 'routemap' && (
          <RouteMapGame
            t={t}
            lang={lang}
            onEndGame={() => setCurrentScreen('dashboard')}
            onWinGame={(details) => handleGameWin(5, details)}
          />
        )}

        {currentScreen === 'pin' && (
          <CaregiverPin
            t={t}
            lang={lang}
            onCorrectPin={() => setCurrentScreen('caregiver')}
            onCancel={() => setCurrentScreen('dashboard')}
          />
        )}

        {currentScreen === 'caregiver' && (
          <CaregiverPortal
            key={`cg-${dbSyncTick}`}
            t={t}
            lang={lang}
            currentUser={currentUser}
            activePatientIdForSharedMode={currentUser?.role === 'patient' ? activePatientId : reportTargetPatientId}
            onReturnToPatient={() => setCurrentScreen('dashboard')}
            onOpenBilling={() => setCurrentScreen('billing')}
          />
        )}

        {currentScreen === 'doctor' && (
          <DoctorDashboard
            key={`doc-${dbSyncTick}`}
            lang={lang}
            currentUser={currentUser}
            onOpenClinicalReport={(pid) => {
              setReportTargetPatientId(pid || 'SC-PAT-101');
              setCurrentScreen('caregiver');
            }}
            onInspectProfile={(u) => {
              setInspectedUser(u);
              setCurrentScreen('profile');
            }}
            onOpenBilling={() => setCurrentScreen('billing')}
          />
        )}

        {currentScreen === 'admin' && (
          <AdminDashboard
            key={`adm-${dbSyncTick}`}
            t={t}
            lang={lang}
            currentUser={currentUser}
            onUserUpdated={(updatedUser) => {
              if (currentUser && updatedUser.id === currentUser.id) {
                setCurrentUser(updatedUser);
              }
            }}
            onOpenOwnProfile={() => {
              setInspectedUser(null);
              setCurrentScreen('profile');
            }}
            onOpenCaregiverPreview={() => setCurrentScreen('caregiver')}
            onOpenPatientPreview={() => setCurrentScreen('dashboard')}
            onInspectProfile={(u) => {
              setInspectedUser(u);
              setCurrentScreen('profile');
            }}
            onOpenBilling={() => setCurrentScreen('billing')}
          />
        )}

        {currentScreen === 'profile' && (
          <ProfilePage
            key={(inspectedUser || currentUser)?.id || 'profile'}
            lang={lang}
            user={inspectedUser || currentUser}
            viewerIsSuperAdmin={Boolean(currentUser?.isSuperAdmin)}
            onUserUpdated={(updatedUser) => {
              if (currentUser && updatedUser.id === currentUser.id) {
                setCurrentUser(updatedUser);
              }
              if (inspectedUser && updatedUser.id === inspectedUser.id) {
                setInspectedUser(updatedUser);
              }
            }}
            onBack={() => {
              setInspectedUser(null);
              setCurrentScreen(getScreenForRole(currentUser?.role));
            }}
          />
        )}

        {currentScreen === 'billing' && (
          <BillingPortal
            key={`bill-${dbSyncTick}`}
            lang={lang}
            currentUser={currentUser}
            onUserUpdated={(updatedUser) => {
              if (currentUser && updatedUser.id === currentUser.id) {
                setCurrentUser(updatedUser);
              }
            }}
            onBack={() => setCurrentScreen(getScreenForRole(currentUser?.role))}
          />
        )}
        </Suspense>
      </main>

      {/* Reassuring Footer */}
      <footer style={{
        textAlign: 'center',
        padding: '20px 16px',
        color: 'var(--text-muted)',
        fontSize: 'calc(14px * var(--font-scale))',
        borderTop: '1px solid var(--border-soft)',
        backgroundColor: 'white'
      }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <span>🪔 <strong>{t.appName}</strong> • © 2026 <strong>Divya H Kishore</strong> • {lang === 'hi' ? 'सर्वाधिकार सुरक्षित' : 'All Rights Reserved'}</span>
          <span>{lang === 'hi' ? 'बुजुर्गों और देखभालकर्ताओं का सच्चा मित्र' : 'Empowering Elderly Care & Family Caregivers'}</span>
        </div>
      </footer>

      {/* Emergency SOS Simulation Modal */}
      <SOSModal
        isOpen={isSOSOpen}
        onClose={() => setIsSOSOpen(false)}
        t={t}
        lang={lang}
        patientLocation={patientProgress.location}
        patientName={currentUser?.name?.split('(')[0].trim() || 'Patient'}
        emergencyPhone={currentUser?.emergencyContactPhone || ''}
      />
    </div>
  );
}
