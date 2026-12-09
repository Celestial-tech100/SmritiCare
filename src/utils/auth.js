// Client-side Role, Profile, Allotment, Guidance & ID Manager (IndexedDB + localStorage)
// Supports four roles: 'patient', 'caregiver', 'doctor', and 'admin'

import { syncStoreToIndexedDB } from './db';

const USERS_STORAGE_KEY = 'smriticare_users_v3';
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

export const DEFAULT_DEMO_USERS = [
  {
    id: 'SC-PAT-101',
    name: 'श्री रमाकांत शर्मा (Shri Ramakant)',
    email: 'ramakant@smriticare.in',
    password: 'patient123',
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
    name: 'श्रीमती कमला देवी (Smt. Kamla Devi)',
    email: 'kamla@smriticare.in',
    password: 'patient123',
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
    name: 'श्री हरिशंकर तिवारी (Shri Harishankar)',
    email: 'harishankar@smriticare.in',
    password: 'patient123',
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
    name: 'राहुल शर्मा (Rahul Sharma)',
    email: 'rahul@smriticare.in',
    password: 'caregiver123',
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
    name: 'मीरा मिश्रा (Meera Mishra)',
    email: 'meera@smriticare.in',
    password: 'caregiver123',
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
    name: 'डॉ. विक्रम मेहता (Dr. Vikram Mehta)',
    email: 'doctor@smriticare.in',
    password: 'doctor123',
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
    name: 'डॉ. अनन्या वर्मा (Dr. Ananya Verma)',
    email: 'admin@smriticare.in',
    password: 'admin123',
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

function writeStorage(key, value, idbStore = null) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    if (idbStore && Array.isArray(value)) {
      syncStoreToIndexedDB(idbStore, value);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeUser(user) {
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
  const stored = readStorage(USERS_STORAGE_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored.map(normalizeUser);
  }

  // Migrate any custom users or allotments from v2 if present
  const legacyV2 = readStorage(LEGACY_USERS_V2, null);
  let initial = [...DEFAULT_DEMO_USERS];
  if (Array.isArray(legacyV2) && legacyV2.length > 0) {
    const defaultMap = new Map(initial.map((u) => [u.id, u]));
    legacyV2.forEach((oldUser) => {
      if (defaultMap.has(oldUser.id)) {
        const merged = {
          ...defaultMap.get(oldUser.id),
          status: oldUser.status || 'active',
          ...(oldUser.assignedPatientIds ? { assignedPatientIds: oldUser.assignedPatientIds, linkedPatientId: oldUser.assignedPatientIds[0] || '' } : {})
        };
        defaultMap.set(oldUser.id, merged);
      } else {
        defaultMap.set(oldUser.id, normalizeUser(oldUser));
      }
    });
    initial = Array.from(defaultMap.values());
  }

  writeStorage(USERS_STORAGE_KEY, initial, 'users');
  return initial;
}

function sanitizeUser(user) {
  if (!user) return null;
  const clone = { ...user };
  delete clone.password;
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
  const matchingNums = existingUsers
    .filter((u) => u.id.startsWith(prefix + '-'))
    .map((u) => parseInt(u.id.replace(prefix + '-', ''), 10))
    .filter((n) => !Number.isNaN(n));
  const fallbackStart = role === 'admin' ? 2 : role === 'doctor' ? 302 : role === 'caregiver' ? 203 : 104;
  const nextNum = matchingNums.length > 0 ? Math.max(...matchingNums) + 1 : fallbackStart;
  return `${prefix}-${String(nextNum).padStart(3, '0')}`;
}

export function loginUser({ identifier, password, role }) {
  const trimmedId = (identifier || '').trim().toLowerCase();
  const users = getUsers();

  const match = users.find((u) => {
    const matchesIdOrEmail = u.id.toLowerCase() === trimmedId || u.email.toLowerCase() === trimmedId;
    const matchesRole = !role || u.role === role;
    return matchesIdOrEmail && matchesRole;
  });

  if (!match) {
    return { ok: false, errorCode: 'not_found' };
  }
  if (match.status !== 'active') {
    return { ok: false, errorCode: 'suspended' };
  }
  if (match.password !== password) {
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
    password,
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
    allergies
  } = payload;

  const requestedId = (customId || '').trim().toUpperCase() || generateNextId(role, existingUsers);
  const linked = (linkedPatientId || '').trim().toUpperCase();

  return normalizeUser({
    id: requestedId,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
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
    status: 'active',
    createdAt: new Date().toISOString().slice(0, 10)
  });
}

export function registerUser(payload) {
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

  const newUser = buildNewUserRecord(
    { ...payload, customId: requestedId, linkedPatientId: payload.linkedPatientId || 'SC-PAT-101' },
    users
  );

  const updated = [...users, newUser];
  writeStorage(USERS_STORAGE_KEY, updated, 'users');

  const safeUser = sanitizeUser(newUser);
  writeStorage(SESSION_STORAGE_KEY, safeUser);
  return { ok: true, user: safeUser };
}

export function adminCreateUser(payload) {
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

  const newUser = buildNewUserRecord({ ...payload, customId: requestedId }, users);
  const updated = [...users, newUser];
  writeStorage(USERS_STORAGE_KEY, updated, 'users');
  return { ok: true, users: updated, createdUser: sanitizeUser(newUser) };
}

export function updateUserProfile(userId, updates) {
  const users = getUsers();
  let updatedRecord = null;
  const nextUsers = users.map((u) => {
    if (u.id === userId) {
      updatedRecord = normalizeUser({
        ...u,
        ...updates,
        id: u.id, // protect immutable ID
        role: u.role // protect immutable role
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
    if (u.id === userId) {
      return { ...u, status: u.status === 'active' ? 'suspended' : 'active' };
    }
    return u;
  });
  writeStorage(USERS_STORAGE_KEY, updated, 'users');
  return updated;
}

export function deleteUserById(userId) {
  const users = getUsers();
  const updated = users
    .filter((u) => u.id !== userId)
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
  writeStorage(GUIDANCE_STORAGE_KEY, DEFAULT_GUIDANCE, 'guidance');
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
