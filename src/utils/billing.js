// Care Plans, Doctor Consultation Fees & Invoice Manager (IndexedDB + localStorage)
import { pushCollectionToBackend, readLocalJSON, syncStoreToIndexedDB, writeLocalJSON } from './db';

const INVOICES_KEY = 'smriticare_invoices_v1';
const CONSULTATIONS_KEY = 'smriticare_consultations_v1';
export const MONTHLY_INCLUDED_CONSULTS = 2;

export const PLAN_RANK = { basic: 1, pro: 2, clinic: 3 };

/** Normalize a patient's stored carePlan name to a tier key: 'basic' | 'pro' | 'clinic'. */
export function getCarePlanTier(carePlanName = '') {
  const lower = String(carePlanName || '').toLowerCase();
  if (lower.includes('complete') || lower.includes('clinic')) return 'clinic';
  if (lower.includes('pro')) return 'pro';
  return 'basic';
}

/** Return the matching CARE_PLANS descriptor object for a given plan name. */
export function getCarePlanMeta(carePlanName = '') {
  const tier = getCarePlanTier(carePlanName);
  return CARE_PLANS.find((p) => p.id === `plan-${tier}`) || CARE_PLANS[0];
}

/** Check whether a patient's active carePlan satisfies the minimum required tier. */
export function hasPlanAccess(carePlanName, requiredTier = 'basic') {
  const currentRank = PLAN_RANK[getCarePlanTier(carePlanName)] || 1;
  const reqRank = PLAN_RANK[requiredTier] || 1;
  return currentRank >= reqRank;
}

export const UPI_CONFIG = {
  pa: 'div.creative100@okicici',
  pn: 'Divya H Kishore',
  cu: 'INR'
};

export function buildUpiDeepLink(invoice) {
  if (!invoice) return '';
  const params = new URLSearchParams({
    pa: UPI_CONFIG.pa,
    pn: UPI_CONFIG.pn,
    am: String(Number(invoice.amount || 0).toFixed(2)),
    cu: UPI_CONFIG.cu,
    tn: `${invoice.id} ${invoice.service}`.slice(0, 50)
  });
  return `upi://pay?${params.toString()}`;
}

export const CARE_PLANS = [
  {
    id: 'plan-basic',
    nameEn: 'Smriti Basic',
    nameHi: 'स्मृति बेसिक',
    price: 0,
    badgeEn: 'Community Free',
    badgeHi: 'निःशुल्क योजना',
    featuresEn: ['Daily Medicine Pillbox', 'Hydration & Mood Check-in', 'Beginner & Intermediate Brain Games'],
    featuresHi: ['दैनिक दवा ट्रैकर', 'जल-पान व मनोदशा जांच', 'शुरुआती व मध्यम स्मृति खेल']
  },
  {
    id: 'plan-pro',
    nameEn: 'Family Care Pro',
    nameHi: 'फ़ैमिली केयर प्रो',
    price: 499,
    badgeEn: 'Recommended',
    badgeHi: 'लोकप्रिय योजना',
    featuresEn: ['All 5 Progressive Cognitive Tiers', 'Live Caregiver Telemetry & GPS Radar', 'Printable Neurologist PDF Reports'],
    featuresHi: ['सभी 5 संज्ञानात्मक खेल स्तर', 'देखभालकर्ता टेलीमेट्री व जीपीएस', 'न्यूरोलॉजिस्ट PDF रिपोर्ट']
  },
  {
    id: 'plan-clinic',
    nameEn: 'Neuro-Clinic Complete',
    nameHi: 'न्यूरो-क्लिनिक सम्पूर्ण',
    price: 1499,
    badgeEn: 'Doctor Supervised',
    badgeHi: 'डॉक्टर निगरानी सहित',
    featuresEn: ['Everything in Family Care Pro', '2 Monthly Neuro-Geriatric Consultations', 'Priority Clinical Guidance & SOS Escalation'],
    featuresHi: ['प्रो के सभी लाभ', 'मासिक 2 न्यूरोलॉजिस्ट परामर्श', 'प्राथमिक चिकित्सकीय मार्गदर्शन व SOS']
  }
];

