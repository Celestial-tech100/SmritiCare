import { useState } from 'react';
import { addGuidance, assignPatientToCaregiver, getCaregiverForPatient, getGuidanceList, getUsers, toggleTreatmentCompleted } from '../utils/auth';
import { computePatientOverallStats, getPatientProgress } from '../utils/patientProgress';
import ProgressTrendChart from './ProgressTrendChart';
import MedicineListCard from './MedicineListCard';
import BehaviorLogCard from './BehaviorLogCard';
import LiveGpsCard from './LiveGpsCard';
import { sound } from '../utils/audio';

export default function DoctorDashboard({
  lang,
  currentUser,
  onOpenClinicalReport,
  onInspectProfile,
  onOpenBilling
}) {
  const [users, setUsers] = useState(() => getUsers());
  const [gpsTick, setGpsTick] = useState(0);
  const allPatients = users.filter((u) => u.role === 'patient');
  const allCaregivers = users.filter((u) => u.role === 'caregiver');
  const isDoctorRole = currentUser?.role === 'doctor';
  const appointedPatients = isDoctorRole
    ? allPatients.filter((p) => p.consultingDoctorId === currentUser.id)
    : allPatients;
  const teamCaregivers = isDoctorRole
    ? allCaregivers.filter((c) => c.supervisingDoctorId === currentUser.id)
    : allCaregivers;
  const patients = appointedPatients;
  const caregivers = teamCaregivers;
  const [guidanceList, setGuidanceList] = useState(() => getGuidanceList());
  const [selectedPatientId, setSelectedPatientId] = useState(patients[0]?.id || 'SC-PAT-101');
  const [priority, setPriority] = useState('important');
  const [note, setNote] = useState('');
  const [toast, setToast] = useState('');

  // eslint-disable-next-line no-unused-vars
  const _gpsTick = gpsTick;
  const selectedPatient = patients.find((p) => p.id === selectedPatientId) || patients[0] || null;
  const selectedProg = selectedPatient ? getPatientProgress(selectedPatient.id, selectedPatient.createdAt || null) : null;
  const selectedStats = selectedProg ? computePatientOverallStats(selectedProg, selectedPatient.createdAt || null) : null;

  const handleAssignCaregiver = (patientId, caregiverId) => {
    sound.playMatchSuccess();
    const updated = assignPatientToCaregiver(patientId, caregiverId);
    setUsers(updated);
    const patientName = updated.find((u) => u.id === patientId)?.name || patientId;
    const cgName = caregiverId ? updated.find((u) => u.id === caregiverId)?.name : null;
    setToast(
      cgName
        ? (lang === 'hi'
            ? `${patientName} के लिए ${cgName} को देखभालकर्ता नियुक्त किया गया। पिछली सभी रिपोर्ट व विवरण स्वतः मिल गए हैं।`
            : `Appointed ${cgName} for ${patientName}. All previous reports, history & photos carried over automatically.`)
        : (lang === 'hi' ? `${patientName} से देखभालकर्ता हटाया गया।` : `Unassigned caregiver from ${patientName}.`)
    );
    setTimeout(() => setToast(''), 3200);
  };

  const handleToggleCompleted = (e, patientId) => {
    e.stopPropagation();
    sound.playMatchSuccess();
    const updated = toggleTreatmentCompleted(patientId);
    setUsers(updated);
    const target = updated.find((u) => u.id === patientId);
    setToast(
      target?.treatmentCompleted
        ? (lang === 'hi' ? `${target.name} का उपचार पूर्ण चिह्नित किया गया।` : `Marked ${target.name} as Treatment Completed.`)
        : (lang === 'hi' ? `${target?.name || patientId} का उपचार पुनः सक्रिय किया गया।` : `Reopened treatment for ${target?.name || patientId}.`)
    );
    setTimeout(() => setToast(''), 3200);
  };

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
          <h2 style={{ margin: '4px 0', fontSize: 'calc(clamp(22px, 3vw, 30px) * var(--font-scale))', fontWeight: '800' }}>
            {lang === 'hi' ? 'डॉक्टर क्लिनिकल कंसोल (Doctor Portal)' : 'Doctor Clinical Command Portal'}
          </h2>
          <p style={{ margin: 0, color: '#BAE6FD', fontSize: 'calc(15px * var(--font-scale))' }}>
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
            style={{ backgroundColor: '#E89C19', color: '#170E2E', fontSize: 'calc(14px * var(--font-scale))', minHeight: '44px' }}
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
            style={{ backgroundColor: 'rgba(255,255,255,0.16)', color: 'white', border: '1px solid rgba(255,255,255,0.35)', fontSize: 'calc(14px * var(--font-scale))', minHeight: '44px' }}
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
      {patients.length === 0 ? (
        <div style={{
          backgroundColor: 'white',
          borderRadius: '22px',
          padding: '32px',
          textAlign: 'center',
          border: '2px dashed #7DD3FC',
          color: 'var(--text-muted)'
        }}>
          <div style={{ fontSize: 'calc(42px * var(--font-scale))', marginBottom: '8px' }}>🩺</div>
          <h3 style={{ margin: '0 0 6px', color: '#0369A1' }}>
            {lang === 'hi' ? 'अभी आपको कोई रोगी नियुक्त नहीं किया गया है।' : 'No patients appointed to you yet.'}
          </h3>
          <p style={{ margin: 0, fontSize: 'calc(14px * var(--font-scale))' }}>
            {lang === 'hi'
              ? 'कृपया एडमिन या सुपर एडमिन से "Doctors & Teams" पृष्ठ पर रोगी व देखभालकर्ता टीम आवंटित करने को कहें।'
              : 'Ask an Admin or Super Admin to appoint patients and caregivers under you from the "Manage Doctors & Teams" page.'}
          </p>
        </div>
      ) : null}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '20px' }}>
        {patients.map((pt) => {
          const prog = getPatientProgress(pt.id, pt.createdAt || null);
          const stats = computePatientOverallStats(prog, pt.createdAt || null);
          const cg = getCaregiverForPatient(pt.id, users);
          const medsCount = ['morning', 'afternoon', 'night'].filter((k) => prog.meds[k].taken).length;
          const isSelected = pt.id === selectedPatientId;

          return (
            <div
              key={pt.id}
              onClick={() => setSelectedPatientId(pt.id)}
              style={{
                backgroundColor: 'white',
                borderRadius: '22px',
                padding: '24px',
                boxShadow: 'var(--shadow-sm)',
                border: isSelected ? '2.5px solid #0288D1' : '2px solid #E2E8F0',
                cursor: 'pointer',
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

                <h3 style={{ margin: '0 0 4px', fontSize: 'calc(19px * var(--font-scale))', color: 'var(--text-dark)', fontWeight: '800' }}>
                  {pt.name}
                </h3>
                <p style={{ margin: '0 0 12px', fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)' }}>
                  {pt.condition} • {pt.city}
                </p>

                <div style={{ fontSize: 'calc(13px * var(--font-scale))', lineHeight: 1.7, color: 'var(--text-dark)', backgroundColor: '#F8FAFC', padding: '12px', borderRadius: '12px' }}>
                  <div>🪔 <strong>{lang === 'hi' ? 'स्मृतिकेयर सफ़र' : 'Tenure'}:</strong> {stats.daysWithSmritiCare} {stats.daysWithSmritiCare === 1 ? 'day' : 'days'} ({stats.improvementDelta >= 0 ? '+' : ''}{stats.improvementDelta}% pts)</div>
                  <div>🧠 <strong>{lang === 'hi' ? 'संज्ञानात्मक स्वास्थ्य' : 'Cognitive Health'}:</strong> {prog.cognitiveHealth}% (Tier {prog.unlockedLevel}/5)</div>
                  <div>💊 <strong>{lang === 'hi' ? 'दवा नियमितता' : 'Meds'}:</strong> {medsCount}/3 today • {stats.overallAdherencePercent}% overall • {stats.medicinesCount} listed</div>
                  <div style={{ marginTop: '6px' }} onClick={(e) => e.stopPropagation()}>
                    <label style={{ display: 'block', fontSize: 'calc(11px * var(--font-scale))', fontWeight: '800', color: 'var(--primary-purple)', marginBottom: '3px' }}>
                      🤝 {lang === 'hi' ? 'देखभालकर्ता नियुक्त करें:' : 'Appoint Caregiver:'}
                    </label>
                    <select
                      value={cg?.id || ''}
                      onChange={(e) => handleAssignCaregiver(pt.id, e.target.value)}
                      style={{
                        width: '100%',
                        padding: '7px 10px',
                        borderRadius: '8px',
                        border: '1.5px solid var(--primary-purple-light)',
                        fontSize: 'calc(12px * var(--font-scale))',
                        fontWeight: '700',
                        backgroundColor: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="">-- {lang === 'hi' ? 'कोई देखभालकर्ता नहीं' : 'Unassigned'} --</option>
                      {caregivers.map((c) => (
                        <option key={c.id} value={c.id} disabled={c.status !== 'active'}>
                          {c.id} — {c.name.split('(')[0].trim()} {c.status !== 'active' ? `(${c.status})` : ''}
                        </option>
                      ))}
                    </select>
                    {caregivers.length === 0 && (
                      <div style={{ fontSize: 'calc(11px * var(--font-scale))', color: '#B45309', marginTop: '3px', fontWeight: '600' }}>
                        {lang === 'hi'
                          ? 'आपकी टीम में कोई देखभालकर्ता नहीं है — एडमिन से आवंटित कराएं।'
                          : 'No caregivers in your team yet — ask Admin to assign caregivers under you.'}
                      </div>
                    )}
                  </div>
                  <div style={{ marginTop: '4px' }}>📞 <strong>{lang === 'hi' ? 'आपातकालीन' : 'Emergency'}:</strong> {pt.emergencyContactPhone}</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={(e) => handleToggleCompleted(e, pt.id)}
                  style={{
                    backgroundColor: pt.treatmentCompleted ? '#DCFCE7' : '#F0FDF4',
                    color: '#166534',
                    border: pt.treatmentCompleted ? '1px solid #86EFAC' : '1px solid #16A34A',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    fontWeight: '700',
                    fontSize: 'calc(12px * var(--font-scale))',
                    cursor: 'pointer'
                  }}
                >
                  {pt.treatmentCompleted ? (lang === 'hi' ? '↩ पुनः सक्रिय' : '↩ Reopen') : (lang === 'hi' ? '✅ उपचार पूर्ण' : '✅ Completed')}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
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
                    fontSize: 'calc(13px * var(--font-scale))',
                    cursor: 'pointer'
                  }}
                >
                  📋 {lang === 'hi' ? 'रिपोर्ट व प्रिंट' : 'Report & Print'}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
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
                    fontSize: 'calc(13px * var(--font-scale))',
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

      {/* Selected Patient Trend Graph + Read-Only Medicine List + Doctor Home Safe-Zone Setup */}
      {selectedPatient && selectedStats && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <LiveGpsCard
            patientId={selectedPatient.id}
            location={selectedProg.location}
            lang={lang}
            canSetHome
            onLocationUpdated={() => setGpsTick((tick) => tick + 1)}
          />
          <ProgressTrendChart stats={selectedStats} lang={lang} />
          <MedicineListCard
            patientId={selectedPatient.id}
            patientName={selectedPatient.name}
            medicines={selectedProg.medicines || []}
            lang={lang}
            editable={false}
          />
          <BehaviorLogCard
            patientId={selectedPatient.id}
            patientName={selectedPatient.name}
            behaviorLogs={selectedProg.behaviorLogs || []}
            lang={lang}
            editable={false}
          />
        </div>
      )}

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
          <h3 style={{ margin: 0, color: '#0369A1', fontSize: 'calc(19px * var(--font-scale))', fontWeight: '800' }}>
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

          <button type="submit" className="elder-btn" style={{ backgroundColor: '#0288D1', color: 'white', fontSize: 'calc(15px * var(--font-scale))', minHeight: '44px' }}>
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
          <h3 style={{ margin: '0 0 12px', color: 'var(--primary-purple)', fontSize: 'calc(19px * var(--font-scale))', fontWeight: '800' }}>
            📜 {lang === 'hi' ? 'हाल के निर्देश' : 'Recent Clinical Directives'}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {guidanceList.slice(0, 4).map((g) => (
              <div key={g.id} style={{ padding: '12px', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: 'calc(13px * var(--font-scale))' }}>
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

const labelStyle = { display: 'block', fontSize: 'calc(12px * var(--font-scale))', fontWeight: '700', marginBottom: '4px' };
const fieldStyle = { width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #CBD5E1', fontSize: 'calc(13px * var(--font-scale))', fontFamily: 'inherit' };
