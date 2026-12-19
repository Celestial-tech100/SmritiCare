// Per-patient Cognitive Health, 5-Game Progression & Medicine Timing Tracker (IndexedDB + localStorage)
import { pushPatientProgressToBackend, syncStoreToIndexedDB } from './db';

const PROGRESS_STORAGE_KEY = 'smriticare_patient_progress_v1';

export const GAMES_CATALOG = [
  {
    id: 1,
    key: 'dincharya',
    tier: 'beginner',
    tierLabelHi: 'शुरुआती (आसान)',
    tierLabelEn: 'Beginner (Easy)',
    titleHi: '1. दिनचर्या क्रम',
    titleEn: '1. Sequence Order',
    descHi: 'सुबह के दैनिक कार्यों को सही क्रम (1 से 4) में सजाएं',
    descEn: 'Arrange daily morning activities in the right 1-to-4 order',
    icon: '🌅',
    color: '#2E7D32'
  },
  {
    id: 2,
    key: 'tasveer',
    tier: 'intermediate',
    tierLabelHi: 'मध्यम (सामान्य)',
    tierLabelEn: 'Intermediate (Normal)',
    titleHi: '2. तस्वीर पहचानो',
    titleEn: '2. Family Vault',
    descHi: 'अपने प्रियजनों और पुरानी पारिवारिक यादों को पहचानें',
    descEn: 'Recognize loved ones & cherished heritage moments',
    icon: '📸',
    color: '#0288D1'
  },
  {
    id: 3,
    key: 'smritimel',
    tier: 'advanced',
    tierLabelHi: 'उन्नत (कठिन)',
    tierLabelEn: 'Advanced (Hard)',
    titleHi: '3. स्मृति मेल',
    titleEn: '3. Tile Match',
    descHi: '3D कार्ड पलटकर भारतीय प्रतीकों की जोड़ियां मिलाएं',
    descEn: 'Flip 3D cards and pair familiar North Indian symbols',
    icon: '🧩',
    color: '#4A2882'
  },
  {
    id: 4,
    key: 'leftright',
    tier: 'expert',
    tierLabelHi: 'विशेषज्ञ (Expert)',
    tierLabelEn: 'Expert',
    titleHi: '4. बायां–दायां चित्र स्मृति',
    titleEn: '4. Left–Right Thinking',
    descHi: '3 पन्नों पर बाईं व दाईं तस्वीरें देखें और याद करके बताएं',
    descEn: 'Study 3 pages of Left & Right pairs and recall Page 1',
    icon: '↔️',
    color: '#E89C19'
  },
  {
    id: 5,
    key: 'routemap',
    tier: 'master',
    tierLabelHi: 'मास्टर (Master)',
    tierLabelEn: 'Master',
    titleHi: '5. रास्ता मानचित्र (Route Map)',
    titleEn: '5. Route Map Challenge',
    descHi: '2 रास्ते सीखें और बिना नक्शे की मदद के रास्ता 1 व 2 पूरा करें',
    descEn: 'Learn 2 routes on random maps & navigate Route 1 then Route 2',
    icon: '🗺️',
    color: '#B45309'
  }
];

function createDefaultPatientState() {
  const today = new Date().toISOString().slice(0, 10);
  return {
    date: today,
    cognitiveHealth: 20, // Starts at 20%, increases as games are won & daily care is followed
    unlockedLevel: 1, // Game 1 unlocked; Games 2..5 unlock as patient wins & health increases
    highestTileRound: 1,
    highestRouteLevel: 1,
    winsByGame: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    meds: {
      morning: { taken: false, time: null, scheduled: '08:00 AM' },
      afternoon: { taken: false, time: null, scheduled: '01:30 PM' },
      night: { taken: false, time: null, scheduled: '08:30 PM' }
    },
    waterGlasses: 2,
    selectedMood: 'calm',
    sessions: []
  };
}