export const DEFAULT_INVOICES = [
  {
    id: 'INV-2026-001',
    patientId: 'SC-PAT-101',
    service: 'Neuro-Geriatrics Consultation (Dr. Vikram Mehta)',
    category: 'Doctor Consultation',
    amount: 800,
    status: 'paid',
    method: 'UPI (GPay)',
    txnId: 'TXN88412091',
    date: '2026-12-01',
    paidAt: '2026-12-01 10:30 AM'
  },
  {
    id: 'INV-2026-002',
    patientId: 'SC-PAT-101',
    service: 'Family Care Pro — December Subscription',
    category: 'Care Plan',
    amount: 499,
    status: 'pending',
    method: null,
    txnId: null,
    date: '2026-12-05',
    paidAt: null
  },
  {
    id: 'INV-2026-003',
    patientId: 'SC-PAT-102',
    service: 'Neuro-Clinic Complete Plan + Home Assessment',
    category: 'Doctor + Care Plan',
    amount: 1499,
    status: 'paid',
    method: 'NetBanking',
    txnId: 'TXN77294012',
    date: '2026-12-02',
    paidAt: '2026-12-02 04:15 PM'
  },
  {
    id: 'INV-2026-004',
    patientId: 'SC-PAT-103',
    service: 'Initial Cognitive Screening & Route Assessment',
    category: 'Diagnostic Fee',
    amount: 600,
    status: 'pending',
    method: null,
    txnId: null,
    date: '2026-12-06',
    paidAt: null
  }
];

