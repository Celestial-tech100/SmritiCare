// Per-patient Cognitive Health, 5-Game Progression, Family Photo Vault, Medicine List & Full Historical Tracker
// Persisted to localStorage + IndexedDB + backend file database (/api/db/progress/:patientId)
import { pushPatientProgressToBackend, syncStoreToIndexedDB } from './db';

const PROGRESS_STORAGE_KEY = 'smriticare_patient_progress_v1';

export const RELATION_OPTIONS = [
  { key: 'Grandchild', labelEn: 'Grandchild', labelHi: 'पोता / पोती', icon: '🧒' },
  { key: 'Son', labelEn: 'Son', labelHi: 'बेटा', icon: '👨' },
  { key: 'Daughter', labelEn: 'Daughter', labelHi: 'बेटी', icon: '👩' },
  { key: 'Wife', labelEn: 'Wife', labelHi: 'पत्नी', icon: '👵' },
  { key: 'Husband', labelEn: 'Husband', labelHi: 'पति', icon: '👴' },
  { key: 'Family', labelEn: 'Family', labelHi: 'परिवार', icon: '👨‍👩‍👧‍👦' },
  { key: 'Other', labelEn: 'Friend / Relative', labelHi: 'मित्र / रिश्तेदार', icon: '🤝' }
];

export const SAFE_ZONES_META = [
  { key: 'home', labelEn: 'Home', labelHi: 'घर', icon: '🏡', color: '#4A2882' },
  { key: 'hospital', labelEn: 'Hospital', labelHi: 'अस्पताल', icon: '🏥', color: '#0288D1' },
  { key: 'temple', labelEn: 'Temple', labelHi: 'मंदिर', icon: '🛕', color: '#D97706' }
];

export const MED_SLOTS = [
  { key: 'morning', labelEn: 'Morning Pill', labelHi: 'सुबह की दवा', defaultTime: '08:00 AM', icon: '🌅' },
  { key: 'afternoon', labelEn: 'Afternoon Pill', labelHi: 'दोपहर की दवा', defaultTime: '01:30 PM', icon: '☀️' },
  { key: 'night', labelEn: 'Night Pill', labelHi: 'रात की दवा', defaultTime: '08:30 PM', icon: '🌙' }
];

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

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