function readAllProgress() {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeAllProgress(all, syncPatientId = null) {
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(all));
    const rows = Object.entries(all).map(([id, data]) => ({ id, ...data }));
    syncStoreToIndexedDB('patientProgress', rows);
    if (syncPatientId && all[syncPatientId]) {
      pushPatientProgressToBackend(syncPatientId, all[syncPatientId]);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getPatientProgress(patientId = 'SC-PAT-101') {
  const all = readAllProgress();
  const base = createDefaultPatientState();
  const saved = all[patientId];
  if (!saved) {
    all[patientId] = base;
    writeAllProgress(all);
    return base;
  }
  const mergedWins = { ...base.winsByGame, ...(saved.winsByGame || {}) };
  const mergedTileRound = saved.highestTileRound || base.highestTileRound;
  let mergedUnlocked = saved.unlockedLevel || base.unlockedLevel;
  if (mergedUnlocked >= 4 && mergedTileRound < 5 && (mergedWins[4] || 0) === 0) {
    mergedUnlocked = 3;
  }

  return {
    ...base,
    ...saved,
    unlockedLevel: mergedUnlocked,
    highestTileRound: mergedTileRound,
    winsByGame: mergedWins,
    meds: {
      morning: { ...base.meds.morning, ...(saved.meds?.morning || {}) },
      afternoon: { ...base.meds.afternoon, ...(saved.meds?.afternoon || {}) },
      night: { ...base.meds.night, ...(saved.meds?.night || {}) }
    },
    sessions: Array.isArray(saved.sessions) ? saved.sessions : []
  };
}

export function savePatientProgress(patientId, nextState) {
  const all = readAllProgress();
  all[patientId] = nextState;
  writeAllProgress(all, patientId);
  return nextState;
}

export function togglePatientMedicine(patientId, slot) {
  const current = getPatientProgress(patientId);
  const slotObj = current.meds[slot];
  const nextTaken = !slotObj.taken;
  const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const healthDelta = nextTaken ? 3 : -3;
  const nextState = {
    ...current,
    cognitiveHealth: Math.max(10, Math.min(100, current.cognitiveHealth + healthDelta)),
    meds: {
      ...current.meds,
      [slot]: {
        ...slotObj,
        taken: nextTaken,
        time: nextTaken ? nowStr : null
      }
    }
  };
  return savePatientProgress(patientId, nextState);
}

export function incrementPatientWater(patientId) {
  const current = getPatientProgress(patientId);
  if (current.waterGlasses >= 8) return current;
  const nextState = {
    ...current,
    waterGlasses: current.waterGlasses + 1,
    cognitiveHealth: Math.min(100, current.cognitiveHealth + 1)
  };
  return savePatientProgress(patientId, nextState);
}

export function setPatientMood(patientId, mood) {
  const current = getPatientProgress(patientId);
  return savePatientProgress(patientId, { ...current, selectedMood: mood });
}

export function recordPatientGameWin(patientId, gameId, details = {}) {
  const current = getPatientProgress(patientId);
  const prevWins = current.winsByGame[gameId] || 0;
  const nextWins = prevWins + 1;

  const nextHighestTileRound = details.tileRound
    ? Math.max(current.highestTileRound, details.tileRound)
    : current.highestTileRound;

  // Game 3 (Tile Match) must be completed at least till Level 5 to unlock Game 4
  const canUnlockNext = gameId === 3 ? nextHighestTileRound >= 5 : true;
  const nextUnlocked = canUnlockNext
    ? Math.min(5, Math.max(current.unlockedLevel, gameId + 1))
    : current.unlockedLevel;

  // Health rises meaningfully on first win (+16) and incrementally on repeat wins (+6)
  const healthGain = prevWins === 0 ? 16 : 6;
  const nextHealth = Math.min(100, current.cognitiveHealth + healthGain);

  const gameMeta = GAMES_CATALOG.find((g) => g.id === gameId);
  const sessionEntry = {
    id: `SES-${Date.now()}`,
    gameId,
    gameTitle: gameMeta?.titleEn || `Game ${gameId}`,
    tier: gameMeta?.tier || 'beginner',
    summary: details.summary || 'Completed',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    date: new Date().toISOString().slice(0, 10)
  };

  const nextState = {
    ...current,
    cognitiveHealth: nextHealth,
    unlockedLevel: nextUnlocked,
    highestTileRound: nextHighestTileRound,
    highestRouteLevel: details.routeLevel
      ? Math.max(current.highestRouteLevel, details.routeLevel)
      : current.highestRouteLevel,
    winsByGame: {
      ...current.winsByGame,
      [gameId]: nextWins
    },
    sessions: [sessionEntry, ...current.sessions].slice(0, 20)
  };

  return {
    progress: savePatientProgress(patientId, nextState),
    unlockedNewGame: nextUnlocked > current.unlockedLevel ? nextUnlocked : null
  };
}
