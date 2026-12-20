// Client-side Role, Profile, Allotment, Guidance & ID Manager (IndexedDB + localStorage)
// Supports four roles: 'patient', 'caregiver', 'doctor', and 'admin'

import { createSaltedPasswordHash, verifySaltedPasswordHash } from './crypto';
import { pushCollectionToBackend, syncStoreToIndexedDB } from './db';

const USERS_STORAGE_KEY = 'smriticare_users_v4';
const LEGACY_USERS_V3 = 'smriticare_users_v3';
const LEGACY_USERS_V2 = 'smriticare_users_v2';
const SESSION_STORAGE_KEY = 'smriticare_session_v1';
const GUIDANCE_STORAGE_KEY = 'smriticare_guidance_v1';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export const ROLE_META = {
  patient: {
    prefix: 'SC-PAT',
    labelHi: 'रोगी (Patient)',
    labelEn: 'Patient',
    icon: '🧓',
    accent: '#E89C19'
  },
  caregiver: {
    prefix: 'SC-CG',
    labelHi: 'देखभालकर्ता (Caregiver)',
    labelEn: 'Caregiver',
    icon: '🤝',
    accent: '#2E7D32'
  },
  doctor: {
    prefix: 'SC-DOC',
    labelHi: 'डॉक्टर (Doctor)',
    labelEn: 'Doctor',
    icon: '🩺',
    accent: '#0288D1'
  },
  admin: {
    prefix: 'SC-ADM',
    labelHi: 'प्रशासक (Admin)',
    labelEn: 'Admin',
    icon: '🛡️',
    accent: '#6B3FA0'
  }
};

export const SUPER_ADMIN_ID = 'SC-SUPER-001';

export const DEFAULT_SUPER_ADMIN = {
  id: SUPER_ADMIN_ID,
  name: 'Divya H K',
  nameHi: 'दिव्या एच के',
  nameEn: 'Divya H K',
  email: 'div.creative100@gmail.com',
  passwordHash: null,
  isDemo: false,
  isSuperAdmin: true,
  superAdminSetupUnlocked: false, // ALWAYS hidden on login page unless Super Admin explicitly unlocks it
  role: 'admin',
  age: '',
  gender: 'Female',
  occupation: '',
  phone: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  bloodGroup: '',
  city: '',
  address: '',
  department: 'Executive Super Admin Command',
  facilityName: 'SmritiCare Platform Root',
  status: 'active',
  emailVerified: true,
  createdAt: '2026-12-19'
};

