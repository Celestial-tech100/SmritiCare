import { useState, useEffect } from 'react';
import Header from './components/Header';
import HomePage from './components/HomePage';
import AuthPage from './components/AuthPage';
import PatientDashboard from './components/PatientDashboard';
import SmritiMel from './components/games/SmritiMel';
import TasveerPehchano from './components/games/TasveerPehchano';
import DinCharya from './components/games/DinCharya';
import CaregiverPin from './components/CaregiverPin';
import CaregiverPortal from './components/CaregiverPortal';
import AdminDashboard from './components/AdminDashboard';
import SOSModal from './components/SOSModal';
import { translations } from './utils/translations';
import { speech } from './utils/speech';
import { clearSession, getSession } from './utils/auth';

function getScreenForRole(role) {
  if (role === 'admin') return 'admin';
  if (role === 'caregiver') return 'caregiver';
  return 'dashboard';
}

export default function App() {
  const [lang, setLang] = useState('hi'); // Default Hindi for North Indian localized experience
  const [fontSize, setFontSize] = useState('normal'); // 'normal', 'large', 'xlarge'
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [currentUser, setCurrentUser] = useState(() => getSession());
  const [currentScreen, setCurrentScreen] = useState(() => {
    const existing = getSession();
    return existing ? getScreenForRole(existing.role) : 'home';
  });
  const [authIntent, setAuthIntent] = useState({ mode: 'login', role: 'patient' });
  const [isSOSOpen, setIsSOSOpen] = useState(false);

  // Patient Daily Trackers
  const [meds, setMeds] = useState({
    morning: true,
    afternoon: false,
    night: false
  });
  const [waterGlasses, setWaterGlasses] = useState(5);
  const [selectedMood, setSelectedMood] = useState('calm');
  const [highestRound, setHighestRound] = useState(2);
  const [gameStatsHistory, setGameStatsHistory] = useState([
    { round: 1, moves: 4, seconds: 12, date: '10:15 AM' },
    { round: 2, moves: 6, seconds: 18, date: '11:00 AM' }
  ]);

  const t = translations[lang];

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

  const handleRecordGameStats = (stat) => {
    setGameStatsHistory((prev) => [stat, ...prev]);
  };

  const handleOpenAuth = (mode = 'login', role = 'patient') => {
    setAuthIntent({ mode, role });
    setCurrentScreen('auth');
  };

  const handleAuthSuccess = (user) => {
    setCurrentUser(user);
    setCurrentScreen(getScreenForRole(user.role));
  };

  const handleLogout = () => {
    clearSession();
    setCurrentUser(null);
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
        onLogout={handleLogout}
        onOpenSOS={() => setIsSOSOpen(true)}
      />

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
            meds={meds}
            setMeds={setMeds}
            waterGlasses={waterGlasses}
            setWaterGlasses={setWaterGlasses}
            selectedMood={selectedMood}
            setSelectedMood={setSelectedMood}
            highestRound={highestRound}
            onStartGame={(gameType) => setCurrentScreen(gameType)}
          />
        )}

        {currentScreen === 'smritimel' && (
          <SmritiMel
            t={t}
            lang={lang}
            highestRound={highestRound}
            setHighestRound={setHighestRound}
            onEndGame={() => setCurrentScreen('dashboard')}
            onRecordGameStats={handleRecordGameStats}
          />
        )}

        {currentScreen === 'tasveer' && (
          <TasveerPehchano
            t={t}
            lang={lang}
            onEndGame={() => setCurrentScreen('dashboard')}
          />
        )}

        {currentScreen === 'dincharya' && (
          <DinCharya
            t={t}
            lang={lang}
            onEndGame={() => setCurrentScreen('dashboard')}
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
            t={t}
            lang={lang}
            meds={meds}
            waterGlasses={waterGlasses}
            selectedMood={selectedMood}
            highestRound={highestRound}
            gameStatsHistory={gameStatsHistory}
            onReturnToPatient={() => setCurrentScreen('dashboard')}
          />
        )}

        {currentScreen === 'admin' && (
          <AdminDashboard
            t={t}
            lang={lang}
            currentUser={currentUser}
            onOpenCaregiverPreview={() => setCurrentScreen('caregiver')}
            onOpenPatientPreview={() => setCurrentScreen('dashboard')}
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
