import { useState } from 'react';
import { CARE_PLANS, createInvoice, getInvoices, payInvoice } from '../utils/billing';
import { getUsers, updateUserProfile } from '../utils/auth';
import { sound } from '../utils/audio';

export default function BillingPortal({
  lang,
  currentUser,
  onUserUpdated,
  onBack
}) {
  const [invoices, setInvoices] = useState(() => getInvoices());
  const [paymentMethod, setPaymentMethod] = useState('UPI (GPay / PhonePe)');
  const [receiptModal, setReceiptModal] = useState(null);
  const [toast, setToast] = useState('');

  const allUsers = getUsers();
  const patients = allUsers.filter((u) => u.role === 'patient');
  const isStaff = currentUser?.role === 'admin' || currentUser?.role === 'doctor';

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

  const handlePay = (invoiceId) => {
    sound.playVictory();
    const updated = payInvoice(invoiceId, paymentMethod);
    setInvoices(updated);
    showToast(lang === 'hi' ? 'भुगतान सफलतापूर्वक दर्ज किया गया (Demo)!' : 'Payment recorded successfully (Demo)!');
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
    const targetPatientId = currentUser?.role === 'patient'
      ? currentUser.id
      : (patients[0]?.id || 'SC-PAT-101');
    const res = updateUserProfile(targetPatientId, { carePlan: plan.nameEn });
    if (res.ok && currentUser?.id === targetPatientId && onUserUpdated) {
      onUserUpdated(res.user);
    }
    if (plan.price > 0) {
      const updated = createInvoice({
        patientId: targetPatientId,
        service: `${plan.nameEn} — Monthly Subscription`,
        category: 'Care Plan',
        amount: plan.price
      });
      setInvoices(updated);
    }
    showToast(
      lang === 'hi'
        ? `"${plan.nameHi}" योजना सक्रिय की गई!`
        : `Switched care plan to "${plan.nameEn}"!`
    );
  };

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
          <h2 style={{ margin: '4px 0', fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: '800' }}>
            {lang === 'hi' ? 'केयर प्लान, डॉक्टर शुल्क और रसीद प्रबंधन' : 'Care Plans, Doctor Consultation Fees & Receipts'}
          </h2>
          <p style={{ margin: 0, color: '#CBD5E1', fontSize: '14px' }}>
            {lang === 'hi'
              ? 'नोट: यह हैकाथॉन डेमो हेतु सिम्युलेटेड भुगतान प्रणाली है (कोई वास्तविक बैंकिंग लेनदेन नहीं)।'
              : 'Demo Billing Sandbox: simulates UPI / Card fee settlement & printable receipts locally in SmritiCareDB.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playCardFlip();
            onBack();
          }}
          className="elder-btn"
          style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: 'white', border: '1px solid rgba(255,255,255,0.35)', fontSize: '14px', minHeight: '44px' }}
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
          <div style={{ fontSize: '32px', fontWeight: '800', color: 'var(--success-green)' }}>₹{totalPaid.toLocaleString()}</div>
        </div>
        <div style={kpiStyle('#D97706')}>
          <div style={kpiLabel}>{lang === 'hi' ? 'बकाया शुल्क' : 'Pending Dues'}</div>
          <div style={{ fontSize: '32px', fontWeight: '800', color: '#D97706' }}>₹{totalPending.toLocaleString()}</div>
        </div>
        <div style={kpiStyle('var(--primary-purple)')}>
          <div style={kpiLabel}>{lang === 'hi' ? 'कुल बिल / रसीदें' : 'Total Invoices'}</div>
          <div style={{ fontSize: '32px', fontWeight: '800', color: 'var(--primary-purple)' }}>{visibleInvoices.length}</div>
        </div>
      </div>

      {/* Care Plans */}
      <div>
        <h3 style={{ margin: '0 0 14px', fontSize: '20px', color: 'var(--primary-purple)', fontWeight: '800' }}>
          🌟 {lang === 'hi' ? 'मासिक देखभाल व डॉक्टर परामर्श योजनाएं' : 'Monthly Care & Doctor Supervision Plans'}
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px' }}>
          {CARE_PLANS.map((plan) => (
            <div
              key={plan.id}
              style={{
                backgroundColor: 'white',
                borderRadius: '22px',
                padding: '24px',
                border: plan.price === 499 ? '2.5px solid var(--accent-gold)' : '1.5px solid var(--border-soft)',
                boxShadow: 'var(--shadow-sm)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px'
              }}
            >
              <div>
                <span className="tag-badge" style={{ backgroundColor: 'var(--accent-gold-soft)', color: '#B45309', marginBottom: '10px' }}>
                  {lang === 'hi' ? plan.badgeHi : plan.badgeEn}
                </span>
                <h4 style={{ margin: '4px 0 6px', fontSize: '20px', color: 'var(--primary-purple)' }}>
                  {lang === 'hi' ? plan.nameHi : plan.nameEn}
                </h4>
                <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-dark)', marginBottom: '12px' }}>
                  ₹{plan.price} <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-muted)' }}>/ month</span>
                </div>
                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.7 }}>
                  {(lang === 'hi' ? plan.featuresHi : plan.featuresEn).map((feat, i) => (
                    <li key={i}>{feat}</li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleSelectPlan(plan)}
                className="elder-btn"
                style={{
                  backgroundColor: plan.price === 499 ? 'var(--accent-gold)' : 'var(--primary-purple)',
                  color: plan.price === 499 ? 'var(--text-dark)' : 'white',
                  width: '100%',
                  fontSize: '15px',
                  minHeight: '44px'
                }}
              >
                {plan.price === 0
                  ? (lang === 'hi' ? 'निःशुल्क चुनें' : 'Select Basic')
                  : (lang === 'hi' ? 'योजना चुनें / बिल बनाएं' : 'Subscribe & Generate Invoice')}
              </button>
            </div>
          ))}
        </div>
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
              {patients.map((p) => <option key={p.id} value={p.id}>{p.id} — {p.name.split('(')[0].trim()}</option>)}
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
          <button type="submit" className="elder-btn" style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontSize: '14px', minHeight: '42px' }}>
            + {lang === 'hi' ? 'बिल जारी करें' : 'Raise Fee Invoice'}
          </button>
        </form>
      )}

      {/* Invoices Table */}
      <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '26px', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--border-soft)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '20px', color: 'var(--primary-purple)', fontWeight: '800' }}>
            🧾 {lang === 'hi' ? 'शुल्क बिल और भुगतान इतिहास' : 'Consultation & Care Fee Invoices'}
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-muted)' }}>
              {lang === 'hi' ? 'भुगतान माध्यम:' : 'Pay via:'}
            </span>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} style={{ ...fieldStyle, width: 'auto' }}>
              <option value="UPI (GPay / PhonePe)">UPI (GPay / PhonePe)</option>
              <option value="Debit / Credit Card">Debit / Credit Card</option>
              <option value="NetBanking">NetBanking</option>
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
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
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{inv.category} • {inv.date}</div>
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
                        onClick={() => handlePay(inv.id)}
                        style={{
                          backgroundColor: 'var(--accent-gold)',
                          color: 'var(--text-dark)',
                          border: 'none',
                          borderRadius: '10px',
                          padding: '7px 14px',
                          fontWeight: '800',
                          fontSize: '12px',
                          cursor: 'pointer'
                        }}
                      >
                        {lang === 'hi' ? 'भुगतान करें (Demo)' : 'Pay Now (Demo)'}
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
                          fontSize: '12px',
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

      {/* Receipt Print Modal */}
      {receiptModal && (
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
          <div style={{
            backgroundColor: 'white',
            borderRadius: '22px',
            maxWidth: '480px',
            width: '100%',
            padding: '30px',
            border: '3px solid var(--primary-purple)'
          }}>
            <h3 style={{ margin: '0 0 12px', color: 'var(--primary-purple)' }}>🧾 SmritiCare Payment Receipt</h3>
            <p style={{ margin: '4px 0' }}><strong>Invoice ID:</strong> {receiptModal.id}</p>
            <p style={{ margin: '4px 0' }}><strong>Patient ID:</strong> {receiptModal.patientId}</p>
            <p style={{ margin: '4px 0' }}><strong>Service:</strong> {receiptModal.service}</p>
            <p style={{ margin: '4px 0' }}><strong>Amount Paid:</strong> ₹{receiptModal.amount}</p>
            <p style={{ margin: '4px 0' }}><strong>Method:</strong> {receiptModal.method}</p>
            <p style={{ margin: '4px 0' }}><strong>Transaction Ref:</strong> {receiptModal.txnId}</p>
            <p style={{ margin: '4px 0' }}><strong>Timestamp:</strong> {receiptModal.paidAt}</p>
            <div className="no-print" style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button onClick={() => window.print()} className="elder-btn" style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontSize: '14px', minHeight: '40px' }}>
                🖨️ Print Receipt
              </button>
              <button onClick={() => setReceiptModal(null)} className="elder-btn" style={{ backgroundColor: '#EEE', color: '#333', fontSize: '14px', minHeight: '40px' }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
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
  fontSize: '13px',
  fontWeight: '700',
  color: 'var(--text-muted)',
  marginBottom: '8px'
};

const labelStyle = {
  display: 'block',
  fontSize: '12px',
  fontWeight: '700',
  marginBottom: '4px'
};

const fieldStyle = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '10px',
  border: '1.5px solid #CBD5E1',
  fontSize: '13px',
  fontFamily: 'inherit'
};

const thStyle = { padding: '10px', fontSize: '12px', textTransform: 'uppercase' };
const tdStyle = { padding: '12px 10px' };