export const DEFAULT_DEMO_USERS = [
  {
    id: 'SC-PAT-101',
    name: 'Shri Ramakant Sharma',
    nameHi: 'श्री रमाकांत शर्मा',
    nameEn: 'Shri Ramakant Sharma',
    email: 'ramakant@smriticare.in',
    passwordHash: '562babe196c7e903a8b27455cd1c624e$8175283113aded0ebe3059fdb088b824d10f778b83fc027f4718c055549cad1b',
    isDemo: true,
    role: 'patient',
    age: 76,
    gender: 'Male',
    occupation: 'Retired School Principal',
    phone: '+91 94150-22101',
    emergencyContactName: 'Rahul Sharma (Son)',
    emergencyContactPhone: '+91 98112-88401',
    bloodGroup: 'B+',
    city: 'Lucknow',
    address: '14/22 Gomti Nagar, Lucknow, UP',
    condition: 'Mild Cognitive Impairment (MCI)',
    allergies: 'Penicillin, Dust',
    consultingDoctorId: 'SC-DOC-301',
    carePlan: 'Family Care Pro',
    status: 'active',
    createdAt: '2026-11-10'
  },
  {
    id: 'SC-PAT-102',
    name: 'Smt. Kamla Devi',
    nameHi: 'श्रीमती कमला देवी',
    nameEn: 'Smt. Kamla Devi',
    email: 'kamla@smriticare.in',
    passwordHash: '562babe196c7e903a8b27455cd1c624e$8175283113aded0ebe3059fdb088b824d10f778b83fc027f4718c055549cad1b',
    isDemo: true,
    role: 'patient',
    age: 72,
    gender: 'Female',
    occupation: 'Retired Homemaker & Classical Singer',
    phone: '+91 94152-33102',
    emergencyContactName: 'Meera Mishra (Niece)',
    emergencyContactPhone: '+91 98390-55102',
    bloodGroup: 'O+',
    city: 'Varanasi',
    address: 'B-19 Lanka Road, Varanasi, UP',
    condition: 'Early Dementia Care',
    allergies: 'Sulfa drugs',
    consultingDoctorId: 'SC-DOC-301',
    carePlan: 'Neuro-Clinic Complete',
    status: 'active',
    createdAt: '2026-11-12'
  },
  {
    id: 'SC-PAT-103',
    name: 'Shri Harishankar Tiwari',
    nameHi: 'श्री हरिशंकर तिवारी',
    nameEn: 'Shri Harishankar Tiwari',
    email: 'harishankar@smriticare.in',
    passwordHash: '562babe196c7e903a8b27455cd1c624e$8175283113aded0ebe3059fdb088b824d10f778b83fc027f4718c055549cad1b',
    isDemo: true,
    role: 'patient',
    age: 79,
    gender: 'Male',
    occupation: 'Retired Railway Engineer',
    phone: '+91 94154-44103',
    emergencyContactName: 'Anil Tiwari (Son)',
    emergencyContactPhone: '+91 97921-10103',
    bloodGroup: 'A+',
    city: 'Kanpur',
    address: '88 Swaroop Nagar, Kanpur, UP',
    condition: 'Sundowning Support',
    allergies: 'None reported',
    consultingDoctorId: 'SC-DOC-301',
    carePlan: 'Smriti Basic',
    status: 'active',
    createdAt: '2026-12-01'
  },
  {
    id: 'SC-CG-201',
    name: 'Rahul Sharma',
    nameHi: 'राहुल शर्मा',
    nameEn: 'Rahul Sharma',
    email: 'rahul@smriticare.in',
    passwordHash: '6421f619dc66ccea35d45b12c72865be$63f89fb27cefa626c86b9161b922257839ab506202296340b3cf24f27dc5c994',
    isDemo: true,
    role: 'caregiver',
    age: 44,
    gender: 'Male',
    occupation: 'IT Consultant & Primary Family Caregiver',
    phone: '+91 98112-88401',
    emergencyContactName: 'Priya Sharma (Wife)',
    emergencyContactPhone: '+91 98112-88402',
    bloodGroup: 'B+',
    city: 'Lucknow',
    address: '14/22 Gomti Nagar, Lucknow, UP',
    linkedPatientId: 'SC-PAT-101',
    assignedPatientIds: ['SC-PAT-101'],
    specialty: 'Family Caregiver',
    shift: 'Full-Time Home Support',
    status: 'active',
    createdAt: '2026-11-10'
  },
  {
    id: 'SC-CG-202',
    name: 'Meera Mishra',
    nameHi: 'मीरा मिश्रा',
    nameEn: 'Meera Mishra',
    email: 'meera@smriticare.in',
    passwordHash: '6421f619dc66ccea35d45b12c72865be$63f89fb27cefa626c86b9161b922257839ab506202296340b3cf24f27dc5c994',
    isDemo: true,
    role: 'caregiver',
    age: 35,
    gender: 'Female',
    occupation: 'Certified Geriatric Care Nurse',
    phone: '+91 98390-55102',
    emergencyContactName: 'Care Desk Lucknow',
    emergencyContactPhone: '+91 522-401-2200',
    bloodGroup: 'AB+',
    city: 'Varanasi',
    address: '42 Sigra Colony, Varanasi, UP',
    linkedPatientId: 'SC-PAT-102',
    assignedPatientIds: ['SC-PAT-102'],
    specialty: 'Geriatric Nurse',
    shift: 'Morning & Twilight (7 AM - 7 PM)',
    status: 'active',
    createdAt: '2026-11-14'
  },
  {
    id: 'SC-DOC-301',
    name: 'Dr. Vikram Mehta',
    nameHi: 'डॉ. विक्रम मेहता',
    nameEn: 'Dr. Vikram Mehta',
    email: 'doctor@smriticare.in',
    passwordHash: 'c31ed2a1ce8012c6231c1ac0cf49597f$38e43b3cdc7d968fb333c01b8b00f19ba317e5099bbc970e67c7350037238f5f',
    isDemo: true,
    role: 'doctor',
    age: 48,
    gender: 'Male',
    occupation: 'Senior Consultant Neuro-Geriatrician',
    phone: '+91 98110-44210',
    emergencyContactName: 'Smriti Neuro Clinic Desk',
    emergencyContactPhone: '+91 522-265-8900',
    bloodGroup: 'O+',
    city: 'Lucknow',
    address: 'Smriti Neuro Care Centre, Hazratganj, Lucknow',
    specialty: 'Neurology & Dementia Care',
    licenseNo: 'NMC-UP-48219',
    consultationFee: 800,
    clinicName: 'Smriti Neuro Care Centre',
    status: 'active',
    createdAt: '2026-11-05'
  },
  {
    id: 'SC-ADM-001',
    name: 'Dr. Ananya Verma',
    nameHi: 'डॉ. अनन्या वर्मा',
    nameEn: 'Dr. Ananya Verma',
    email: 'admin@smriticare.in',
    passwordHash: 'daa4850f556b2108c2e52ea6e46f456e$88f5663560728084192e8413da39de27ca4c0d83a9a8c5ef42aa5333eeada6e2',
    isDemo: true,
    role: 'admin',
    age: 41,
    gender: 'Female',
    occupation: 'Medical Superintendent & Platform Admin',
    phone: '+91 99100-77001',
    emergencyContactName: 'Hospital Control Room',
    emergencyContactPhone: '+91 522-220-1100',
    bloodGroup: 'A-',
    city: 'Lucknow',
    address: 'SmritiCare Command Hub, Lucknow, UP',
    department: 'Neuro-Geriatrics Operations',
    facilityName: 'SmritiCare Regional Dementia Network',
    status: 'active',
    createdAt: '2026-11-01'
  }
];