export function getInvoices() {
  const stored = readLocalJSON(INVOICES_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  writeLocalJSON(INVOICES_KEY, DEFAULT_INVOICES);
  syncStoreToIndexedDB('invoices', DEFAULT_INVOICES);
  return DEFAULT_INVOICES;
}

export function saveInvoices(invoices) {
  writeLocalJSON(INVOICES_KEY, invoices);
  syncStoreToIndexedDB('invoices', invoices);
  pushCollectionToBackend('invoices', invoices);
  return invoices;
}

export function createInvoice({ patientId, service, category, amount, planName = null }) {
  const cleanAmount = Number(amount);
  if (!patientId || !service?.trim() || Number.isNaN(cleanAmount) || cleanAmount <= 0) {
    return getInvoices();
  }
  const current = getInvoices();
  const nextInvoice = {
    id: `INV-2026-${String(current.length + 1).padStart(3, '0')}`,
    patientId,
    service: service.trim(),
    category: category || 'Consultation Fee',
    amount: cleanAmount,
    ...(planName ? { planName } : {}),
    status: 'pending',
    method: null,
    txnId: null,
    date: new Date().toISOString().slice(0, 10),
    paidAt: null
  };
  return saveInvoices([nextInvoice, ...current]);
}

export function payInvoice(invoiceId, method = 'UPI QR (GPay / PhonePe)', utrNumber = '') {
  const cleanUtr = String(utrNumber || '').trim().toUpperCase();
  const current = getInvoices();
  const nowStr = `${new Date().toISOString().slice(0, 10)} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  const updated = current.map((inv) => {
    if (inv.id === invoiceId) {
      return {
        ...inv,
        status: 'paid',
        method,
        txnId: cleanUtr || `UTR${Math.floor(100000000000 + Math.random() * 899999999999)}`,
        paidAt: nowStr
      };
    }
    return inv;
  });
  return saveInvoices(updated);
}

const CURRENT_MONTH = new Date().toISOString().slice(0, 7);

export const DEFAULT_CONSULTATIONS = [
  {
    id: 'CNS-2026-001',
    patientId: 'SC-PAT-102',
    doctorId: 'SC-DOC-301',
    doctorName: 'Dr. Vikram Mehta',
    date: `${CURRENT_MONTH}-08`,
    slot: '11:00 AM',
    reason: 'Monthly Neuro-Geriatric Checkup & Sundowning Review',
    status: 'completed',
    coveredByPlan: true,
    fee: 0,
    monthKey: CURRENT_MONTH,
    createdAt: `${CURRENT_MONTH}-04`
  }
];

/** Load persisted consultations from localStorage / IndexedDB. */
export function getConsultations() {
  const stored = readLocalJSON(CONSULTATIONS_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  writeLocalJSON(CONSULTATIONS_KEY, DEFAULT_CONSULTATIONS);
  syncStoreToIndexedDB('consultations', DEFAULT_CONSULTATIONS);
  return DEFAULT_CONSULTATIONS;
}

/** Persist consultations list to localStorage + IndexedDB. */
export function saveConsultations(list) {
  writeLocalJSON(CONSULTATIONS_KEY, list);
  syncStoreToIndexedDB('consultations', list);
  pushCollectionToBackend('consultations', list);
  return list;
}

/** Compute monthly included consultation usage & remaining quota for a patient. */
export function getMonthlyConsultQuota(patientId, carePlanName) {
  const isCompletePlan = getCarePlanTier(carePlanName) === 'clinic';
  const monthKey = new Date().toISOString().slice(0, 7);
  const all = getConsultations();
  const usedThisMonth = all.filter(
    (c) =>
      c.patientId === patientId &&
      c.monthKey === monthKey &&
      c.coveredByPlan &&
      c.status !== 'cancelled'
  ).length;
  const includedTotal = isCompletePlan ? MONTHLY_INCLUDED_CONSULTS : 0;
  return {
    isCompletePlan,
    includedTotal,
    usedThisMonth,
    remaining: Math.max(0, includedTotal - usedThisMonth)
  };
}

/** Book a new doctor consultation, marking coveredByPlan if Complete quota remains. */
export function bookConsultation({
  patientId,
  doctorId = 'SC-DOC-301',
  doctorName = 'Dr. Vikram Mehta',
  date,
  slot = '11:00 AM',
  reason,
  coveredByPlan = false,
  fee = 0
}) {
  if (!patientId || !date || !reason?.trim()) return getConsultations();
  const current = getConsultations();
  const monthKey = String(date).slice(0, 7) || new Date().toISOString().slice(0, 7);
  const next = {
    id: `CNS-2026-${String(current.length + 1).padStart(3, '0')}`,
    patientId,
    doctorId,
    doctorName,
    date,
    slot,
    reason: reason.trim(),
    status: 'scheduled',
    coveredByPlan: Boolean(coveredByPlan),
    fee: Number(fee) || 0,
    monthKey,
    createdAt: new Date().toISOString().slice(0, 10)
  };
  return saveConsultations([next, ...current]);
}

/** Update status of a booked consultation ('scheduled' | 'completed' | 'cancelled'). */
export function updateConsultationStatus(consultId, status) {
  const updated = getConsultations().map((c) => (c.id === consultId ? { ...c, status } : c));
  return saveConsultations(updated);
}

// ---------- Super Admin Dynamic Care Plans & Consultation Types ----------

const CARE_PLANS_KEY = 'smriticare_care_plans_v1';
const CONSULT_TYPES_KEY = 'smriticare_consult_types_v1';

export const DEFAULT_CONSULTATION_TYPES = [
  { id: 'ctype-neuro', nameEn: 'Neuro-Geriatrics Consultation', nameHi: 'न्यूरो-वृद्धावस्था परामर्श', fee: 800, duration: '30 mins' },
  { id: 'ctype-followup', nameEn: 'Memory & Cognitive Follow-up', nameHi: 'स्मृति फॉलो-अप परामर्श', fee: 500, duration: '15 mins' },
  { id: 'ctype-home', nameEn: 'Home Geriatric Assessment', nameHi: 'होम विज़िट मूल्यांकन', fee: 1200, duration: '45 mins' }
];

export function getCarePlans() {
  const stored = readLocalJSON(CARE_PLANS_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) return stored;
  return CARE_PLANS;
}

export function upsertCarePlan(planData) {
  const current = getCarePlans();
  const cleanPrice = Math.max(0, Number(planData.price) || 0);
  const featuresEn = Array.isArray(planData.featuresEn)
    ? planData.featuresEn
    : String(planData.featuresEn || '').split(',').map((s) => s.trim()).filter(Boolean);
  const featuresHi = Array.isArray(planData.featuresHi) && planData.featuresHi.length > 0
    ? planData.featuresHi
    : featuresEn;

  const existingIdx = current.findIndex((p) => p.id === planData.id);
  let next;
  if (existingIdx >= 0) {
    next = current.map((p, i) => (
      i === existingIdx
        ? {
            ...p,
            nameEn: String(planData.nameEn || p.nameEn).trim(),
            nameHi: String(planData.nameHi || planData.nameEn || p.nameHi).trim(),
            price: cleanPrice,
            badgeEn: String(planData.badgeEn ?? p.badgeEn).trim() || 'Care Plan',
            badgeHi: String(planData.badgeHi ?? planData.badgeEn ?? p.badgeHi).trim() || 'योजना',
            featuresEn: featuresEn.length ? featuresEn : p.featuresEn,
            featuresHi: featuresHi.length ? featuresHi : p.featuresHi
          }
        : p
    ));
  } else {
    const newId = planData.id || `plan-custom-${Date.now()}`;
    next = [
      ...current,
      {
        id: newId,
        nameEn: String(planData.nameEn || 'New Care Plan').trim(),
        nameHi: String(planData.nameHi || planData.nameEn || 'नई योजना').trim(),
        price: cleanPrice,
        badgeEn: String(planData.badgeEn || 'Custom').trim(),
        badgeHi: String(planData.badgeHi || planData.badgeEn || 'विशेष').trim(),
        featuresEn: featuresEn.length ? featuresEn : ['Custom care support'],
        featuresHi: featuresHi.length ? featuresHi : ['विशेष देखभाल सुविधा']
      }
    ];
  }
  writeLocalJSON(CARE_PLANS_KEY, next);
  return next;
}

export function deleteCarePlan(planId) {
  if (planId === 'plan-basic') return getCarePlans();
  const next = getCarePlans().filter((p) => p.id !== planId);
  writeLocalJSON(CARE_PLANS_KEY, next);
  return next;
}

export function getConsultationTypes() {
  const stored = readLocalJSON(CONSULT_TYPES_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) return stored;
  return DEFAULT_CONSULTATION_TYPES;
}

export function upsertConsultationType(typeData) {
  const current = getConsultationTypes();
  const cleanFee = Math.max(0, Number(typeData.fee) || 0);
  const existingIdx = current.findIndex((c) => c.id === typeData.id);
  let next;
  if (existingIdx >= 0) {
    next = current.map((c, i) => (
      i === existingIdx
        ? {
            ...c,
            nameEn: String(typeData.nameEn || c.nameEn).trim(),
            nameHi: String(typeData.nameHi || typeData.nameEn || c.nameHi).trim(),
            fee: cleanFee,
            duration: String(typeData.duration || c.duration || '30 mins').trim()
          }
        : c
    ));
  } else {
    next = [
      ...current,
      {
        id: `ctype-${Date.now()}`,
        nameEn: String(typeData.nameEn || 'Consultation').trim(),
        nameHi: String(typeData.nameHi || typeData.nameEn || 'परामर्श').trim(),
        fee: cleanFee,
        duration: String(typeData.duration || '30 mins').trim()
      }
    ];
  }
  writeLocalJSON(CONSULT_TYPES_KEY, next);
  return next;
}

export function deleteConsultationType(typeId) {
  const current = getConsultationTypes();
  if (current.length <= 1) return current;
  const next = current.filter((c) => c.id !== typeId);
  writeLocalJSON(CONSULT_TYPES_KEY, next);
  return next;
}
