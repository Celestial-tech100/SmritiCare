// Client-side Role & ID Authentication Manager (localStorage backed)
// Supports three roles: 'patient', 'caregiver', and 'admin'

const USERS_STORAGE_KEY = 'smriticare_users_v1';
const SESSION_STORAGE_KEY = 'smriticare_session_v1';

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
    city: 'Lucknow',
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
    city: 'Varanasi',
    status: 'active',
    createdAt: '2026-11-12'
  },
  {
    id: 'SC-CG-201',
    name: 'राहुल शर्मा (Rahul Sharma)',
    email: 'rahul@smriticare.in',
    password: 'caregiver123',
    role: 'caregiver',
    linkedPatientId: 'SC-PAT-101',
    status: 'active',
    createdAt: '2026-11-10'
  },
  {
    id: 'SC-ADM-001',
    name: 'डॉ. अनन्या वर्मा (Dr. Ananya Verma)',
    email: 'admin@smriticare.in',
    password: 'admin123',
    role: 'admin',
    department: 'Neuro-Geriatrics',
    status: 'active',
    createdAt: '2026-11-01'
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

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getUsers() {
  const stored = readStorage(USERS_STORAGE_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  writeStorage(USERS_STORAGE_KEY, DEFAULT_DEMO_USERS);
  return DEFAULT_DEMO_USERS;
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
  const nextNum = matchingNums.length > 0 ? Math.max(...matchingNums) + 1 : role === 'admin' ? 2 : role === 'caregiver' ? 202 : 103;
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

export function registerUser({ name, email, password, role, customId, linkedPatientId }) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPass = password || '';

  if (!cleanName || !cleanEmail || cleanPass.length < 6) {
    return { ok: false, errorCode: 'validation' };
  }

  const users = getUsers();
  const requestedId = (customId || '').trim().toUpperCase() || generateNextId(role, users);

  const duplicate = users.find(
    (u) => u.email.toLowerCase() === cleanEmail || u.id.toUpperCase() === requestedId
  );
  if (duplicate) {
    return { ok: false, errorCode: 'duplicate' };
  }

  const newUser = {
    id: requestedId,
    name: cleanName,
    email: cleanEmail,
    password: cleanPass,
    role,
    ...(role === 'caregiver' ? { linkedPatientId: (linkedPatientId || 'SC-PAT-101').trim().toUpperCase() } : {}),
    ...(role === 'patient' ? { age: 70, city: 'North India' } : {}),
    status: 'active',
    createdAt: new Date().toISOString().slice(0, 10)
  };

  const updated = [...users, newUser];
  writeStorage(USERS_STORAGE_KEY, updated);

  const safeUser = sanitizeUser(newUser);
  writeStorage(SESSION_STORAGE_KEY, safeUser);
  return { ok: true, user: safeUser };
}

export function toggleUserStatus(userId) {
  const users = getUsers();
  const updated = users.map((u) => {
    if (u.id === userId) {
      return { ...u, status: u.status === 'active' ? 'suspended' : 'active' };
    }
    return u;
  });
  writeStorage(USERS_STORAGE_KEY, updated);
  return updated;
}