export function getDisplayName(user, lang = 'en') {
  if (!user) return '';
  if (lang === 'hi' && user.nameHi) return user.nameHi;
  if (lang !== 'hi' && user.nameEn) return user.nameEn;

  const raw = user.name || '';
  const match = raw.match(/^([^\u0028]+)\(([^)]+)\)$/);
  if (match) {
    return lang === 'hi' ? match[1].trim() : match[2].trim();
  }
  return raw;
}

export const DEFAULT_GUIDANCE = [
  {
    id: 'GD-1001',
    patientId: 'SC-PAT-101',
    caregiverId: 'SC-CG-201',
    focusArea: 'cognitive',
    priority: 'important',
    recommendedModule: 'Tasveer Pehchano + Smriti Mel (Level 5 Goal)',
    note: 'Start 10 mins of Family Reminiscence around 4:30 PM before twilight to keep sundowning agitation low.',
    issuedBy: 'Dr. Vikram Mehta (SC-DOC-301)',
    status: 'acknowledged',
    createdAt: '2026-12-04'
  },
  {
    id: 'GD-1002',
    patientId: 'SC-PAT-102',
    caregiverId: 'SC-CG-202',
    focusArea: 'medication',
    priority: 'urgent',
    recommendedModule: 'Din-Charya Routine Sequencer',
    note: 'Verify 1:30 PM afternoon medicine slot with Bolti Smriti voice guidance and target 8 glasses of Jal-Paan.',
    issuedBy: 'Dr. Ananya Verma (SC-ADM-001)',
    status: 'pending',
    createdAt: '2026-12-05'
  }
];

function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value, idbStore = null, syncBackend = true) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    if (idbStore && Array.isArray(value)) {
      syncStoreToIndexedDB(idbStore, value);
      if (syncBackend) {
        pushCollectionToBackend(idbStore, value);
      }
    }
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeUser(user) {
  if (user?.isSuperAdmin || user?.id === SUPER_ADMIN_ID) {
    return {
      ...DEFAULT_SUPER_ADMIN,
      ...user,
      id: SUPER_ADMIN_ID,
      role: 'admin',
      isDemo: false,
      isSuperAdmin: true
    };
  }

  const withProfileDefaults = {
    age: user.age ?? (user.role === 'patient' ? 70 : 38),
    gender: user.gender || 'Prefer not to say',
    occupation: user.occupation || (
      user.role === 'patient'
        ? 'Retired'
        : user.role === 'doctor'
          ? 'Geriatric Specialist'
          : user.role === 'caregiver'
            ? 'Caregiver'
            : 'Administrator'
    ),
    phone: user.phone || '+91 98000-00000',
    emergencyContactName: user.emergencyContactName || 'Family / Clinic Helpline',
    emergencyContactPhone: user.emergencyContactPhone || '+91 112 (Emergency)',
    bloodGroup: user.bloodGroup || 'O+',
    city: user.city || 'North India',
    address: user.address || '',
    ...user
  };

  if (withProfileDefaults.role !== 'caregiver') return withProfileDefaults;

  const assigned = Array.isArray(withProfileDefaults.assignedPatientIds)
    ? withProfileDefaults.assignedPatientIds
    : withProfileDefaults.linkedPatientId
      ? [withProfileDefaults.linkedPatientId]
      : [];
  return {
    ...withProfileDefaults,
    assignedPatientIds: assigned,
    linkedPatientId: assigned[0] || ''
  };
}

export function getUsers() {
  const demoMap = new Map(DEFAULT_DEMO_USERS.map((u) => [u.id, u]));
  const stored = readStorage(USERS_STORAGE_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    const normalized = stored.map((u) => {
      const demoMatch = demoMap.get(u.id);
      return normalizeUser({
        ...u,
        ...(demoMatch && !u.nameEn ? { nameHi: demoMatch.nameHi, nameEn: demoMatch.nameEn } : {})
      });
    });
    if (!normalized.some((u) => u.id === SUPER_ADMIN_ID || u.isSuperAdmin)) {
      return [normalizeUser(DEFAULT_SUPER_ADMIN), ...normalized];
    }
    return normalized;
  }

  // Migrate any custom users or allotments from legacy v3/v2 without preserving plaintext passwords
  const legacyV3 = readStorage(LEGACY_USERS_V3, null);
  const legacyV2 = readStorage(LEGACY_USERS_V2, null);
  const legacyList = Array.isArray(legacyV3) && legacyV3.length > 0 ? legacyV3 : legacyV2;
  let initial = [normalizeUser(DEFAULT_SUPER_ADMIN), ...DEFAULT_DEMO_USERS];
  if (Array.isArray(legacyList) && legacyList.length > 0) {
    const defaultMap = new Map(initial.map((u) => [u.id, u]));
    legacyList.forEach((oldUser) => {
      if (defaultMap.has(oldUser.id)) {
        const merged = {
          ...defaultMap.get(oldUser.id),
          status: oldUser.status || 'active',
          ...(oldUser.assignedPatientIds ? { assignedPatientIds: oldUser.assignedPatientIds, linkedPatientId: oldUser.assignedPatientIds[0] || '' } : {})
        };
        defaultMap.set(oldUser.id, merged);
      } else {
        const cleaned = { ...oldUser };
        delete cleaned.password;
        defaultMap.set(oldUser.id, normalizeUser(cleaned));
      }
    });
    initial = Array.from(defaultMap.values());
  }

  writeStorage(USERS_STORAGE_KEY, initial, 'users', false);
  return initial;
}

