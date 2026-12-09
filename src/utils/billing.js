// Care Plans, Doctor Consultation Fees & Invoice Manager (IndexedDB + localStorage)
import { readLocalJSON, syncStoreToIndexedDB, writeLocalJSON } from './db';

const INVOICES_KEY = 'smriticare_invoices_v1';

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
  return invoices;
}

export function createInvoice({ patientId, service, category, amount }) {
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
    status: 'pending',
    method: null,
    txnId: null,
    date: new Date().toISOString().slice(0, 10),
    paidAt: null
  };
  return saveInvoices([nextInvoice, ...current]);
}

export function payInvoice(invoiceId, method = 'UPI (BHIM / GPay)') {
  const current = getInvoices();
  const nowStr = `${new Date().toISOString().slice(0, 10)} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  const updated = current.map((inv) => {
    if (inv.id === invoiceId) {
      return {
        ...inv,
        status: 'paid',
        method,
        txnId: `TXN${Math.floor(10000000 + Math.random() * 89999999)}`,
        paidAt: nowStr
      };
    }
    return inv;
  });
  return saveInvoices(updated);
}
