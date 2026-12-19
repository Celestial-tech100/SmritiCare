import { useState, useEffect } from 'react';
import Header from './components/Header';
import HomePage from './components/HomePage';
import AuthPage from './components/AuthPage';
import PatientDashboard from './components/PatientDashboard';
import DinCharya from './components/games/DinCharya';
import TasveerPehchano from './components/games/TasveerPehchano';
import SmritiMel from './components/games/SmritiMel';
import LeftRightRecall from './components/games/LeftRightRecall';
import RouteMapGame from './components/games/RouteMapGame';
import CaregiverPin from './components/CaregiverPin';
import CaregiverPortal from './components/CaregiverPortal';
import AdminDashboard from './components/AdminDashboard';
import DoctorDashboard from './components/DoctorDashboard';
import ProfilePage from './components/ProfilePage';
import BillingPortal from './components/BillingPortal';
import SOSModal from './components/SOSModal';
import { translations } from './utils/translations';
import { speech } from './utils/speech';
import { clearSession, getGuidanceList, getSession, getUsers } from './utils/auth';
import { getConsultations, getInvoices } from './utils/billing';
import { hydrateDatabase } from './utils/db';
import {
  GAMES_CATALOG,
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
  const [fontSize, setFontSize] = useState('normal'); // 'normal', 'large', 'xlarge'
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

  // Sync font size class to document body
  useEffect(() => {
    document.body.classList.remove('font-large', 'font-xlarge');
    if (fontSize === 'large') document.body.classList.add('font-large');
    if (fontSize === 'xlarge') document.body.classList.add('font-xlarge');
  }, [fontSize]);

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
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: 'var(--bg-cream)' }}>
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
      />

      {unlockBanner && (
        <div style={{
          backgroundColor: '#1E123B',
          color: '#FDE68A',
          borderBottom: '3px solid #E89C19',
          padding: '12px 20px',
          textAlign: 'center',
          fontWeight: '800',
          fontSize: '17px'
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
        {currentScreen === 'dashboard' && (
          <PatientDashboard
            t={t}
            lang={lang}
            carePlan={activePatientUser?.carePlan || 'Smriti Basic'}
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
      </main>

      {/* Reassuring Footer */}
      <footer style={{
        textAlign: 'center',
        padding: '20px 16px',
        color: 'var(--text-muted)',
        fontSize: '14px',
        borderTop: '1px solid var(--border-soft)',
        backgroundColor: 'white'
      }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <span>🪔 <strong>{t.appName}</strong> • {lang === 'hi' ? 'स्मार्ट इंडिया हैकाथॉन (SIH 2026) के लिए समर्पित' : 'Dedicated for Smart India Hackathon (SIH 2026)'}</span>
          <span>{lang === 'hi' ? 'बुजुर्गों और देखभालकर्ताओं का सच्चा मित्र' : 'Empowering Elderly Care & Family Caregivers'}</span>
        </div>
      </footer>

      {/* Emergency SOS Simulation Modal */}
      <SOSModal
        isOpen={isSOSOpen}
        onClose={() => setIsSOSOpen(false)}
        t={t}
        lang={lang}
      />
    </div>
  );
}