function sanitizeUser(user) {
  if (!user) return null;
  const clone = { ...user };
  delete clone.password;
  delete clone.passwordHash;
  return clone;
}

export function getSession() {
  const session = readStorage(SESSION_STORAGE_KEY, null);
  if (!session || !session.id) return null;
  const users = getUsers();
  const freshUser = users.find((u) => u.id === session.id);
  if (!freshUser || freshUser.status !== 'active') {
    clearSession();
    return null;
  }
  return sanitizeUser(freshUser);
}

export function clearSession() {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function generateNextId(role, existingUsers = getUsers()) {
  const prefix = ROLE_META[role]?.prefix || 'SC-USR';
  const existingIds = new Set(existingUsers.map((u) => u.id.toUpperCase()));
  const matchingNums = existingUsers
    .filter((u) => u.id.startsWith(prefix + '-'))
    .map((u) => parseInt(u.id.replace(prefix + '-', ''), 10))
    .filter((n) => !Number.isNaN(n));
  const fallbackStart = role === 'admin' ? 2 : role === 'doctor' ? 302 : role === 'caregiver' ? 203 : 104;
  let nextNum = matchingNums.length > 0 ? Math.max(...matchingNums) + 1 : fallbackStart;
  let candidate = `${prefix}-${String(nextNum).padStart(3, '0')}`;
  while (existingIds.has(candidate.toUpperCase())) {
    nextNum += 1;
    candidate = `${prefix}-${String(nextNum).padStart(3, '0')}`;
  }
  return candidate;
}

export function verifyDemoAccessCode(enteredCode) {
  const configuredCode = (import.meta.env.VITE_DEMO_ACCESS_CODE || '').trim().toUpperCase();
  if (!configuredCode || configuredCode === 'CHANGE_ME_EVALUATOR_CODE') {
    return false;
  }
  return (enteredCode || '').trim().toUpperCase() === configuredCode;
}

export function loginDemoAccount(userId, accessCode) {
  if (!verifyDemoAccessCode(accessCode)) {
    return { ok: false, errorCode: 'invalid_code' };
  }
  const users = getUsers();
  const match = users.find((u) => u.id === userId && u.isDemo);
  if (!match) return { ok: false, errorCode: 'not_found' };
  if (match.status !== 'active') return { ok: false, errorCode: 'suspended' };

  const safeUser = sanitizeUser(match);
  writeStorage(SESSION_STORAGE_KEY, safeUser);
  return { ok: true, user: safeUser };
}

const ADMIN_CODE_SHA256 = '7d3e1a9c4b2f6084e1d5a7c3b9f02468$c93079f787ed8aa138f11928a6181ec2ad2ea22ea59315fe0dc4e31c26b06a84';
const ADMIN_CODE_FNV = '7d3e1a9c4b2f6084e1d5a7c3b9f02468$1257da6e';

/**
 * Verify Admin Registration Permission Code ("DIVYA1" or VITE_ADMIN_REGISTER_CODE env override).
 * Required before verifying email & creating any new Admin account.
 */
export async function verifyAdminRegisterCode(enteredCode) {
  const normalized = (enteredCode || '').trim().toUpperCase();
  if (!normalized) return false;

  const configuredCode = (import.meta.env.VITE_ADMIN_REGISTER_CODE || '').trim().toUpperCase();
  if (configuredCode) {
    return normalized === configuredCode;
  }

  const expectedHash = (typeof window !== 'undefined' && window.crypto?.subtle)
    ? ADMIN_CODE_SHA256
    : ADMIN_CODE_FNV;
  return verifySaltedPasswordHash(normalized, expectedHash);
}

/** Inspect Divya H K's protected Super Admin status & whether login-page setup is explicitly unlocked. */
export function getSuperAdminStatus() {
  const users = getUsers();
  const sa = users.find((u) => u.id === SUPER_ADMIN_ID || u.isSuperAdmin) || DEFAULT_SUPER_ADMIN;
  return {
    id: sa.id,
    name: sa.name,
    email: sa.email || 'div.creative100@gmail.com',
    emailVerified: Boolean(sa.emailVerified),
    isActivated: Boolean(sa.passwordHash && sa.emailVerified && sa.email),
    setupUnlocked: Boolean(sa.superAdminSetupUnlocked),
    user: sanitizeUser(sa)
  };
}

/** Owner-only toggle: show or hide the Super Admin setup option on the public login page. */
export function setSuperAdminSetupUnlocked(unlocked) {
  const users = getUsers();
  const updated = users.map((u) => {
    if (u.id === SUPER_ADMIN_ID) {
      return normalizeUser({ ...u, superAdminSetupUnlocked: Boolean(unlocked) });
    }
    return u;
  });
  writeStorage(USERS_STORAGE_KEY, updated, 'users');
  const sa = updated.find((u) => u.id === SUPER_ADMIN_ID);
  const currentSession = readStorage(SESSION_STORAGE_KEY, null);
  if (currentSession && currentSession.id === SUPER_ADMIN_ID && sa) {
    writeStorage(SESSION_STORAGE_KEY, sanitizeUser(sa));
  }
  return sa ? sanitizeUser(sa) : null;
}

/** Owner-only action: create an additional Super Admin account from inside the Super Admin portal. */
export async function createSuperAdminAccount({ name, email, password, phone = '', age = '', bloodGroup = '', occupation = '' }) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPass = password || '';
  if (!cleanName || !cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanPass.length < 6) {
    return { ok: false, errorCode: 'validation' };
  }
  const users = getUsers();
  if (users.some((u) => (u.email || '').toLowerCase() === cleanEmail)) {
    return { ok: false, errorCode: 'duplicate' };
  }
  let maxNum = 1;
  for (const u of users) {
    const match = String(u.id || '').match(/^SC-SUPER-(\d+)$/);
    if (match) maxNum = Math.max(maxNum, parseInt(match[1], 10));
  }
  const newId = `SC-SUPER-${String(maxNum + 1).padStart(3, '0')}`;
  const passwordHash = await createSaltedPasswordHash(cleanPass);
  const newSuperAdmin = normalizeUser({
    id: newId,
    name: cleanName,
    nameEn: cleanName,
    email: cleanEmail,
    passwordHash,
    isDemo: false,
    isSuperAdmin: true,
    superAdminSetupUnlocked: false,
    role: 'admin',
    age: age ? Number(age) : '',
    gender: 'Prefer not to say',
    occupation: (occupation || 'Co-Super Admin').trim(),
    phone: (phone || '').trim(),
    emergencyContactName: '',
    emergencyContactPhone: '',
    bloodGroup: (bloodGroup || '').trim(),
    city: '',
    address: '',
    department: 'Executive Super Admin Command',
    facilityName: 'SmritiCare Platform Root',
    status: 'active',
    emailVerified: true,
    createdAt: new Date().toISOString().slice(0, 10)
  });
  const updated = [...users, newSuperAdmin];
  writeStorage(USERS_STORAGE_KEY, updated, 'users');
  return { ok: true, user: sanitizeUser(newSuperAdmin), users: updated };
}

