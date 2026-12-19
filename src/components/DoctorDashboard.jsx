import { useState } from 'react';
import { addGuidance, getCaregiverForPatient, getGuidanceList, getUsers } from '../utils/auth';
import { getPatientProgress } from '../utils/patientProgress';
import { sound } from '../utils/audio';

export default function DoctorDashboard({
  lang,
  currentUser,
  onOpenClinicalReport,
  onInspectProfile,
  onOpenBilling
}) {
  const users = getUsers();
  const patients = users.filter((u) => u.role === 'patient');
  const [guidanceList, setGuidanceList] = useState(() => getGuidanceList());
  const [selectedPatientId, setSelectedPatientId] = useState(patients[0]?.id || 'SC-PAT-101');
  const [priority, setPriority] = useState('important');
  const [note, setNote] = useState('');
  const [toast, setToast] = useState('');

  const handleIssueDirective = (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    sound.playMatchSuccess();
    const cg = getCaregiverForPatient(selectedPatientId, users);
    const updated = addGuidance({
      patientId: selectedPatientId,
      caregiverId: cg?.id || '',
      focusArea: 'cognitive',
      priority,
      recommendedModule: 'Doctor Clinical Protocol',
      note,
      issuedBy: `${currentUser?.name || 'Dr. Vikram Mehta'} (${currentUser?.id || 'SC-DOC-301'})`
    });
    setGuidanceList(updated);
    setNote('');
    setToast(lang === 'hi' ? 'चिकित्सकीय निर्देश सफलतापूर्वक भेजा गया!' : 'Clinical directive sent to caregiver & patient record!');
    setTimeout(() => setToast(''), 3200);
  };

  return (
    <div style={{ maxWidth: '1180px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '26px' }}>
      {/* Doctor Header */}
      <div style={{
        background: 'linear-gradient(135deg, #0F2942 0%, #1E4E79 100%)',
        color: 'white',
        borderRadius: '24px',
        padding: '28px 34px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        border: '2px solid rgba(56, 189, 248, 0.45)',
        boxShadow: 'var(--shadow-md)'
      }}>
        <div>
          <span className="tag-badge" style={{ backgroundColor: '#38BDF8', color: '#0F172A', marginBottom: '8px' }}>
            🩺 {currentUser?.id || 'SC-DOC-301'} • {currentUser?.licenseNo || 'NMC-UP-48219'}
          </span>
          <h2 style={{ margin: '4px 0', fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: '800' }}>
            {lang === 'hi' ? 'डॉक्टर क्लिनिकल कंसोल (Doctor Portal)' : 'Doctor Clinical Command Portal'}
          </h2>
          <p style={{ margin: 0, color: '#BAE6FD', fontSize: '15px' }}>
            {currentUser?.name} • {currentUser?.specialty || 'Neuro-Geriatrics'} • {lang === 'hi' ? 'परामर्श शुल्क' : 'Fee'}: ₹{currentUser?.consultationFee || 800}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              sound.playCardFlip();
              onOpenBilling();
            }}
            className="elder-btn"
            style={{ backgroundColor: '#E89C19', color: '#170E2E', fontSize: '14px', minHeight: '44px' }}
          >
            💳 {lang === 'hi' ? 'शुल्क एवं बिलिंग' : 'Fee & Billing'}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playCardFlip();
              onOpenClinicalReport(selectedPatientId);
            }}
            className="elder-btn"
            style={{ backgroundColor: 'rgba(255,255,255,0.16)', color: 'white', border: '1px solid rgba(255,255,255,0.35)', fontSize: '14px', minHeight: '44px' }}
          >
            📋 {lang === 'hi' ? 'पूर्ण रिपोर्ट और प्रिंट' : 'Full Reports & Print'}
          </button>
        </div>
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

      {/* Patient Clinical Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '20px' }}>
        {patients.map((pt) => {
          const prog = getPatientProgress(pt.id);
          const cg = getCaregiverForPatient(pt.id, users);
          const medsCount = ['morning', 'afternoon', 'night'].filter((k) => prog.meds[k].taken).length;

          return (
            <div
              key={pt.id}
              style={{
                backgroundColor: 'white',
                borderRadius: '22px',
                padding: '24px',
                boxShadow: 'var(--shadow-sm)',
                border: '2px solid #E2E8F0',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '14px'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px' }}>
                  <span className="tag-badge" style={{ backgroundColor: '#EDE9FE', color: 'var(--primary-purple)' }}>
                    {pt.id} • {pt.age}y
                  </span>
                  <span className="tag-badge" style={{ backgroundColor: '#FEE2E2', color: '#B91C1C' }}>
                    🩸 {pt.bloodGroup || 'O+'}
                  </span>
                </div>

                <h3 style={{ margin: '0 0 4px', fontSize: '19px', color: 'var(--text-dark)', fontWeight: '800' }}>
                  {pt.name}
                </h3>
                <p style={{ margin: '0 0 12px', fontSize: '13px', color: 'var(--text-muted)' }}>
                  {pt.condition} • {pt.city}
                </p>

                <div style={{ fontSize: '13px', lineHeight: 1.7, color: 'var(--text-dark)', backgroundColor: '#F8FAFC', padding: '12px', borderRadius: '12px' }}>
                  <div>🧠 <strong>{lang === 'hi' ? 'संज्ञानात्मक स्वास्थ्य' : 'Cognitive Health'}:</strong> {prog.cognitiveHealth}% (Tier {prog.unlockedLevel}/5)</div>
                  <div>💊 <strong>{lang === 'hi' ? 'आज की दवाइयां' : 'Today’s Meds'}:</strong> {medsCount} / 3</div>
                  <div>🤝 <strong>{lang === 'hi' ? 'देखभालकर्ता' : 'Caregiver'}:</strong> {cg ? `${cg.name.split('(')[0].trim()} (${cg.id})` : 'Unassigned'}</div>
                  <div>📞 <strong>{lang === 'hi' ? 'आपातकालीन' : 'Emergency'}:</strong> {pt.emergencyContactPhone}</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    sound.playCardFlip();
                    onOpenClinicalReport(pt.id);
                  }}
                  style={{
                    flex: 1,
                    backgroundColor: 'var(--primary-purple)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  📋 {lang === 'hi' ? 'रिपोर्ट व प्रिंट' : 'Report & Print'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playCardFlip();
                    onInspectProfile(pt);
                  }}
                  style={{
                    backgroundColor: 'var(--accent-gold-soft)',
                    color: '#92400E',
                    border: '1px solid var(--accent-gold)',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  🪪 {lang === 'hi' ? 'प्रोफ़ाइल' : 'Profile'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Doctor Clinical Prescription / Guidance Box */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: '22px' }}>
        <form
          onSubmit={handleIssueDirective}
          style={{
            backgroundColor: 'white',
            borderRadius: '22px',
            padding: '26px',
            boxShadow: 'var(--shadow-sm)',
            border: '2px solid #BAE6FD',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          <h3 style={{ margin: 0, color: '#0369A1', fontSize: '19px', fontWeight: '800' }}>
            ✍️ {lang === 'hi' ? 'रोगी / देखभालकर्ता के लिए चिकित्सकीय सलाह लिखें' : 'Issue Medical / Cognitive Guidance'}
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'रोगी' : 'Patient'}</label>
              <select value={selectedPatientId} onChange={(e) => setSelectedPatientId(e.target.value)} style={fieldStyle}>
                {patients.map((p) => <option key={p.id} value={p.id}>{p.id} — {p.name.split('(')[0].trim()}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'प्राथमिकता' : 'Priority'}</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)} style={fieldStyle}>
                <option value="routine">Routine</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <textarea
            rows={3}
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={lang === 'hi' ? 'दवा समय, खेल स्तर या शाम की देखभाल संबंधी निर्देश लिखें...' : 'Write prescription notes, cognitive target level, or evening routine advice...'}
            style={{ ...fieldStyle, resize: 'vertical' }}
          />

          <button type="submit" className="elder-btn" style={{ backgroundColor: '#0288D1', color: 'white', fontSize: '15px', minHeight: '44px' }}>
            📤 {lang === 'hi' ? 'सलाह जारी करें' : 'Send Clinical Guidance'}
          </button>
        </form>

        <div style={{
          backgroundColor: 'white',
          borderRadius: '22px',
          padding: '26px',
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-soft)'
        }}>
          <h3 style={{ margin: '0 0 12px', color: 'var(--primary-purple)', fontSize: '19px', fontWeight: '800' }}>
            📜 {lang === 'hi' ? 'हाल के निर्देश' : 'Recent Clinical Directives'}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {guidanceList.slice(0, 4).map((g) => (
              <div key={g.id} style={{ padding: '12px', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '800', marginBottom: '4px' }}>
                  <span style={{ color: 'var(--primary-purple)' }}>{g.patientId} • {g.priority.toUpperCase()}</span>
                  <span style={{ color: g.status === 'completed' ? 'var(--success-green)' : '#0288D1' }}>{g.status}</span>
                </div>
                <div>{g.note}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const labelStyle = { display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px' };
const fieldStyle = { width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #CBD5E1', fontSize: '13px', fontFamily: 'inherit' };
