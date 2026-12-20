import { useState } from 'react';
import {
  bookConsultation,
  buildUpiDeepLink,
  createInvoice,
  deleteCarePlan,
  deleteConsultationType,
  getCarePlans,
  getCarePlanTier,
  getConsultations,
  getConsultationTypes,
  getInvoices,
  getMonthlyConsultQuota,
  payInvoice,
  UPI_CONFIG,
  upsertCarePlan,
  upsertConsultationType
} from '../utils/billing';
import { getDisplayName, getUsers, updateUserProfile } from '../utils/auth';
import { sound } from '../utils/audio';
import { downloadReceiptPdf, openReceiptPdfForPrint } from '../utils/pdfReceipt';
import upiQrImg from '../assets/upi-qr.jpg';

export default function BillingPortal({
  lang,
  currentUser,
  onUserUpdated,
  onBack
}) {
  const [invoices, setInvoices] = useState(() => getInvoices());
  const [consultations, setConsultations] = useState(() => getConsultations());
  const [carePlans, setCarePlans] = useState(() => getCarePlans());
  const [consultTypes, setConsultTypes] = useState(() => getConsultationTypes());
  const [selectedConsultTypeId, setSelectedConsultTypeId] = useState(() => getConsultationTypes()[0]?.id || '');
  const isSuperAdmin = Boolean(currentUser?.isSuperAdmin);

  // Super Admin Plan & Consultation Type editor state
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [planForm, setPlanForm] = useState({ nameEn: '', price: '', badgeEn: '', featuresEn: '' });
  const [editingConsultTypeId, setEditingConsultTypeId] = useState(null);
  const [consultTypeForm, setConsultTypeForm] = useState({ nameEn: '', fee: '', duration: '30 mins' });
  const [paymentMethod, setPaymentMethod] = useState('UPI QR (GPay / PhonePe)');
  const [checkoutInvoice, setCheckoutInvoice] = useState(null);
  const [utrInput, setUtrInput] = useState('');
  const [utrError, setUtrError] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [receiptModal, setReceiptModal] = useState(null);
  const [toast, setToast] = useState('');

  const allUsers = getUsers();
  const patients = allUsers.filter((u) => u.role === 'patient');
  const isStaff = currentUser?.role === 'admin' || currentUser?.role === 'doctor';
  const caregiverPatients = currentUser?.role === 'caregiver'
    ? patients.filter((p) => (allUsers.find((u) => u.id === currentUser.id)?.assignedPatientIds || []).includes(p.id))
    : patients;
  const selectablePatients = caregiverPatients.length > 0 ? caregiverPatients : patients;

  const [selectedPatientId, setSelectedPatientId] = useState(
    () => (currentUser?.role === 'patient' ? currentUser.id : (selectablePatients[0]?.id || 'SC-PAT-101'))
  );

  const targetPatientId = currentUser?.role === 'patient' ? currentUser.id : selectedPatientId;
  const targetPatient = allUsers.find((u) => u.id === targetPatientId) || patients[0];
  const activeTier = getCarePlanTier(targetPatient?.carePlan);
  const consultQuota = getMonthlyConsultQuota(targetPatientId, targetPatient?.carePlan);

  const [consultForm, setConsultForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    slot: '11:00 AM',
    reason: 'Neuro-Geriatric Review & Cognitive Progress Check'
  });

  const [newBill, setNewBill] = useState({
    patientId: patients[0]?.id || 'SC-PAT-101',
    service: 'Neuro-Geriatrics Follow-up Consultation',
    category: 'Doctor Consultation',
    amount: '800'
  });

  // Filter visible invoices based on role
  const visibleInvoices = (() => {
    if (isStaff) return invoices;
    if (currentUser?.role === 'patient') {
      return invoices.filter((inv) => inv.patientId === currentUser.id);
    }
    if (currentUser?.role === 'caregiver') {
      const cg = allUsers.find((u) => u.id === currentUser.id);
      const assigned = cg?.assignedPatientIds || [];
      return assigned.length > 0
        ? invoices.filter((inv) => assigned.includes(inv.patientId))
        : invoices;
    }
    return invoices;
  })();

  const totalPaid = visibleInvoices
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + i.amount, 0);
  const totalPending = visibleInvoices
    .filter((i) => i.status === 'pending')
    .reduce((sum, i) => sum + i.amount, 0);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const openCheckoutModal = (invoice) => {
    sound.playCardFlip();
    setCheckoutInvoice(invoice);
    setUtrInput('');
    setUtrError('');
    setCopiedUpi(false);
  };

  const handleConfirmUpiPayment = (e) => {
    e.preventDefault();
    const cleaned = utrInput.trim().replace(/\s+/g, '');
    if (cleaned.length < 8) {
      sound.playGentleMiss();
      setUtrError(
        lang === 'hi'
          ? 'कृपया भुगतान के बाद प्राप्त कम से कम 8–12 अंकों का UPI / UTR संदर्भ नंबर दर्ज करें।'
          : 'Please enter the valid 8–12 digit UPI / UTR reference ID from your payment app.'
      );
      return;
    }

    sound.playVictory();
    const paidTarget = checkoutInvoice;
    const updated = payInvoice(paidTarget.id, paymentMethod, cleaned);
    setInvoices(updated);
    const paidInv = updated.find((i) => i.id === paidTarget.id);

    // Activate upgraded Care Plan ONLY once UPI / UTR payment is confirmed
    const planToActivate = paidTarget.planName
      || (paidTarget.category === 'Care Plan'
        ? (paidTarget.amount >= 1499 ? 'Neuro-Clinic Complete' : paidTarget.amount >= 499 ? 'Family Care Pro' : 'Smriti Basic')
        : null);
    if (planToActivate) {
      const profRes = updateUserProfile(paidTarget.patientId, { carePlan: planToActivate });
      if (profRes.ok && currentUser?.id === paidTarget.patientId && onUserUpdated) {
        onUserUpdated(profRes.user);
      }
    }

    setCheckoutInvoice(null);
    setUtrInput('');
    setUtrError('');
    if (paidInv) setReceiptModal(paidInv);
    showToast(
      planToActivate
        ? (lang === 'hi'
            ? `भुगतान सफल (UTR: ${cleaned}) — "${planToActivate}" सक्रिय हो गया!`
            : `UPI confirmed (UTR: ${cleaned}) — "${planToActivate}" activated!`)
        : (lang === 'hi'
            ? `UPI भुगतान दर्ज हुआ (UTR: ${cleaned})!`
            : `UPI payment confirmed (UTR: ${cleaned})!`)
    );
  };

  const handleCopyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(UPI_CONFIG.pa);
      sound.playCardFlip();
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Fallback if clipboard blocked
    }
  };

  const getReceiptParams = (inv) => {
    const patient = allUsers.find((u) => u.id === inv.patientId);
    const patientName = patient ? getDisplayName(patient, lang) : inv.patientId;
    return {
      invoice: inv,
      patientName,
      payeeName: UPI_CONFIG.pn,
      payeeUpi: UPI_CONFIG.pa
    };
  };

  const handlePrintReceipt = () => {
    if (!receiptModal) return;
    sound.playCardFlip();
    const params = getReceiptParams(receiptModal);
    const opened = openReceiptPdfForPrint(params);
    if (opened) {
      showToast(
        lang === 'hi'
          ? 'प्रिंट के लिए A4 PDF खोला गया है (Print / Ctrl+P दबाएं)।'
          : 'Opened A4 PDF for printing — click the Print icon or press Ctrl+P.'
      );
      return;
    }
    // Fallback if popups are blocked by embedded viewer
    downloadReceiptPdf(params);
    showToast(
      lang === 'hi'
        ? 'पॉपअप ब्लॉक था, इसलिए PDF डाउनलोड किया गया है — इसे खोलकर प्रिंट करें।'
        : 'Popup blocked by host app — downloaded PDF receipt so you can open & print it directly.'
    );
  };

  const handleDownloadReceipt = () => {
    if (!receiptModal) return;
    sound.playMatchSuccess();
    downloadReceiptPdf(getReceiptParams(receiptModal));
    showToast(
      lang === 'hi'
        ? `PDF रसीद ${receiptModal.id}.pdf डाउनलोड हो गई!`
        : `PDF receipt SmritiCare-Receipt-${receiptModal.id}.pdf downloaded!`
    );
  };

  const handleCreateBill = (e) => {
    e.preventDefault();
    sound.playMatchSuccess();
    const updated = createInvoice(newBill);
    setInvoices(updated);
    showToast(lang === 'hi' ? 'नया शुल्क बिल जारी किया गया।' : 'New fee invoice created.');
  };

  const handleSelectPlan = (plan) => {
    sound.playMatchSuccess();
    if (plan.price === 0) {
      const res = updateUserProfile(targetPatientId, { carePlan: plan.nameEn });
      if (res.ok && currentUser?.id === targetPatientId && onUserUpdated) {
        onUserUpdated(res.user);
      }
      showToast(
        lang === 'hi'
          ? `"${plan.nameHi}" योजना सक्रिय की गई!`
          : `Switched care plan to "${plan.nameEn}"!`
      );
      return;
    }

    const updated = createInvoice({
      patientId: targetPatientId,
      service: `${plan.nameEn} — Monthly Subscription`,
      category: 'Care Plan',
      amount: plan.price,
      planName: plan.nameEn
    });
    setInvoices(updated);
    if (updated[0]) {
      openCheckoutModal(updated[0]);
    }
    showToast(
      lang === 'hi'
        ? `"${plan.nameHi}" सक्रिय करने के लिए ₹${plan.price} का UPI भुगतान पूरा करें।`
        : `Complete ₹${plan.price} UPI payment to activate "${plan.nameEn}".`
    );
  };

  const handleSavePlanForm = (e) => {
    e.preventDefault();
    if (!isSuperAdmin || !planForm.nameEn.trim()) return;
    sound.playMatchSuccess();
    const updated = upsertCarePlan({
      id: editingPlanId || undefined,
      nameEn: planForm.nameEn,
      price: Number(planForm.price) || 0,
      badgeEn: planForm.badgeEn,
      featuresEn: planForm.featuresEn
    });
    setCarePlans(updated);
    setEditingPlanId(null);
    setPlanForm({ nameEn: '', price: '', badgeEn: '', featuresEn: '' });
    showToast(lang === 'hi' ? 'योजना और शुल्क सफलतापूर्वक सेव हुए!' : 'Care plan & fee updated successfully!');
  };

  const handleSaveConsultTypeForm = (e) => {
    e.preventDefault();
    if (!isSuperAdmin || !consultTypeForm.nameEn.trim()) return;
    sound.playMatchSuccess();
    const updated = upsertConsultationType({
      id: editingConsultTypeId || undefined,
      nameEn: consultTypeForm.nameEn,
      fee: Number(consultTypeForm.fee) || 0,
      duration: consultTypeForm.duration || '30 mins'
    });
    setConsultTypes(updated);
    setEditingConsultTypeId(null);
    setConsultTypeForm({ nameEn: '', fee: '', duration: '30 mins' });
    showToast(lang === 'hi' ? 'परामर्श प्रकार और शुल्क सेव हुए!' : 'Consultation type & fee saved!');
  };

  const handleBookConsultation = (e) => {
    e.preventDefault();
    const coveredByPlan = consultQuota.remaining > 0;
    const doctorUser = allUsers.find((u) => u.id === (targetPatient?.consultingDoctorId || 'SC-DOC-301'));
    const chosenType = consultTypes.find((ct) => ct.id === selectedConsultTypeId) || consultTypes[0];
    const consultFee = coveredByPlan ? 0 : (Number(chosenType?.fee) || Number(doctorUser?.consultationFee) || 800);

    sound.playMatchSuccess();
    const updatedConsults = bookConsultation({
      patientId: targetPatientId,
      doctorId: doctorUser?.id || 'SC-DOC-301',
      doctorName: getDisplayName(doctorUser, 'en') || 'Dr. Vikram Mehta',
      date: consultForm.date,
      slot: consultForm.slot,
      reason: `${chosenType?.nameEn || 'Consultation'} — ${consultForm.reason}`,
      coveredByPlan,
      fee: consultFee
    });
    setConsultations(updatedConsults);

    if (!coveredByPlan) {
      const invUpdated = createInvoice({
        patientId: targetPatientId,
        service: `${chosenType?.nameEn || 'Doctor Consultation'} (${consultForm.date} • ${consultForm.slot})`,
        category: 'Doctor Consultation',
        amount: consultFee
      });
      setInvoices(invUpdated);
      if (invUpdated[0]) openCheckoutModal(invUpdated[0]);
      showToast(
        lang === 'hi'
          ? `परामर्श बुक हुआ — ₹${consultFee} शुल्क भुगतान के लिए UPI QR खोलें।`
          : `Consultation booked — complete ₹${consultFee} UPI payment to confirm.`
      );
    } else {
      showToast(
        lang === 'hi'
          ? `परामर्श बुक हुआ (Neuro-Clinic Complete के अंतर्गत निःशुल्क)!`
          : `Consultation booked (Included FREE in Neuro-Clinic Complete)!`
      );
    }
  };

  const visibleConsultations = consultations.filter((c) => {
    if (isStaff) return true;
    if (currentUser?.role === 'patient') return c.patientId === currentUser.id;
    return selectablePatients.some((p) => p.id === c.patientId);
  });

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '26px' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #190F33 0%, #341D6B 100%)',
        color: 'white',
        borderRadius: '24px',
        padding: '26px 32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        border: '2px solid rgba(232, 156, 25, 0.45)',
        boxShadow: 'var(--shadow-md)'
      }}>
        <div>
          <span className="tag-badge" style={{ backgroundColor: '#E89C19', color: '#170E2E', marginBottom: '8px' }}>
            💳 {lang === 'hi' ? 'शुल्क एवं परामर्श बिलिंग मंच' : 'SmritiCare Fee & Consultation Platform'}
          </span>
          <h2 style={{ margin: '4px 0', fontSize: 'calc(clamp(22px, 3vw, 30px) * var(--font-scale))', fontWeight: '800' }}>
            {lang === 'hi' ? 'केयर प्लान, डॉक्टर शुल्क और रसीद प्रबंधन' : 'Care Plans, Doctor Consultation Fees & Receipts'}
          </h2>
          <p style={{ margin: 0, color: '#CBD5E1', fontSize: 'calc(14px * var(--font-scale))' }}>
            {lang === 'hi'
              ? `किसी भी UPI ऐप (GPay / PhonePe / Paytm / BHIM) से ${UPI_CONFIG.pa} पर QR स्कैन करके तुरंत शुल्क भुगतान करें।`
              : `Scan & pay directly via any UPI app (GPay / PhonePe / Paytm / BHIM) to ${UPI_CONFIG.pn} (${UPI_CONFIG.pa}).`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playCardFlip();
            onBack();
          }}
          className="elder-btn"
          style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: 'white', border: '1px solid rgba(255,255,255,0.35)', fontSize: 'calc(14px * var(--font-scale))', minHeight: '44px' }}
        >
          ◀ {lang === 'hi' ? 'डैशबोर्ड पर लौटें' : 'Back to Dashboard'}
        </button>
      </div>

      {toast && (
        <div style={{
          backgroundColor: 'var(--success-green-light)',
          border: '2px solid var(--success-green)',
          color: 'var(--success-green)',
          borderRadius: '14px',
          padding: '12px 18px',
          fontWeight: '800',
          textAlign: 'center'
        }}>
          ✅ {toast}
        </div>
      )}

      {/* KPI Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div style={kpiStyle('var(--success-green)')}>
          <div style={kpiLabel}>{lang === 'hi' ? 'कुल भुगतान प्राप्त' : 'Total Fees Paid'}</div>
          <div style={{ fontSize: 'calc(32px * var(--font-scale))', fontWeight: '800', color: 'var(--success-green)' }}>₹{totalPaid.toLocaleString()}</div>
        </div>
        <div style={kpiStyle('#D97706')}>
          <div style={kpiLabel}>{lang === 'hi' ? 'बकाया शुल्क' : 'Pending Dues'}</div>
          <div style={{ fontSize: 'calc(32px * var(--font-scale))', fontWeight: '800', color: '#D97706' }}>₹{totalPending.toLocaleString()}</div>
        </div>
        <div style={kpiStyle('var(--primary-purple)')}>
          <div style={kpiLabel}>{lang === 'hi' ? 'कुल बिल / रसीदें' : 'Total Invoices'}</div>
          <div style={{ fontSize: 'calc(32px * var(--font-scale))', fontWeight: '800', color: 'var(--primary-purple)' }}>{visibleInvoices.length}</div>
        </div>
      </div>

      {/* Care Plans */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <h3 style={{ margin: 0, fontSize: 'calc(20px * var(--font-scale))', color: 'var(--primary-purple)', fontWeight: '800' }}>
            🌟 {lang === 'hi' ? 'मासिक देखभाल व डॉक्टर परामर्श योजनाएं' : 'Monthly Care & Doctor Supervision Plans'}
          </h3>
          {currentUser?.role !== 'patient' && selectablePatients.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', color: 'var(--text-muted)' }}>
                {lang === 'hi' ? 'रोगी खाता:' : 'For Patient:'}
              </span>
              <select
                value={targetPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                style={{ ...fieldStyle, width: 'auto' }}
              >
                {selectablePatients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} — {getDisplayName(p, lang)} ({p.carePlan || 'Smriti Basic'})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px' }}>
          {carePlans.map((plan) => {
            const isCurrentActive = plan.id === `plan-${activeTier}`;
            return (
              <div
                key={plan.id}
                style={{
                  backgroundColor: 'white',
                  borderRadius: '22px',
                  padding: '24px',
                  border: isCurrentActive
                    ? '3px solid var(--success-green)'
                    : plan.price === 499
                      ? '2.5px solid var(--accent-gold)'
                      : '1.5px solid var(--border-soft)',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '16px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                    <span className="tag-badge" style={{ backgroundColor: 'var(--accent-gold-soft)', color: '#B45309' }}>
                      {lang === 'hi' ? plan.badgeHi : plan.badgeEn}
                    </span>
                    {isCurrentActive && (
                      <span className="tag-badge" style={{ backgroundColor: 'var(--success-green-light)', color: 'var(--success-green)' }}>
                        ✓ {lang === 'hi' ? 'सक्रिय प्लान' : 'Active Plan'}
                      </span>
                    )}
                  </div>
                  <h4 style={{ margin: '4px 0 6px', fontSize: 'calc(20px * var(--font-scale))', color: 'var(--primary-purple)' }}>
                    {lang === 'hi' ? plan.nameHi : plan.nameEn}
                  </h4>
                  <div style={{ fontSize: 'calc(28px * var(--font-scale))', fontWeight: '800', color: 'var(--text-dark)', marginBottom: '12px' }}>
                    ₹{plan.price} <span style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '600', color: 'var(--text-muted)' }}>/ month</span>
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-muted)', lineHeight: 1.7 }}>
                    {(lang === 'hi' ? plan.featuresHi : plan.featuresEn).map((feat, i) => (
                      <li key={i}>{feat}</li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrentActive}
                  onClick={() => handleSelectPlan(plan)}
                  className="elder-btn"
                  style={{
                    backgroundColor: isCurrentActive
                      ? '#E2E8F0'
                      : plan.price === 499
                        ? 'var(--accent-gold)'
                        : 'var(--primary-purple)',
                    color: isCurrentActive
                      ? '#475569'
                      : plan.price === 499
                        ? 'var(--text-dark)'
                        : 'white',
                    width: '100%',
                    fontSize: 'calc(15px * var(--font-scale))',
                    minHeight: '44px',
                    cursor: isCurrentActive ? 'default' : 'pointer'
                  }}
                >
                  {isCurrentActive
                    ? (lang === 'hi' ? '✓ वर्तमान में सक्रिय' : '✓ Currently Active')
                    : plan.price === 0
                      ? (lang === 'hi' ? 'निःशुल्क चुनें' : 'Select Basic')
                      : (lang === 'hi' ? 'अपग्रेड व UPI भुगतान करें' : 'Upgrade & Pay via UPI')}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Doctor Consultation Booking & 2-Consult/Month Tracker */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '24px',
        padding: '26px',
        boxShadow: 'var(--shadow-sm)',
        border: '2px solid #BAE6FD',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 'calc(20px * var(--font-scale))', color: '#0369A1', fontWeight: '800' }}>
              🩺 {lang === 'hi' ? 'डॉक्टर परामर्श बुकिंग (Consultation Booking)' : 'Doctor Consultation Booking & Monthly Allowance'}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)' }}>
              {consultQuota.isCompletePlan
                ? (lang === 'hi'
                    ? `Neuro-Clinic Complete सक्रिय: इस माह ${consultQuota.usedThisMonth}/${consultQuota.includedTotal} निःशुल्क परामर्श उपयोग (${consultQuota.remaining} शेष)।`
                    : `Neuro-Clinic Complete Active: ${consultQuota.usedThisMonth}/${consultQuota.includedTotal} included consults used this month (${consultQuota.remaining} remaining).`)
                : (lang === 'hi'
                    ? 'Basic / Pro प्लान पर डॉक्टर परामर्श ₹800 प्रति सत्र है। Complete (₹1,499/माह) में 2 मासिक परामर्श निःशुल्क हैं।'
                    : 'Basic / Pro pays ₹800 per consultation. Neuro-Clinic Complete (₹1,499/mo) includes 2 FREE monthly consultations.')}
            </p>
          </div>
          <span className="tag-badge" style={{
            backgroundColor: consultQuota.remaining > 0 ? 'var(--success-green-light)' : '#FFF7ED',
            color: consultQuota.remaining > 0 ? 'var(--success-green)' : '#C2410C'
          }}>
            {consultQuota.remaining > 0
              ? `✓ ${consultQuota.remaining}/2 ${lang === 'hi' ? 'निःशुल्क शेष' : 'Free Included Left'}`
              : (lang === 'hi' ? '₹800 मानक शुल्क' : '₹800 Standard Fee')}
          </span>
        </div>

        <form
          onSubmit={handleBookConsultation}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
            alignItems: 'end',
            backgroundColor: '#F8FAFC',
            padding: '16px',
            borderRadius: '16px',
            border: '1px solid #E2E8F0'
          }}
        >
          <div>
            <label style={labelStyle}>{lang === 'hi' ? 'परामर्श प्रकार' : 'Consultation Type'}</label>
            <select
              value={selectedConsultTypeId}
              onChange={(e) => setSelectedConsultTypeId(e.target.value)}
              style={fieldStyle}
            >
              {consultTypes.map((ct) => (
                <option key={ct.id} value={ct.id}>
                  {lang === 'hi' ? ct.nameHi : ct.nameEn} — ₹{ct.fee} ({ct.duration})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>{lang === 'hi' ? 'तारीख (Date)' : 'Date'}</label>
            <input
              type="date"
              required
              value={consultForm.date}
              onChange={(e) => setConsultForm({ ...consultForm, date: e.target.value })}
              style={fieldStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>{lang === 'hi' ? 'समय स्लॉट' : 'Time Slot'}</label>
            <select
              value={consultForm.slot}
              onChange={(e) => setConsultForm({ ...consultForm, slot: e.target.value })}
              style={fieldStyle}
            >
              <option value="10:00 AM">10:00 AM</option>
              <option value="11:00 AM">11:00 AM</option>
              <option value="04:00 PM">04:00 PM</option>
              <option value="06:00 PM">06:00 PM</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>{lang === 'hi' ? 'परामर्श का कारण' : 'Consultation Purpose'}</label>
            <input
              type="text"
              required
              value={consultForm.reason}
              onChange={(e) => setConsultForm({ ...consultForm, reason: e.target.value })}
              style={fieldStyle}
            />
          </div>
          <button
            type="submit"
            className="elder-btn"
            style={{
              backgroundColor: consultQuota.remaining > 0 ? 'var(--success-green)' : '#0288D1',
              color: 'white',
              fontSize: 'calc(14px * var(--font-scale))',
              minHeight: '42px'
            }}
          >
            {consultQuota.remaining > 0
              ? `📅 ${lang === 'hi' ? 'निःशुल्क बुक करें (₹0)' : 'Book Free Consult (₹0)'}`
              : `📅 ${lang === 'hi' ? 'बुक व भुगतान करें (₹800)' : 'Book & Pay (₹800)'}`}
          </button>
        </form>

        {visibleConsultations.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
            {visibleConsultations.slice(0, 4).map((c) => (
              <div key={c.id} style={{ padding: '12px 14px', borderRadius: '14px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: 'calc(13px * var(--font-scale))' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '800', marginBottom: '4px' }}>
                  <span style={{ color: 'var(--primary-purple)' }}>{c.id} • {c.patientId}</span>
                  <span style={{ color: c.status === 'completed' ? 'var(--success-green)' : '#0369A1' }}>
                    {c.status.toUpperCase()}
                  </span>
                </div>
                <div style={{ fontWeight: '700' }}>{c.doctorName} — {c.date} ({c.slot})</div>
                <div style={{ color: 'var(--text-muted)', marginTop: '2px' }}>{c.reason}</div>
                <div style={{ marginTop: '6px', fontWeight: '700', color: c.coveredByPlan ? 'var(--success-green)' : '#B45309' }}>
                  {c.coveredByPlan ? '✓ Included in Complete Plan (₹0)' : `Fee: ₹${c.fee || 800}`}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Staff Create Invoice Form (Doctor / Admin only) */}
      {isStaff && (
        <form
          onSubmit={handleCreateBill}
          style={{
            backgroundColor: 'white',
            borderRadius: '22px',
            padding: '24px',
            boxShadow: 'var(--shadow-sm)',
            border: '2px solid var(--primary-purple-light)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
            alignItems: 'end'
          }}
        >
          <div>
            <label style={labelStyle}>{lang === 'hi' ? 'रोगी चुनें' : 'Patient'}</label>
            <select value={newBill.patientId} onChange={(e) => setNewBill({ ...newBill, patientId: e.target.value })} style={fieldStyle}>
              {patients.map((p) => <option key={p.id} value={p.id}>{p.id} — {getDisplayName(p, lang)}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>{lang === 'hi' ? 'सेवा / परामर्श विवरण' : 'Service Description'}</label>
            <input type="text" required value={newBill.service} onChange={(e) => setNewBill({ ...newBill, service: e.target.value })} style={fieldStyle} />
          </div>
          <div>
            <label style={labelStyle}>{lang === 'hi' ? 'श्रेणी' : 'Category'}</label>
            <select value={newBill.category} onChange={(e) => setNewBill({ ...newBill, category: e.target.value })} style={fieldStyle}>
              <option value="Doctor Consultation">Doctor Consultation</option>
              <option value="Caregiver Fee">Caregiver Fee</option>
              <option value="Diagnostic Assessment">Diagnostic Assessment</option>
              <option value="Care Plan">Care Plan</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>{lang === 'hi' ? 'राशि (₹)' : 'Amount (₹)'}</label>
            <input type="number" min="1" required value={newBill.amount} onChange={(e) => setNewBill({ ...newBill, amount: e.target.value })} style={fieldStyle} />
          </div>
          <button type="submit" className="elder-btn" style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontSize: 'calc(14px * var(--font-scale))', minHeight: '42px' }}>
            + {lang === 'hi' ? 'बिल जारी करें' : 'Raise Fee Invoice'}
          </button>
        </form>
      )}

      {/* Invoices Table */}
      <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '26px', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--border-soft)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, fontSize: 'calc(20px * var(--font-scale))', color: 'var(--primary-purple)', fontWeight: '800' }}>
            🧾 {lang === 'hi' ? 'शुल्क बिल और भुगतान इतिहास' : 'Consultation & Care Fee Invoices'}
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', color: 'var(--text-muted)' }}>
              {lang === 'hi' ? 'भुगतान माध्यम:' : 'Pay via:'}
            </span>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} style={{ ...fieldStyle, width: 'auto' }}>
              <option value="UPI QR (GPay / PhonePe)">UPI QR (GPay / PhonePe)</option>
              <option value="UPI App (Paytm / BHIM)">UPI App (Paytm / BHIM)</option>
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 'calc(14px * var(--font-scale))' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #E2E8F0', color: 'var(--text-muted)' }}>
                <th style={thStyle}>Invoice</th>
                <th style={thStyle}>Patient</th>
                <th style={thStyle}>Service</th>
                <th style={thStyle}>Amount</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleInvoices.map((inv) => (
                <tr key={inv.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ ...tdStyle, fontWeight: '800', color: 'var(--primary-purple)' }}>{inv.id}</td>
                  <td style={tdStyle}>{inv.patientId}</td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: '600' }}>{inv.service}</div>
                    <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)' }}>{inv.category} • {inv.date}</div>
                  </td>
                  <td style={{ ...tdStyle, fontWeight: '800' }}>₹{inv.amount}</td>
                  <td style={tdStyle}>
                    <span className="tag-badge" style={{
                      backgroundColor: inv.status === 'paid' ? 'var(--success-green-light)' : '#FFF7ED',
                      color: inv.status === 'paid' ? 'var(--success-green)' : '#C2410C'
                    }}>
                      {inv.status === 'paid' ? `✓ Paid (${inv.method})` : '⏳ Pending'}
                    </span>
                  </td>
                  <td style={tdStyle}>
                    {inv.status === 'pending' ? (
                      <button
                        type="button"
                        onClick={() => openCheckoutModal(inv)}
                        style={{
                          backgroundColor: 'var(--accent-gold)',
                          color: 'var(--text-dark)',
                          border: 'none',
                          borderRadius: '10px',
                          padding: '8px 16px',
                          fontWeight: '800',
                          fontSize: 'calc(13px * var(--font-scale))',
                          cursor: 'pointer',
                          boxShadow: '0 2px 8px rgba(232, 156, 25, 0.35)'
                        }}
                      >
                        📲 {lang === 'hi' ? 'अभी भुगतान करें' : 'Pay Now'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReceiptModal(inv)}
                        style={{
                          backgroundColor: '#F3F0F9',
                          color: 'var(--primary-purple)',
                          border: '1px solid #D8B4FE',
                          borderRadius: '10px',
                          padding: '7px 14px',
                          fontWeight: '700',
                          fontSize: 'calc(12px * var(--font-scale))',
                          cursor: 'pointer'
                        }}
                      >
                        🖨️ {lang === 'hi' ? 'रसीद' : 'Receipt'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SUPER ADMIN ONLY: Editable Plans, Fees & Consultation Types Manager */}
      {isSuperAdmin && (
        <div style={{
          backgroundColor: 'white',
          borderRadius: '24px',
          padding: '26px',
          boxShadow: 'var(--shadow-sm)',
          border: '2px solid #F59E0B',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px'
        }}>
          <div>
            <span className="tag-badge" style={{ backgroundColor: '#FEF3C7', color: '#92400E', marginBottom: '6px' }}>
              👑 {lang === 'hi' ? 'केवल सुपर एडमिन शुल्क प्रबंधन' : 'Super Admin Only • Dynamic Fee Control'}
            </span>
            <h3 style={{ margin: '4px 0 0', fontSize: 'calc(20px * var(--font-scale))', color: 'var(--primary-purple)', fontWeight: '800' }}>
              ⚙️ {lang === 'hi' ? 'केयर प्लान, शुल्क व परामर्श प्रकार संपादित करें' : 'Edit Care Plans, Fees & Consultation Types'}
            </h3>
          </div>

          <div style={{ backgroundColor: '#F8FAFC', borderRadius: '16px', padding: '16px', border: '1px solid #E2E8F0' }}>
            <h4 style={{ margin: '0 0 10px', fontSize: 'calc(15px * var(--font-scale))', color: 'var(--primary-purple)' }}>
              📦 {lang === 'hi' ? '1. केयर प्लान और शुल्क (₹)' : '1. Care Plans & Pricing (₹)'}
            </h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
              {carePlans.map((p) => (
                <div key={p.id} style={{ backgroundColor: 'white', border: '1.5px solid #DDD6FE', borderRadius: '12px', padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: 'calc(13px * var(--font-scale))' }}>
                  <strong>{p.nameEn}</strong> (₹{p.price})
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPlanId(p.id);
                      setPlanForm({ nameEn: p.nameEn, price: String(p.price), badgeEn: p.badgeEn || '', featuresEn: (p.featuresEn || []).join(', ') });
                    }}
                    style={{ border: 'none', backgroundColor: '#EDE9FE', color: 'var(--primary-purple)', borderRadius: '6px', padding: '3px 8px', fontWeight: '700', cursor: 'pointer', fontSize: 'calc(11px * var(--font-scale))' }}
                  >
                    ✏️ Edit
                  </button>
                  {p.id !== 'plan-basic' && (
                    <button
                      type="button"
                      onClick={() => setCarePlans(deleteCarePlan(p.id))}
                      style={{ border: 'none', backgroundColor: '#FEE2E2', color: '#B91C1C', borderRadius: '6px', padding: '3px 7px', fontWeight: '700', cursor: 'pointer', fontSize: 'calc(11px * var(--font-scale))' }}
                    >
                      🗑️
                    </button>
                  )}
                </div>
              ))}
            </div>
            <form onSubmit={handleSavePlanForm} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px', alignItems: 'end' }}>
              <div>
                <label style={labelStyle}>Plan Name *</label>
                <input required type="text" value={planForm.nameEn} onChange={(e) => setPlanForm((f) => ({ ...f, nameEn: e.target.value }))} placeholder="e.g. Annual Gold Care" style={fieldStyle} />
              </div>
              <div>
                <label style={labelStyle}>Price (₹) *</label>
                <input required type="number" min="0" value={planForm.price} onChange={(e) => setPlanForm((f) => ({ ...f, price: e.target.value }))} placeholder="e.g. 999" style={fieldStyle} />
              </div>
              <div>
                <label style={labelStyle}>Badge</label>
                <input type="text" value={planForm.badgeEn} onChange={(e) => setPlanForm((f) => ({ ...f, badgeEn: e.target.value }))} placeholder="e.g. Best Value" style={fieldStyle} />
              </div>
              <div>
                <label style={labelStyle}>Features (comma-separated)</label>
                <input type="text" value={planForm.featuresEn} onChange={(e) => setPlanForm((f) => ({ ...f, featuresEn: e.target.value }))} placeholder="Feature 1, Feature 2" style={fieldStyle} />
              </div>
              <button type="submit" className="elder-btn" style={{ backgroundColor: 'var(--primary-purple)', color: 'white', fontSize: 'calc(13px * var(--font-scale))', minHeight: '40px' }}>
                {editingPlanId ? '💾 Update Plan' : '➕ Add Plan'}
              </button>
            </form>
          </div>

          <div style={{ backgroundColor: '#F0F9FF', borderRadius: '16px', padding: '16px', border: '1px solid #BAE6FD' }}>
            <h4 style={{ margin: '0 0 10px', fontSize: 'calc(15px * var(--font-scale))', color: '#0369A1' }}>
              🩺 {lang === 'hi' ? '2. परामर्श प्रकार और शुल्क (₹)' : '2. Consultation Types & Fees (₹)'}
            </h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
              {consultTypes.map((ct) => (
                <div key={ct.id} style={{ backgroundColor: 'white', border: '1.5px solid #7DD3FC', borderRadius: '12px', padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: 'calc(13px * var(--font-scale))' }}>
                  <strong>{ct.nameEn}</strong> (₹{ct.fee} • {ct.duration})
                  <button
                    type="button"
                    onClick={() => {
                      setEditingConsultTypeId(ct.id);
                      setConsultTypeForm({ nameEn: ct.nameEn, fee: String(ct.fee), duration: ct.duration || '30 mins' });
                    }}
                    style={{ border: 'none', backgroundColor: '#E0F2FE', color: '#0369A1', borderRadius: '6px', padding: '3px 8px', fontWeight: '700', cursor: 'pointer', fontSize: 'calc(11px * var(--font-scale))' }}
                  >
                    ✏️ Edit
                  </button>
                  {consultTypes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setConsultTypes(deleteConsultationType(ct.id))}
                      style={{ border: 'none', backgroundColor: '#FEE2E2', color: '#B91C1C', borderRadius: '6px', padding: '3px 7px', fontWeight: '700', cursor: 'pointer', fontSize: 'calc(11px * var(--font-scale))' }}
                    >
                      🗑️
                    </button>
                  )}
                </div>
              ))}
            </div>
            <form onSubmit={handleSaveConsultTypeForm} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px', alignItems: 'end' }}>
              <div>
                <label style={labelStyle}>Consultation Name *</label>
                <input required type="text" value={consultTypeForm.nameEn} onChange={(e) => setConsultTypeForm((f) => ({ ...f, nameEn: e.target.value }))} placeholder="e.g. Video Neuro Review" style={fieldStyle} />
              </div>
              <div>
                <label style={labelStyle}>Fee (₹) *</label>
                <input required type="number" min="0" value={consultTypeForm.fee} onChange={(e) => setConsultTypeForm((f) => ({ ...f, fee: e.target.value }))} placeholder="e.g. 600" style={fieldStyle} />
              </div>
              <div>
                <label style={labelStyle}>Duration</label>
                <input type="text" value={consultTypeForm.duration} onChange={(e) => setConsultTypeForm((f) => ({ ...f, duration: e.target.value }))} placeholder="e.g. 20 mins" style={fieldStyle} />
              </div>
              <button type="submit" className="elder-btn" style={{ backgroundColor: '#0288D1', color: 'white', fontSize: 'calc(13px * var(--font-scale))', minHeight: '40px' }}>
                {editingConsultTypeId ? '💾 Update Type' : '➕ Add Consultation'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Real UPI QR Checkout Modal */}
      {checkoutInvoice && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 10, 32, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '16px',
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '24px',
            maxWidth: '470px',
            width: '100%',
            padding: '26px',
            maxHeight: '92vh',
            overflowY: 'auto',
            border: '3px solid var(--primary-purple)',
            boxShadow: '0 24px 60px rgba(0,0,0,0.4)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <span className="tag-badge" style={{ backgroundColor: '#EDE9FE', color: 'var(--primary-purple)' }}>
                  📲 {checkoutInvoice.id} • {checkoutInvoice.patientId}
                </span>
                <h3 style={{ margin: '6px 0 0', color: 'var(--primary-purple)', fontSize: 'calc(20px * var(--font-scale))' }}>
                  {lang === 'hi' ? 'UPI QR से भुगतान करें' : 'Pay via UPI QR'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutInvoice(null)}
                style={{ border: 'none', background: 'none', fontSize: 'calc(22px * var(--font-scale))', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {/* Amount & Service Summary */}
            <div style={{
              backgroundColor: 'var(--accent-gold-soft)',
              border: '1.5px solid var(--accent-gold)',
              borderRadius: '14px',
              padding: '12px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px',
              gap: '10px'
            }}>
              <div style={{ fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-dark)', fontWeight: '600' }}>
                {checkoutInvoice.service}
              </div>
              <div style={{ fontSize: 'calc(24px * var(--font-scale))', fontWeight: '900', color: 'var(--primary-purple)', flexShrink: 0 }}>
                ₹{checkoutInvoice.amount}
              </div>
            </div>

            {/* Uploaded GPay / UPI QR Code */}
            <div style={{
              textAlign: 'center',
              backgroundColor: '#F8FAFC',
              borderRadius: '18px',
              padding: '14px',
              border: '1.5px solid #E2E8F0',
              marginBottom: '14px'
            }}>
              <img
                src={upiQrImg}
                alt={`UPI QR for ${UPI_CONFIG.pn} (${UPI_CONFIG.pa})`}
                style={{
                  width: '100%',
                  maxWidth: '250px',
                  borderRadius: '14px',
                  border: '1px solid #E2E8F0',
                  display: 'block',
                  margin: '0 auto 10px'
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', color: '#334155' }}>
                  {UPI_CONFIG.pa}
                </span>
                <button
                  type="button"
                  onClick={handleCopyUpiId}
                  style={{
                    backgroundColor: copiedUpi ? 'var(--success-green-light)' : '#EDE9FE',
                    color: copiedUpi ? 'var(--success-green)' : 'var(--primary-purple)',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '4px 10px',
                    fontSize: 'calc(12px * var(--font-scale))',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  {copiedUpi ? '✓ Copied' : '📋 Copy UPI ID'}
                </button>
              </div>
            </div>

            {/* Mobile Deep Link to Open Installed UPI App Directly */}
            <a
              href={buildUpiDeepLink(checkoutInvoice)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                backgroundColor: '#0F766E',
                color: 'white',
                textDecoration: 'none',
                borderRadius: '12px',
                padding: '11px 16px',
                fontWeight: '800',
                fontSize: 'calc(14px * var(--font-scale))',
                marginBottom: '16px'
              }}
            >
              📱 {lang === 'hi' ? `UPI ऐप खोलें (₹${checkoutInvoice.amount})` : `Open UPI App to Pay ₹${checkoutInvoice.amount}`}
            </a>

            {/* UTR / Transaction Ref Verification Form */}
            <form onSubmit={handleConfirmUpiPayment} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <label style={labelStyle}>
                  {lang === 'hi'
                    ? 'भुगतान के बाद प्राप्त 12-अंकों का UTR / UPI Ref No. दर्ज करें *'
                    : 'Enter 12-Digit UPI / UTR Reference ID After Paying *'}
                </label>
                <input
                  type="text"
                  required
                  value={utrInput}
                  onChange={(e) => {
                    setUtrInput(e.target.value);
                    setUtrError('');
                  }}
                  placeholder="e.g. 435129084712"
                  style={{ ...fieldStyle, fontSize: 'calc(15px * var(--font-scale))', fontWeight: '700', letterSpacing: '1px' }}
                />
              </div>

              {utrError && (
                <div style={{ color: 'var(--alert-red)', fontSize: 'calc(12px * var(--font-scale))', fontWeight: '700' }}>
                  ⚠️ {utrError}
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => setCheckoutInvoice(null)}
                  className="elder-btn"
                  style={{ flex: 1, backgroundColor: '#F1F5F9', color: 'var(--text-dark)', fontSize: 'calc(14px * var(--font-scale))', minHeight: '42px' }}
                >
                  {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="elder-btn"
                  style={{ flex: 1.4, backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontSize: 'calc(14px * var(--font-scale))', minHeight: '42px' }}
                >
                  ✓ {lang === 'hi' ? 'भुगतान की पुष्टि करें' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Print & Download Modal */}
      {receiptModal && (() => {
        const receiptPatient = allUsers.find((u) => u.id === receiptModal.patientId);
        const receiptPatientName = receiptPatient ? getDisplayName(receiptPatient, lang) : receiptModal.patientId;
        return (
          <div style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px'
          }}>
            <div
              className="printable-receipt"
              style={{
                backgroundColor: 'white',
                borderRadius: '22px',
                maxWidth: '500px',
                width: '100%',
                padding: '30px',
                border: '3px solid var(--primary-purple)',
                boxShadow: '0 24px 60px rgba(0,0,0,0.35)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #EDE9FE', paddingBottom: '12px', marginBottom: '14px', gap: '8px' }}>
                <div>
                  <h3 style={{ margin: 0, color: 'var(--primary-purple)' }}>
                    🧾 {lang === 'hi' ? 'स्मृति-केयर भुगतान रसीद' : 'SmritiCare Payment Receipt'}
                  </h3>
                  <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {UPI_CONFIG.pn} • {UPI_CONFIG.pa}
                  </div>
                </div>
                <span className="tag-badge" style={{ backgroundColor: 'var(--success-green-light)', color: 'var(--success-green)' }}>
                  ✓ PAID
                </span>
              </div>
              <p style={{ margin: '6px 0' }}><strong>Invoice ID:</strong> {receiptModal.id}</p>
              <p style={{ margin: '6px 0' }}><strong>Patient:</strong> {receiptPatientName} ({receiptModal.patientId})</p>
              <p style={{ margin: '6px 0' }}><strong>Service:</strong> {receiptModal.service}</p>
              <p style={{ margin: '6px 0' }}><strong>Amount Paid:</strong> ₹{receiptModal.amount}</p>
              <p style={{ margin: '6px 0' }}><strong>Method:</strong> {receiptModal.method}</p>
              <p style={{ margin: '6px 0' }}><strong>Transaction / UTR Ref:</strong> {receiptModal.txnId}</p>
              <p style={{ margin: '6px 0' }}><strong>Timestamp:</strong> {receiptModal.paidAt}</p>
              <div className="no-print" style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '22px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleDownloadReceipt}
                  className="elder-btn"
                  style={{ backgroundColor: 'var(--primary-purple)', color: 'white', fontSize: 'calc(14px * var(--font-scale))', minHeight: '40px' }}
                >
                  ⬇️ {lang === 'hi' ? 'PDF डाउनलोड करें' : 'Download PDF'}
                </button>
                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  className="elder-btn"
                  style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontSize: 'calc(14px * var(--font-scale))', minHeight: '40px' }}
                >
                  🖨️ {lang === 'hi' ? 'प्रिंट करें' : 'Print Receipt'}
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptModal(null)}
                  className="elder-btn"
                  style={{ backgroundColor: '#EEE', color: '#333', fontSize: 'calc(14px * var(--font-scale))', minHeight: '40px' }}
                >
                  {lang === 'hi' ? 'बंद करें' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

const kpiStyle = (color) => ({
  backgroundColor: 'white',
  padding: '22px',
  borderRadius: '20px',
  boxShadow: 'var(--shadow-sm)',
  borderTop: `5px solid ${color}`
});

const kpiLabel = {
  fontSize: 'calc(13px * var(--font-scale))',
  fontWeight: '700',
  color: 'var(--text-muted)',
  marginBottom: '8px'
};

const labelStyle = {
  display: 'block',
  fontSize: 'calc(12px * var(--font-scale))',
  fontWeight: '700',
  marginBottom: '4px'
};

const fieldStyle = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '10px',
  border: '1.5px solid #CBD5E1',
  fontSize: 'calc(13px * var(--font-scale))',
  fontFamily: 'inherit'
};

const thStyle = { padding: '10px', fontSize: 'calc(12px * var(--font-scale))', textTransform: 'uppercase' };
const tdStyle = { padding: '12px 10px' };