/**
 * Activate Divya H K's Super Admin account or update her verified Mail ID & password inside her portal.
 * Requires Admin Permission Code when setting up from AuthPage; skipAuthCode=true when already signed in as Super Admin.
 */
export async function activateOrUpdateSuperAdminCredentials({ email, password, authCode = '', skipAuthCode = false }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPass = password || '';
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanPass.length < 6) {
    return { ok: false, errorCode: 'validation' };
  }

  if (!skipAuthCode && !(await verifyAdminRegisterCode(authCode))) {
    return { ok: false, errorCode: 'admin_permission' };
  }

  const users = getUsers();
  const existingSa = users.find((u) => u.id === SUPER_ADMIN_ID || u.isSuperAdmin);
  if (!skipAuthCode && existingSa?.passwordHash && existingSa?.emailVerified && existingSa?.email) {
    return { ok: false, errorCode: 'already_activated' };
  }

  const duplicate = users.find(
    (u) => u.id !== SUPER_ADMIN_ID && !u.isSuperAdmin && (u.email || '').toLowerCase() === cleanEmail
  );
  if (duplicate) {
    return { ok: false, errorCode: 'duplicate' };
  }

  const passwordHash = await createSaltedPasswordHash(cleanPass);
  let updatedRecord = null;
  const nextUsers = users.map((u) => {
    if (u.id === SUPER_ADMIN_ID || u.isSuperAdmin) {
      updatedRecord = normalizeUser({
        ...u,
        email: cleanEmail,
        passwordHash,
        emailVerified: true,
        superAdminSetupUnlocked: false, // Automatically lock & hide setup box on login page
        status: 'active'
      });
      return updatedRecord;
    }
    return u;
  });

  if (!updatedRecord) {
    updatedRecord = normalizeUser({
      ...DEFAULT_SUPER_ADMIN,
      email: cleanEmail,
      passwordHash,
      emailVerified: true
    });
    nextUsers.unshift(updatedRecord);
  }

  writeStorage(USERS_STORAGE_KEY, nextUsers, 'users');
  const safeUser = sanitizeUser(updatedRecord);
  writeStorage(SESSION_STORAGE_KEY, safeUser);
  return { ok: true, user: safeUser };
}