function normalizeIsoDate(value) {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

function createDefaultMeds() {
  return {
    morning: { taken: false, time: null, scheduled: '08:00 AM' },
    afternoon: { taken: false, time: null, scheduled: '01:30 PM' },
    night: { taken: false, time: null, scheduled: '08:30 PM' }
  };
}

function createDefaultPatientState(joinedDateFallback = null) {
  const today = getTodayIso();
  const joinedDate = normalizeIsoDate(joinedDateFallback) || today;
  const meds = createDefaultMeds();
  return {
    date: today,
    joinedDate,
    baselineHealth: 20,
    cognitiveHealth: 20,
    unlockedLevel: 1,
    highestTileRound: 1,
    highestRouteLevel: 1,
    winsByGame: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    meds,
    medicines: [], // Named prescriptions with dosage, slot, time, instructions & blister strip photo
    waterGlasses: 2,
    selectedMood: 'calm',
    sessions: [],
    behaviorLogs: [],
    doctorRemarks: { text: '', author: '', updatedAt: null },
    location: {
      homeLat: null,
      homeLng: null,
      safeRadiusMeters: 500,
      lastLat: null,
      lastLng: null,
      accuracyMeters: null,
      updatedAt: null,
      safeZones: {
        home: { lat: null, lng: null, address: '', radiusMeters: 500 },
        hospital: { lat: null, lng: null, address: '', radiusMeters: 500 },
        temple: { lat: null, lng: null, address: '', radiusMeters: 500 }
      }
    },
    familyPhotos: [], // Caregiver-uploaded real family photos for Tasveer Vault
    medHistory: {
      [today]: {
        date: today,
        morning: { ...meds.morning },
        afternoon: { ...meds.afternoon },
        night: { ...meds.night }
      }
    },
    dailyHistory: {
      [today]: {
        date: today,
        cognitiveHealth: 20,
        waterGlasses: 2,
        mood: 'calm',
        gameWins: 0
      }
    }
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

function snapshotDayToHistory(state, dateIso, gameWinsDelta = 0) {
  const safeDate = normalizeIsoDate(dateIso) || getTodayIso();
  const prevMedHistory = state.medHistory && typeof state.medHistory === 'object' ? state.medHistory : {};
  const prevDailyHistory = state.dailyHistory && typeof state.dailyHistory === 'object' ? state.dailyHistory : {};
  const existingDaySnap = prevDailyHistory[safeDate] || {
    date: safeDate,
    cognitiveHealth: state.cognitiveHealth,
    waterGlasses: state.waterGlasses,
    mood: state.selectedMood,
    gameWins: 0
  };

  return {
    medHistory: {
      ...prevMedHistory,
      [safeDate]: {
        date: safeDate,
        morning: { ...state.meds.morning },
        afternoon: { ...state.meds.afternoon },
        night: { ...state.meds.night }
      }
    },
    dailyHistory: {
      ...prevDailyHistory,
      [safeDate]: {
        date: safeDate,
        cognitiveHealth: state.cognitiveHealth,
        waterGlasses: state.waterGlasses,
        mood: state.selectedMood,
        gameWins: (existingDaySnap.gameWins || 0) + gameWinsDelta
      }
    }
  };
}

export function getPatientProgress(patientId = 'SC-PAT-101', joinedDateFallback = null) {
  const all = readAllProgress();
  const today = getTodayIso();
  const base = createDefaultPatientState(joinedDateFallback);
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

  const savedDate = normalizeIsoDate(saved.date) || today;
  const savedMeds = {
    morning: { ...base.meds.morning, ...(saved.meds?.morning || {}) },
    afternoon: { ...base.meds.afternoon, ...(saved.meds?.afternoon || {}) },
    night: { ...base.meds.night, ...(saved.meds?.night || {}) }
  };

  const mergedMedHistory = {
    ...(saved.medHistory && typeof saved.medHistory === 'object' ? saved.medHistory : {})
  };
  const mergedDailyHistory = {
    ...(saved.dailyHistory && typeof saved.dailyHistory === 'object' ? saved.dailyHistory : {})
  };

  if (!mergedMedHistory[savedDate]) {
    mergedMedHistory[savedDate] = {
      date: savedDate,
      morning: { ...savedMeds.morning },
      afternoon: { ...savedMeds.afternoon },
      night: { ...savedMeds.night }
    };
  }
  if (!mergedDailyHistory[savedDate]) {
    mergedDailyHistory[savedDate] = {
      date: savedDate,
      cognitiveHealth: saved.cognitiveHealth ?? 20,
      waterGlasses: saved.waterGlasses ?? 0,
      mood: saved.selectedMood || 'calm',
      gameWins: 0
    };
  }

  const isNewDay = savedDate !== today;
  const activeMeds = isNewDay ? createDefaultMeds() : savedMeds;
  const activeWater = isNewDay ? 0 : (saved.waterGlasses ?? 2);

  if (isNewDay && !mergedMedHistory[today]) {
    mergedMedHistory[today] = {
      date: today,
      morning: { ...activeMeds.morning },
      afternoon: { ...activeMeds.afternoon },
      night: { ...activeMeds.night }
    };
  }
  if (isNewDay && !mergedDailyHistory[today]) {
    mergedDailyHistory[today] = {
      date: today,
      cognitiveHealth: saved.cognitiveHealth ?? 20,
      waterGlasses: activeWater,
      mood: saved.selectedMood || 'calm',
      gameWins: 0
    };
  }

  const resolvedJoinedDate =
    normalizeIsoDate(saved.joinedDate) ||
    normalizeIsoDate(joinedDateFallback) ||
    Object.keys(mergedMedHistory).sort()[0] ||
    today;

  const normalized = {
    ...base,
    ...saved,
    date: today,
    joinedDate: resolvedJoinedDate,
    baselineHealth: typeof saved.baselineHealth === 'number' ? saved.baselineHealth : 20,
    unlockedLevel: mergedUnlocked,
    highestTileRound: mergedTileRound,
    winsByGame: mergedWins,
    meds: activeMeds,
    medicines: Array.isArray(saved.medicines) ? saved.medicines : [],
    waterGlasses: activeWater,
    sessions: Array.isArray(saved.sessions) ? saved.sessions : [],
    behaviorLogs: Array.isArray(saved.behaviorLogs) ? saved.behaviorLogs : [],
    doctorRemarks: saved.doctorRemarks && typeof saved.doctorRemarks === 'object'
      ? { text: saved.doctorRemarks.text || '', author: saved.doctorRemarks.author || '', updatedAt: saved.doctorRemarks.updatedAt || null }
      : { text: '', author: '', updatedAt: null },
    location: saved.location && typeof saved.location === 'object'
      ? {
          homeLat: typeof saved.location.homeLat === 'number' ? saved.location.homeLat : null,
          homeLng: typeof saved.location.homeLng === 'number' ? saved.location.homeLng : null,
          homeAddress: saved.location.homeAddress || '',
          safeRadiusMeters: typeof saved.location.safeRadiusMeters === 'number' ? saved.location.safeRadiusMeters : 500,
          lastLat: typeof saved.location.lastLat === 'number' ? saved.location.lastLat : null,
          lastLng: typeof saved.location.lastLng === 'number' ? saved.location.lastLng : null,
          accuracyMeters: typeof saved.location.accuracyMeters === 'number' ? saved.location.accuracyMeters : null,
          updatedAt: saved.location.updatedAt || null,
          safeZones: {
            home: {
              lat: saved.location.safeZones?.home?.lat ?? (typeof saved.location.homeLat === 'number' ? saved.location.homeLat : null),
              lng: saved.location.safeZones?.home?.lng ?? (typeof saved.location.homeLng === 'number' ? saved.location.homeLng : null),
              address: saved.location.safeZones?.home?.address || saved.location.homeAddress || '',
              radiusMeters: saved.location.safeZones?.home?.radiusMeters ?? saved.location.safeRadiusMeters ?? 500
            },
            hospital: {
              lat: typeof saved.location.safeZones?.hospital?.lat === 'number' ? saved.location.safeZones.hospital.lat : null,
              lng: typeof saved.location.safeZones?.hospital?.lng === 'number' ? saved.location.safeZones.hospital.lng : null,
              address: saved.location.safeZones?.hospital?.address || '',
              radiusMeters: typeof saved.location.safeZones?.hospital?.radiusMeters === 'number' ? saved.location.safeZones.hospital.radiusMeters : 500
            },
            temple: {
              lat: typeof saved.location.safeZones?.temple?.lat === 'number' ? saved.location.safeZones.temple.lat : null,
              lng: typeof saved.location.safeZones?.temple?.lng === 'number' ? saved.location.safeZones.temple.lng : null,
              address: saved.location.safeZones?.temple?.address || '',
              radiusMeters: typeof saved.location.safeZones?.temple?.radiusMeters === 'number' ? saved.location.safeZones.temple.radiusMeters : 500
            }
          }
        }
      : {
          homeLat: null, homeLng: null, homeAddress: '', safeRadiusMeters: 500,
          lastLat: null, lastLng: null, accuracyMeters: null, updatedAt: null,
          safeZones: {
            home: { lat: null, lng: null, address: '', radiusMeters: 500 },
            hospital: { lat: null, lng: null, address: '', radiusMeters: 500 },
            temple: { lat: null, lng: null, address: '', radiusMeters: 500 }
          }
        },
    familyPhotos: Array.isArray(saved.familyPhotos) ? saved.familyPhotos : [],
    medHistory: mergedMedHistory,
    dailyHistory: mergedDailyHistory
  };

  if (isNewDay) {
    all[patientId] = normalized;
    writeAllProgress(all, patientId);
  }

  return normalized;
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
  const today = getTodayIso();

  const healthDelta = nextTaken ? 3 : -3;
  const nextDraft = {
    ...current,
    date: today,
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
  const historyPatch = snapshotDayToHistory(nextDraft, today, 0);
  return savePatientProgress(patientId, { ...nextDraft, ...historyPatch });
}

export function incrementPatientWater(patientId) {
  const current = getPatientProgress(patientId);
  if (current.waterGlasses >= 8) return current;
  const today = getTodayIso();
  const nextDraft = {
    ...current,
    date: today,
    waterGlasses: current.waterGlasses + 1,
    cognitiveHealth: Math.min(100, current.cognitiveHealth + 1)
  };
  const historyPatch = snapshotDayToHistory(nextDraft, today, 0);
  return savePatientProgress(patientId, { ...nextDraft, ...historyPatch });
}

export function setPatientMood(patientId, mood) {
  const current = getPatientProgress(patientId);
  const today = getTodayIso();
  const nextDraft = { ...current, date: today, selectedMood: mood };
  const historyPatch = snapshotDayToHistory(nextDraft, today, 0);
  return savePatientProgress(patientId, { ...nextDraft, ...historyPatch });
}

export function recordPatientGameWin(patientId, gameId, details = {}) {
  const current = getPatientProgress(patientId);
  const prevWins = current.winsByGame[gameId] || 0;
  const nextWins = prevWins + 1;
  const today = getTodayIso();

  const nextHighestTileRound = details.tileRound
    ? Math.max(current.highestTileRound, details.tileRound)
    : current.highestTileRound;

  const canUnlockNext = gameId === 3 ? nextHighestTileRound >= 5 : true;
  const nextUnlocked = canUnlockNext
    ? Math.min(5, Math.max(current.unlockedLevel, gameId + 1))
    : current.unlockedLevel;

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
    date: today
  };

  const nextDraft = {
    ...current,
    date: today,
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
    sessions: [sessionEntry, ...current.sessions].slice(0, 100)
  };
  const historyPatch = snapshotDayToHistory(nextDraft, today, 1);

  return {
    progress: savePatientProgress(patientId, { ...nextDraft, ...historyPatch }),
    unlockedNewGame: nextUnlocked > current.unlockedLevel ? nextUnlocked : null
  };
}

// ---------- Medicine List & Pill Strip Photo CRUD (per patient, synced to DB) ----------

export function addPatientMedicine(patientId, medData) {
  const current = getPatientProgress(patientId);
  const slotMeta = MED_SLOTS.find((s) => s.key === medData.slot) || MED_SLOTS[0];
  const nowIso = new Date().toISOString();
  const newMed = {
    id: `MED-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: String(medData.name || '').trim(),
    dosage: String(medData.dosage || '').trim(),
    slot: slotMeta.key,
    scheduledTime: String(medData.scheduledTime || slotMeta.defaultTime).trim(),
    instructions: String(medData.instructions || '').trim(),
    stripImageData: medData.stripImageData || '',
    addedBy: String(medData.addedBy || 'Caregiver').trim(),
    createdAt: nowIso,
    updatedAt: nowIso
  };
  const nextMedicines = [...(current.medicines || []), newMed];
  return savePatientProgress(patientId, { ...current, medicines: nextMedicines });
}

export function updatePatientMedicine(patientId, medId, updates) {
  const current = getPatientProgress(patientId);
  const nextMedicines = (current.medicines || []).map((med) => {
    if (med.id !== medId) return med;
    const slotMeta = MED_SLOTS.find((s) => s.key === (updates.slot || med.slot)) || MED_SLOTS[0];
    return {
      ...med,
      name: String(updates.name ?? med.name).trim(),
      dosage: String(updates.dosage ?? med.dosage).trim(),
      slot: slotMeta.key,
      scheduledTime: String(updates.scheduledTime ?? med.scheduledTime ?? slotMeta.defaultTime).trim(),
      instructions: String(updates.instructions ?? med.instructions).trim(),
      stripImageData: updates.stripImageData !== undefined ? updates.stripImageData : med.stripImageData,
      updatedAt: new Date().toISOString()
    };
  });
  return savePatientProgress(patientId, { ...current, medicines: nextMedicines });
}

export function deletePatientMedicine(patientId, medId) {
  const current = getPatientProgress(patientId);
  const nextMedicines = (current.medicines || []).filter((med) => med.id !== medId);
  return savePatientProgress(patientId, { ...current, medicines: nextMedicines });
}

export function setPatientDoctorRemarks(patientId, { text, author }) {
  const current = getPatientProgress(patientId);
  const nextRemarks = {
    text: String(text || '').trim(),
    author: String(author || 'Consulting Doctor').trim(),
    updatedAt: new Date().toISOString().slice(0, 10)
  };
  return savePatientProgress(patientId, { ...current, doctorRemarks: nextRemarks });
}

// ---------- Real Browser GPS & Safe-Zone Geofence Helpers ----------

export function calculateDistanceMeters(lat1, lng1, lat2, lng2) {
  if ([lat1, lng1, lat2, lng2].some((v) => typeof v !== 'number' || Number.isNaN(v))) {
    return null;
  }
  const R = 6371000; // Earth radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function setPatientSafeZone(patientId, zoneKey, { lat, lng, radiusMeters = 500, address }) {
  const current = getPatientProgress(patientId);
  const prevLoc = current.location || {};
  const prevZones = prevLoc.safeZones || {
    home: { lat: null, lng: null, address: '', radiusMeters: 500 },
    hospital: { lat: null, lng: null, address: '', radiusMeters: 500 },
    temple: { lat: null, lng: null, address: '', radiusMeters: 500 }
  };
  const targetPrev = prevZones[zoneKey] || { lat: null, lng: null, address: '', radiusMeters: 500 };
  const updatedZone = {
    lat: typeof lat === 'number' ? lat : targetPrev.lat,
    lng: typeof lng === 'number' ? lng : targetPrev.lng,
    address: address !== undefined ? address : (targetPrev.address || ''),
    radiusMeters: Number(radiusMeters) || targetPrev.radiusMeters || 500
  };
  const nextZones = { ...prevZones, [zoneKey]: updatedZone };
  const nextLoc = {
    ...prevLoc,
    safeZones: nextZones,
    ...(zoneKey === 'home'
      ? {
          homeLat: updatedZone.lat,
          homeLng: updatedZone.lng,
          homeAddress: updatedZone.address,
          safeRadiusMeters: updatedZone.radiusMeters
        }
      : {})
  };
  return savePatientProgress(patientId, { ...current, location: nextLoc });
}

export function setPatientHomeSafeZone(patientId, { lat, lng, safeRadiusMeters = 500, homeAddress }) {
  return setPatientSafeZone(patientId, 'home', {
    lat,
    lng,
    radiusMeters: safeRadiusMeters,
    address: homeAddress
  });
}

export function evaluatePatientSafeZones(location) {
  if (!location || typeof location.lastLat !== 'number' || typeof location.lastLng !== 'number') {
    return { hasLive: false, insideZone: null, nearestZone: null, isOutsideAll: false };
  }
  const zones = location.safeZones || {};
  const configured = SAFE_ZONES_META.map((meta) => {
    const z = zones[meta.key] || (meta.key === 'home' ? { lat: location.homeLat, lng: location.homeLng, radiusMeters: location.safeRadiusMeters } : null);
    if (!z || typeof z.lat !== 'number' || typeof z.lng !== 'number') return null;
    const distance = calculateDistanceMeters(z.lat, z.lng, location.lastLat, location.lastLng);
    const radius = z.radiusMeters || 500;
    return { ...meta, ...z, distance, radius, inside: distance !== null && distance <= radius };
  }).filter(Boolean);

  if (configured.length === 0) {
    return { hasLive: true, insideZone: null, nearestZone: null, isOutsideAll: false };
  }
  configured.sort((a, b) => a.distance - b.distance);
  const insideZone = configured.find((z) => z.inside) || null;
  return {
    hasLive: true,
    insideZone,
    nearestZone: configured[0],
    isOutsideAll: !insideZone
  };
}

export function updatePatientLiveLocation(patientId, { lat, lng, accuracyMeters = null }) {
  const current = getPatientProgress(patientId);
  const prevLoc = current.location || {};
  const nextLoc = {
    ...prevLoc,
    lastLat: lat,
    lastLng: lng,
    accuracyMeters: typeof accuracyMeters === 'number' ? Math.round(accuracyMeters) : null,
    updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  };
  return savePatientProgress(patientId, { ...current, location: nextLoc });
}

function parseScheduledTimeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3]?.toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function getOverdueMedSlots(meds, graceMinutes = 30, nowDate = new Date()) {
  if (!meds) return [];
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const overdue = [];
  for (const meta of MED_SLOTS) {
    const slotInfo = meds[meta.key];
    if (!slotInfo || slotInfo.taken) continue;
    const schedMinutes = parseScheduledTimeToMinutes(slotInfo.scheduled || meta.defaultTime);
    if (schedMinutes === null) continue;
    const overdueBy = nowMinutes - schedMinutes;
    if (overdueBy >= graceMinutes) {
      overdue.push({
        key: meta.key,
        labelEn: meta.labelEn,
        labelHi: meta.labelHi,
        scheduled: slotInfo.scheduled || meta.defaultTime,
        overdueMinutes: overdueBy
      });
    }
  }
  return overdue;
}

// ---------- Family Photo Vault CRUD (per patient, saved to DB) ----------

export function getPatientFamilyPhotos(patientId) {
  const prog = getPatientProgress(patientId);
  return Array.isArray(prog.familyPhotos) ? prog.familyPhotos : [];
}

export function addPatientFamilyPhoto(patientId, photoData) {
  const current = getPatientProgress(patientId);
  const relMeta = RELATION_OPTIONS.find((r) => r.key === photoData.relation) || RELATION_OPTIONS[5];
  const nowIso = new Date().toISOString();
  const cleanName = String(photoData.personName || '').trim() || relMeta.labelEn;
  const newPhoto = {
    id: `PHO-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    imageData: photoData.imageData || '',
    relation: relMeta.key,
    relationHi: relMeta.labelHi,
    personName: cleanName,
    title: String(photoData.title || '').trim() || `${cleanName} (${relMeta.labelEn})`,
    question: String(photoData.question || '').trim() || 'Who is in this family photo?',
    hint: String(photoData.hint || '').trim() || `This is your beloved ${relMeta.labelEn.toLowerCase()}.`,
    story: String(photoData.story || '').trim() || `A cherished memory with ${cleanName} (${relMeta.labelEn}).`,
    distractors: Array.isArray(photoData.distractors)
      ? photoData.distractors.map((d) => String(d || '').trim()).filter(Boolean).slice(0, 2)
      : [],
    addedBy: String(photoData.addedBy || 'Caregiver').trim(),
    createdAt: nowIso,
    updatedAt: nowIso
  };
  const nextPhotos = [newPhoto, ...(current.familyPhotos || [])];
  return savePatientProgress(patientId, { ...current, familyPhotos: nextPhotos });
}

export function updatePatientFamilyPhoto(patientId, photoId, updates) {
  const current = getPatientProgress(patientId);
  const nextPhotos = (current.familyPhotos || []).map((photo) => {
    if (photo.id !== photoId) return photo;
    const relMeta = RELATION_OPTIONS.find((r) => r.key === (updates.relation || photo.relation)) || RELATION_OPTIONS[5];
    const cleanName = String(updates.personName ?? photo.personName).trim() || relMeta.labelEn;
    return {
      ...photo,
      ...updates,
      relation: relMeta.key,
      relationHi: relMeta.labelHi,
      personName: cleanName,
      title: String(updates.title ?? photo.title).trim() || `${cleanName} (${relMeta.labelEn})`,
      question: String(updates.question ?? photo.question).trim() || 'Who is in this family photo?',
      hint: String(updates.hint ?? photo.hint).trim() || `This is your beloved ${relMeta.labelEn.toLowerCase()}.`,
      story: String(updates.story ?? photo.story).trim() || `A cherished memory with ${cleanName} (${relMeta.labelEn}).`,
      distractors: Array.isArray(updates.distractors)
        ? updates.distractors.map((d) => String(d || '').trim()).filter(Boolean).slice(0, 2)
        : (photo.distractors || []),
      updatedAt: new Date().toISOString()
    };
  });
  return savePatientProgress(patientId, { ...current, familyPhotos: nextPhotos });
}

export function deletePatientFamilyPhoto(patientId, photoId) {
  const current = getPatientProgress(patientId);
  const nextPhotos = (current.familyPhotos || []).filter((photo) => photo.id !== photoId);
  return savePatientProgress(patientId, { ...current, familyPhotos: nextPhotos });
}

// ---------- Overall Clinic Tenure, Cumulative Improvement & Trend Series ----------

function diffDaysInclusive(startIso, endIso) {
  const start = new Date(`${startIso}T00:00:00`);
  const end = new Date(`${endIso}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diff = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff + 1);
}

function formatShortDate(iso) {
  try {
    const d = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return iso;
  }
}

export function computePatientOverallStats(patientIdOrProgress, joinedDateFallback = null) {
  const progress = typeof patientIdOrProgress === 'string'
    ? getPatientProgress(patientIdOrProgress, joinedDateFallback)
    : patientIdOrProgress;

  const today = getTodayIso();
  const medHistoryMap = progress?.medHistory && typeof progress.medHistory === 'object' ? progress.medHistory : {};
  const dailyHistoryMap = progress?.dailyHistory && typeof progress.dailyHistory === 'object' ? progress.dailyHistory : {};
  const sessions = Array.isArray(progress?.sessions) ? progress.sessions : [];

  const allDatesSet = new Set([
    ...Object.keys(medHistoryMap),
    ...Object.keys(dailyHistoryMap),
    ...sessions.map((s) => normalizeIsoDate(s.date)).filter(Boolean),
    today
  ]);

  const sortedDatesAsc = Array.from(allDatesSet).sort();
  const candidateJoins = [
    normalizeIsoDate(progress?.joinedDate),
    normalizeIsoDate(joinedDateFallback),
    sortedDatesAsc[0],
    today
  ].filter(Boolean).sort();
  const joinedDate = candidateJoins[0] || today;

  const daysWithSmritiCare = diffDaysInclusive(joinedDate, today);

  let totalScheduledDoses = 0;
  let totalTakenDoses = 0;
  const medDatesAsc = Object.keys(medHistoryMap).sort();

  const allMedHistoryDays = medDatesAsc.map((dateKey) => {
    const entry = medHistoryMap[dateKey];
    const m = Boolean(entry?.morning?.taken);
    const a = Boolean(entry?.afternoon?.taken);
    const n = Boolean(entry?.night?.taken);
    const takenCount = (m ? 1 : 0) + (a ? 1 : 0) + (n ? 1 : 0);
    totalScheduledDoses += 3;
    totalTakenDoses += takenCount;
    return {
      date: dateKey,
      label: dateKey === today ? 'Today' : dateKey,
      morning: m,
      afternoon: a,
      night: n,
      morningTime: entry?.morning?.time || null,
      afternoonTime: entry?.afternoon?.time || null,
      nightTime: entry?.night?.time || null,
      takenCount,
      adherencePercent: Math.round((takenCount / 3) * 100)
    };
  });

  if (allMedHistoryDays.length === 0 && progress?.meds) {
    const m = Boolean(progress.meds.morning?.taken);
    const a = Boolean(progress.meds.afternoon?.taken);
    const n = Boolean(progress.meds.night?.taken);
    const takenCount = (m ? 1 : 0) + (a ? 1 : 0) + (n ? 1 : 0);
    totalScheduledDoses = 3;
    totalTakenDoses = takenCount;
    allMedHistoryDays.push({
      date: today,
      label: 'Today',
      morning: m,
      afternoon: a,
      night: n,
      morningTime: progress.meds.morning?.time || null,
      afternoonTime: progress.meds.afternoon?.time || null,
      nightTime: progress.meds.night?.time || null,
      takenCount,
      adherencePercent: Math.round((takenCount / 3) * 100)
    });
  }

  const overallAdherencePercent = totalScheduledDoses > 0
    ? Math.round((totalTakenDoses / totalScheduledDoses) * 100)
    : 0;

  const recentMedDays = allMedHistoryDays.slice(-7);

  // Build chronological Trend Graph series across all tracked dates
  let lastKnownHealth = typeof progress?.baselineHealth === 'number' ? progress.baselineHealth : 20;
  const medByDate = new Map(allMedHistoryDays.map((d) => [d.date, d]));
  const trendPoints = sortedDatesAsc.map((dateKey) => {
    const snap = dailyHistoryMap[dateKey];
    if (snap && typeof snap.cognitiveHealth === 'number') {
      lastKnownHealth = snap.cognitiveHealth;
    } else if (dateKey === today && typeof progress?.cognitiveHealth === 'number') {
      lastKnownHealth = progress.cognitiveHealth;
    }
    const medDay = medByDate.get(dateKey);
    return {
      date: dateKey,
      shortLabel: dateKey === today ? 'Today' : formatShortDate(dateKey),
      cognitiveHealth: lastKnownHealth,
      adherencePercent: medDay ? medDay.adherencePercent : 0,
      waterGlasses: snap?.waterGlasses ?? (dateKey === today ? (progress?.waterGlasses || 0) : 0)
    };
  });

  const dailyValues = Object.values(dailyHistoryMap);
  const avgWaterGlasses = dailyValues.length > 0
    ? Math.round((dailyValues.reduce((acc, d) => acc + (d?.waterGlasses || 0), 0) / dailyValues.length) * 10) / 10
    : (progress?.waterGlasses || 0);

  const baselineHealth = typeof progress?.baselineHealth === 'number' ? progress.baselineHealth : 20;
  const currentHealth = typeof progress?.cognitiveHealth === 'number' ? progress.cognitiveHealth : 20;
  const improvementDelta = currentHealth - baselineHealth;
  const improvementPercent = baselineHealth > 0
    ? Math.round((improvementDelta / baselineHealth) * 100)
    : improvementDelta;

  const winsByGame = progress?.winsByGame || {};
  const totalGameWins = Object.values(winsByGame).reduce((sum, v) => sum + (v || 0), 0);

  return {
    joinedDate,
    latestDate: sortedDatesAsc[sortedDatesAsc.length - 1] || today,
    daysWithSmritiCare,
    totalTrackedDays: allMedHistoryDays.length,
    baselineHealth,
    currentHealth,
    improvementDelta,
    improvementPercent,
    totalScheduledDoses,
    totalTakenDoses,
    overallAdherencePercent,
    avgWaterGlasses,
    totalGameWins,
    totalSessions: sessions.length,
    unlockedLevel: progress?.unlockedLevel || 1,
    highestTileRound: progress?.highestTileRound || 1,
    highestRouteLevel: progress?.highestRouteLevel || 1,
    familyPhotosCount: Array.isArray(progress?.familyPhotos) ? progress.familyPhotos.length : 0,
    medicinesCount: Array.isArray(progress?.medicines) ? progress.medicines.length : 0,
    recentMedDays,
    allMedHistoryDays: [...allMedHistoryDays].reverse(),
    trendPoints
  };
}

// ===== Sundowning & Behavior Log (Trigger -> Behavior -> What Helped + Sleep & Meal Quality) =====

export const SLEEP_OPTIONS = [
  { key: 'good', icon: '😴', labelEn: 'Good Sleep', labelHi: 'अच्छी नींद', color: '#166534', bg: '#DCFCE7' },
  { key: 'fair', icon: '😐', labelEn: 'Disturbed', labelHi: 'टूटी नींद', color: '#92400E', bg: '#FEF3C7' },
  { key: 'poor', icon: '😣', labelEn: 'Poor / Awake', labelHi: 'कम / अनिद्रा', color: '#991B1B', bg: '#FEE2E2' }
];

export const MEAL_OPTIONS = [
  { key: 'good', icon: '🍽️', labelEn: 'Full Meal', labelHi: 'पूरा भोजन', color: '#166534', bg: '#DCFCE7' },
  { key: 'partial', icon: '🥣', labelEn: 'Partial', labelHi: 'आधा भोजन', color: '#92400E', bg: '#FEF3C7' },
  { key: 'skipped', icon: '🚫', labelEn: 'Skipped', labelHi: 'भोजन छोड़ा', color: '#991B1B', bg: '#FEE2E2' }
];

export const TIME_OF_DAY_OPTIONS = [
  { key: 'morning', icon: '🌅', labelEn: 'Morning', labelHi: 'सुबह' },
  { key: 'afternoon', icon: '☀️', labelEn: 'Afternoon', labelHi: 'दोपहर' },
  { key: 'evening_sundowning', icon: '🌇', labelEn: 'Evening (Sundowning)', labelHi: 'शाम (सनडाउनिंग)' },
  { key: 'night', icon: '🌙', labelEn: 'Night', labelHi: 'रात' }
];

export const BEHAVIOR_TRIGGER_PRESETS = [
  { key: 'evening_dark', labelEn: 'Evening darkness', labelHi: 'शाम का अंधेरा' },
  { key: 'noise_crowd', labelEn: 'Noise / crowd', labelHi: 'शोर / भीड़' },
  { key: 'missed_nap', labelEn: 'Tired / missed nap', labelHi: 'थकान / नींद की कमी' },
  { key: 'routine_change', labelEn: 'Routine change', labelHi: 'दिनचर्या में बदलाव' },
  { key: 'pain', labelEn: 'Pain / discomfort', labelHi: 'दर्द / असुविधा' },
  { key: 'confusion', labelEn: 'Forgetting place/time', labelHi: 'जगह/समय भूलना' }
];

export function addBehaviorLog(patientId, entry) {
  const all = readAllProgress();
  const current = all[patientId] || getPatientProgress(patientId);
  const now = new Date();
  const timeOfDay = entry.timeOfDay || 'evening_sundowning';
  const newLog = {
    id: `BH-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    date: normalizeIsoDate(entry.date) || getTodayIso(),
    time: entry.time || now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    timeOfDay,
    isSundowning: Boolean(entry.isSundowning ?? timeOfDay === 'evening_sundowning'),
    trigger: String(entry.trigger || '').trim(),
    behavior: String(entry.behavior || '').trim(),
    whatHelped: String(entry.whatHelped || '').trim(),
    sleepQuality: entry.sleepQuality || 'fair',
    mealQuality: entry.mealQuality || 'good',
    severity: entry.severity || 'mild',
    loggedBy: String(entry.loggedBy || 'Caregiver').trim(),
    createdAt: now.toISOString()
  };
  const existing = Array.isArray(current.behaviorLogs) ? current.behaviorLogs : [];
  all[patientId] = {
    ...current,
    behaviorLogs: [newLog, ...existing].slice(0, 200)
  };
  writeAllProgress(all, patientId);
  return all[patientId];
}

export function deleteBehaviorLog(patientId, logId) {
  const all = readAllProgress();
  const current = all[patientId];
  if (!current) return null;
  const existing = Array.isArray(current.behaviorLogs) ? current.behaviorLogs : [];
  all[patientId] = {
    ...current,
    behaviorLogs: existing.filter((item) => item.id !== logId)
  };
  writeAllProgress(all, patientId);
  return all[patientId];
}