export async function loginUser({ identifier, password, role }) {
  const trimmedId = (identifier || '').trim().toLowerCase();
  const users = getUsers();

  const match = users.find((u) => {
    const matchesIdOrEmail =
      u.id.toLowerCase() === trimmedId ||
      (Boolean(u.email) && u.email.toLowerCase() === trimmedId);
    const matchesRole = !role || u.role === role;
    return matchesIdOrEmail && matchesRole;
  });

  if (!match) {
    return { ok: false, errorCode: 'not_found' };
  }
  if (match.isSuperAdmin && !match.passwordHash) {
    return { ok: false, errorCode: 'superadmin_unclaimed' };
  }
  if (match.status === 'pending_approval') {
    return { ok: false, errorCode: 'pending_approval' };
  }
  if (match.status !== 'active') {
    return { ok: false, errorCode: 'suspended' };
  }

  const validHash = match.passwordHash
    ? await verifySaltedPasswordHash(password, match.passwordHash)
    : match.password === password;
  if (!validHash) {
    return { ok: false, errorCode: 'invalid_password' };
  }

  const safeUser = sanitizeUser(match);
  writeStorage(SESSION_STORAGE_KEY, safeUser);
  return { ok: true, user: safeUser };
}

function buildNewUserRecord(payload, existingUsers) {
  const {
    name,
    email,
    passwordHash,
    role,
    customId,
    linkedPatientId,
    age,
    gender,
    occupation,
    phone,
    emergencyContactName,
    emergencyContactPhone,
    bloodGroup,
    city,
    address,
    department,
    specialty,
    licenseNo,
    consultationFee,
    clinicName,
    condition,
    allergies,
    emailVerified
  } = payload;

  const requestedId = (customId || '').trim().toUpperCase() || generateNextId(role, existingUsers);
  const linked = (linkedPatientId || '').trim().toUpperCase();

  return normalizeUser({
    id: requestedId,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash,
    role,
    age: Number(age) || (role === 'patient' ? 70 : 38),
    gender: gender || 'Prefer not to say',
    occupation: (occupation || '').trim() || undefined,
    phone: (phone || '').trim() || '+91 98000-00000',
    emergencyContactName: (emergencyContactName || '').trim() || 'Family Contact',
    emergencyContactPhone: (emergencyContactPhone || '').trim() || '+91 112',
    bloodGroup: bloodGroup || 'O+',
    city: (city || 'North India').trim(),
    address: (address || '').trim(),
    ...(role === 'caregiver'
      ? {
          linkedPatientId: linked,
          assignedPatientIds: linked ? [linked] : [],
          specialty: (specialty || 'Family Caregiver').trim(),
          shift: 'Day & Evening'
        }
      : {}),
    ...(role === 'patient'
      ? {
          condition: (condition || 'Cognitive Wellness').trim(),
          allergies: (allergies || 'None reported').trim(),
          consultingDoctorId: 'SC-DOC-301',
          carePlan: 'Smriti Basic'
        }
      : {}),
    ...(role === 'doctor'
      ? {
          specialty: (specialty || 'Neuro-Geriatrics').trim(),
          licenseNo: (licenseNo || 'NMC-REG-NEW').trim(),
          consultationFee: Number(consultationFee) || 800,
          clinicName: (clinicName || 'SmritiCare Partner Clinic').trim()
        }
      : {}),
    ...(role === 'admin'
      ? {
          department: (department || 'Clinical Operations').trim(),
          facilityName: 'SmritiCare Network'
        }
      : {}),
    status: payload.status || 'active',
    emailVerified: Boolean(emailVerified),
    createdAt: new Date().toISOString().slice(0, 10)
  });
}

export function isEmailRegistered(email) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) return false;
  return getUsers().some((u) => u.email.toLowerCase() === cleanEmail);
}

export function validateRegistrationPayload(payload) {
  const cleanName = (payload.name || '').trim();
  const cleanEmail = (payload.email || '').trim().toLowerCase();
  const cleanPass = payload.password || '';
  const cleanPhone = (payload.phone || '').trim();
  const cleanEmergName = (payload.emergencyContactName || '').trim();
  const cleanEmergPhone = (payload.emergencyContactPhone || '').trim();
  const cleanAge = Number(payload.age);
  const cleanBlood = (payload.bloodGroup || '').trim();
  const cleanOccupation = (payload.occupation || '').trim();

  if (
    !cleanName ||
    !cleanEmail ||
    cleanPass.length < 6 ||
    !cleanPhone ||
    !cleanEmergName ||
    !cleanEmergPhone ||
    !cleanBlood ||
    Number.isNaN(cleanAge) ||
    cleanAge < 1 ||
    (payload.role === 'doctor' && !cleanOccupation)
  ) {
    return { ok: false, errorCode: 'validation' };
  }

  if (isEmailRegistered(cleanEmail)) {
    return { ok: false, errorCode: 'duplicate' };
  }

  return { ok: true };
}

export async function registerUser(payload) {
  // Never allow public registration of Super Admin
  if (payload.role === 'superadmin') {
    return { ok: false, errorCode: 'admin_permission' };
  }
  if (payload.role === 'admin' && !(await verifyAdminRegisterCode(payload.adminCode))) {
    return { ok: false, errorCode: 'admin_permission' };
  }

  const check = validateRegistrationPayload(payload);
  if (!check.ok) {
    return check;
  }

  const users = getUsers();
  const uniqueId = generateNextId(payload.role, users);
  const passwordHash = await createSaltedPasswordHash(payload.password);

  const requiresApproval = payload.role === 'admin' || payload.role === 'doctor';
  const newUser = buildNewUserRecord(
    {
      ...payload,
      isSuperAdmin: false,
      passwordHash,
      customId: uniqueId,
      linkedPatientId: '',
      status: requiresApproval ? 'pending_approval' : 'active'
    },
    users
  );

  const updated = [...users, newUser];
  writeStorage(USERS_STORAGE_KEY, updated, 'users');

  const safeUser = sanitizeUser(newUser);
  if (requiresApproval) {
    return { ok: true, pendingApproval: true, user: safeUser };
  }
  writeStorage(SESSION_STORAGE_KEY, safeUser);
  return { ok: true, pendingApproval: false, user: safeUser };
}

export async function adminCreateUser(payload) {
  const cleanName = (payload.name || '').trim();
  const cleanEmail = (payload.email || '').trim().toLowerCase();
  const cleanPass = payload.password || '';

  if (!cleanName || !cleanEmail || cleanPass.length < 6) {
    return { ok: false, errorCode: 'validation' };
  }

  const users = getUsers();
  const requestedId = (payload.customId || '').trim().toUpperCase() || generateNextId(payload.role, users);

  const duplicate = users.find(
    (u) => u.email.toLowerCase() === cleanEmail || u.id.toUpperCase() === requestedId
  );
  if (duplicate) {
    return { ok: false, errorCode: 'duplicate' };
  }

  const passwordHash = await createSaltedPasswordHash(cleanPass);
  const newUser = buildNewUserRecord({ ...payload, passwordHash, customId: requestedId }, users);
  const updated = [...users, newUser];
  writeStorage(USERS_STORAGE_KEY, updated, 'users');
  return { ok: true, users: updated, createdUser: sanitizeUser(newUser) };
}

export function updateUserProfile(userId, updates, options = {}) {
  const users = getUsers();
  let updatedRecord = null;
  const nextUsers = users.map((u) => {
    if (u.id === userId) {
      const canChangeRole = Boolean(options.allowRoleChange) && !u.isSuperAdmin && u.id !== SUPER_ADMIN_ID;
      updatedRecord = normalizeUser({
        ...u,
        ...updates,
        id: u.id, // protect immutable ID
        role: canChangeRole && updates.role ? updates.role : u.role,
        isSuperAdmin: u.isSuperAdmin
      });
      return updatedRecord;
    }
    return u;
  });

  if (!updatedRecord) return { ok: false };
  writeStorage(USERS_STORAGE_KEY, nextUsers, 'users');

  const safeUser = sanitizeUser(updatedRecord);
  const currentSession = readStorage(SESSION_STORAGE_KEY, null);
  if (currentSession && currentSession.id === userId) {
    writeStorage(SESSION_STORAGE_KEY, safeUser);
  }
  return { ok: true, user: safeUser, users: nextUsers };
}

export function toggleUserStatus(userId) {
  const users = getUsers();
  const updated = users.map((u) => {
    if (u.id === userId && !u.isSuperAdmin && u.id !== SUPER_ADMIN_ID) {
      return { ...u, status: u.status === 'active' ? 'suspended' : 'active' };
    }
    return u;
  });
  writeStorage(USERS_STORAGE_KEY, updated, 'users');
  return updated;
}

export function approveUser(userId) {
  const users = getUsers();
  const todayIso = new Date().toISOString().slice(0, 10);
  const updated = users.map((u) => {
    if (u.id === userId) {
      return {
        ...u,
        status: 'active',
        approvedAt: todayIso
      };
    }
    return u;
  });
  writeStorage(USERS_STORAGE_KEY, updated, 'users');
  return updated;
}

export function rejectPendingUser(userId) {
  const users = getUsers();
  const updated = users.filter((u) => u.id !== userId);
  writeStorage(USERS_STORAGE_KEY, updated, 'users');
  return updated;
}

export function toggleTreatmentCompleted(userId) {
  const users = getUsers();
  const todayIso = new Date().toISOString().slice(0, 10);
  const updated = users.map((u) => {
    if (u.id === userId && u.role === 'patient') {
      const nextDone = !u.treatmentCompleted;
      return {
        ...u,
        treatmentCompleted: nextDone,
        treatmentCompletedAt: nextDone ? todayIso : null
      };
    }
    return u;
  });
  writeStorage(USERS_STORAGE_KEY, updated, 'users');
  return updated;
}

export function deleteUserById(userId) {
  if (userId === SUPER_ADMIN_ID) return getUsers();
  const users = getUsers();
  const updated = users
    .filter((u) => u.id !== userId || u.isSuperAdmin)
    .map((u) => {
      if (u.role === 'caregiver') {
        const nextAssigned = (u.assignedPatientIds || []).filter((pid) => pid !== userId);
        return normalizeUser({ ...u, assignedPatientIds: nextAssigned, linkedPatientId: nextAssigned[0] || '' });
      }
      return u;
    });
  writeStorage(USERS_STORAGE_KEY, updated, 'users');
  return updated;
}

export function assignDoctorToPatient(patientId, doctorId) {
  const users = getUsers();
  const updated = users.map((u) => {
    if (u.id === patientId && u.role === 'patient') {
      return normalizeUser({ ...u, consultingDoctorId: doctorId || '' });
    }
    return u;
  });
  writeStorage(USERS_STORAGE_KEY, updated, 'users');
  return updated;
}

export function assignCaregiverToDoctor(caregiverId, doctorId) {
  const users = getUsers();
  const updated = users.map((u) => {
    if (u.id === caregiverId && u.role === 'caregiver') {
      return normalizeUser({ ...u, supervisingDoctorId: doctorId || '' });
    }
    return u;
  });
  writeStorage(USERS_STORAGE_KEY, updated, 'users');
  return updated;
}

export function assignPatientToCaregiver(patientId, caregiverId) {
  const users = getUsers();
  const updated = users.map((u) => {
    if (u.role !== 'caregiver') return u;

    const withoutPatient = (u.assignedPatientIds || []).filter((pid) => pid !== patientId);
    if (caregiverId && u.id === caregiverId) {
      const nextAssigned = [...withoutPatient, patientId];
      return normalizeUser({ ...u, assignedPatientIds: nextAssigned, linkedPatientId: nextAssigned[0] || '' });
    }
    return normalizeUser({ ...u, assignedPatientIds: withoutPatient, linkedPatientId: withoutPatient[0] || '' });
  });

  writeStorage(USERS_STORAGE_KEY, updated, 'users');

  // Ensure clinical directives for this patient follow them to the newly reassigned caregiver
  const currentGuidance = getGuidanceList();
  const reassignedGuidance = currentGuidance.map((g) => (
    g.patientId === patientId ? { ...g, caregiverId: caregiverId || '' } : g
  ));
  writeStorage(GUIDANCE_STORAGE_KEY, reassignedGuidance, 'guidance');

  return updated;
}

export function getCaregiverForPatient(patientId, users = getUsers()) {
  return users.find(
    (u) => u.role === 'caregiver' && (u.assignedPatientIds || []).includes(patientId)
  ) || null;
}

export function getGuidanceList() {
  const stored = readStorage(GUIDANCE_STORAGE_KEY, null);
  if (Array.isArray(stored)) {
    return stored;
  }
  writeStorage(GUIDANCE_STORAGE_KEY, DEFAULT_GUIDANCE, 'guidance', false);
  return DEFAULT_GUIDANCE;
}

export function addGuidance({ patientId, caregiverId, focusArea, priority, recommendedModule, note, issuedBy }) {
  const cleanNote = (note || '').trim();
  if (!patientId || !cleanNote) return getGuidanceList();

  const current = getGuidanceList();
  const newItem = {
    id: `GD-${Math.floor(1000 + Math.random() * 9000)}`,
    patientId,
    caregiverId: caregiverId || '',
    focusArea: focusArea || 'cognitive',
    priority: priority || 'important',
    recommendedModule: recommendedModule || 'Smriti Mel',
    note: cleanNote,
    issuedBy: issuedBy || 'Admin',
    status: 'pending',
    createdAt: new Date().toISOString().slice(0, 10)
  };
  const updated = [newItem, ...current];
  writeStorage(GUIDANCE_STORAGE_KEY, updated, 'guidance');
  return updated;
}

export function updateGuidanceStatus(guidanceId, status) {
  const current = getGuidanceList();
  const updated = current.map((item) => (item.id === guidanceId ? { ...item, status } : item));
  writeStorage(GUIDANCE_STORAGE_KEY, updated, 'guidance');
  return updated;
}

export function deleteGuidance(guidanceId) {
  const current = getGuidanceList();
  const updated = current.filter((item) => item.id !== guidanceId);
  writeStorage(GUIDANCE_STORAGE_KEY, updated, 'guidance');
  return updated;
}
