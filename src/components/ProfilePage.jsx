import { useState } from 'react';
import { BLOOD_GROUPS, getCaregiverForPatient, getDisplayName, ROLE_META, updateUserProfile } from '../utils/auth';
import { CARE_PLANS } from '../utils/billing';
import { sound } from '../utils/audio';

export default function ProfilePage({
  lang,
  user,
  viewerIsSuperAdmin = false,
  onUserUpdated,
  onBack
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [form, setForm] = useState(() => ({
    role: user?.role || 'patient',
    status: user?.status || 'active',
    carePlan: user?.carePlan || 'Smriti Basic',
    consultingDoctorId: user?.consultingDoctorId || 'SC-DOC-301',
    name: user?.name || '',
    age: user?.age || '',
    gender: user?.gender || 'Male',
    occupation: user?.occupation || '',
    phone: user?.phone || '',
    emergencyContactName: user?.emergencyContactName || '',
    emergencyContactPhone: user?.emergencyContactPhone || '',
    email: user?.email || '',
    bloodGroup: user?.bloodGroup || '',
    city: user?.city || '',
    address: user?.address || '',
    condition: user?.condition || '',
    allergies: user?.allergies || '',
    specialty: user?.specialty || '',
    shift: user?.shift || '',
    licenseNo: user?.licenseNo || '',
    consultationFee: user?.consultationFee || 800,
    clinicName: user?.clinicName || '',
    department: user?.department || '',
    facilityName: user?.facilityName || ''
  }));

  if (!user) return null;

  const meta = ROLE_META[user.role] || ROLE_META.patient;

  const handleSave = (e) => {
    e.preventDefault();
    sound.playMatchSuccess();
    const res = updateUserProfile(
      user.id,
      {
        ...form,
        age: form.age ? Number(form.age) : '',
        consultationFee: Number(form.consultationFee) || user.consultationFee
      },
      { allowRoleChange: viewerIsSuperAdmin }
    );
    if (res.ok) {
      setIsEditing(false);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
      if (onUserUpdated) onUserUpdated(res.user);
    }
  };

  return (
    <div style={{ maxWidth: '1040px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #190F33 0%, #3A2078 100%)',
        color: 'white',
        borderRadius: '24px',
        padding: '28px 34px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '18px',
        border: '2px solid rgba(232, 156, 25, 0.45)',
        boxShadow: 'var(--shadow-md)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
          <div style={{
            width: '74px',
            height: '74px',
            borderRadius: '50%',
            backgroundColor: 'rgba(255,255,255,0.14)',
            border: `3px solid ${meta.accent}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 'calc(38px * var(--font-scale))'
          }}>
            {meta.icon}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
              <span className="tag-badge" style={{ backgroundColor: user.isSuperAdmin ? '#E89C19' : meta.accent, color: '#111827' }}>
                {user.isSuperAdmin
                  ? `👑 ${user.id} • SUPER ADMIN`
                  : `${user.id} • ${lang === 'hi' ? meta.labelHi : meta.labelEn}`}
              </span>
              <span className="tag-badge" style={{ backgroundColor: '#FEE2E2', color: '#B91C1C' }}>
                🩸 {lang === 'hi' ? 'रक्त समूह' : 'Blood Group'}: {user.bloodGroup || 'Not set'}
              </span>
            </div>
            <h2 style={{ margin: '0 0 4px', fontSize: 'calc(clamp(22px, 3vw, 30px) * var(--font-scale))', fontWeight: '800' }}>
              {user.name}
            </h2>
            <p style={{ margin: 0, color: '#CBD5E1', fontSize: 'calc(15px * var(--font-scale))' }}>
              {user.occupation || (user.isSuperAdmin ? 'Super Administrator' : '—')} • {user.age ? `${user.age} ${lang === 'hi' ? 'वर्ष' : 'yrs'}` : (lang === 'hi' ? 'आयु सेट नहीं' : 'Age not filled')} • {user.city || '—'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              sound.playCardFlip();
              setIsEditing(!isEditing);
            }}
            className="elder-btn"
            style={{
              backgroundColor: '#E89C19',
              color: '#170E2E',
              fontSize: 'calc(14px * var(--font-scale))',
              padding: '10px 18px',
              minHeight: '44px'
            }}
          >
            {isEditing
              ? (lang === 'hi' ? '✕ संपादन रद्द करें' : '✕ Cancel Edit')
              : (lang === 'hi' ? '✏️ प्रोफ़ाइल संपादित करें' : '✏️ Edit Profile')}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playCardFlip();
              onBack();
            }}
            className="elder-btn"
            style={{
              backgroundColor: 'rgba(255,255,255,0.14)',
              color: 'white',
              border: '1px solid rgba(255,255,255,0.35)',
              fontSize: 'calc(14px * var(--font-scale))',
              padding: '10px 18px',
              minHeight: '44px'
            }}
          >
            ◀ {lang === 'hi' ? 'डैशबोर्ड पर लौटें' : 'Back to Dashboard'}
          </button>
        </div>
      </div>

      {savedBanner && (
        <div style={{
          backgroundColor: 'var(--success-green-light)',
          border: '2px solid var(--success-green)',
          color: 'var(--success-green)',
          borderRadius: '14px',
          padding: '12px 18px',
          fontWeight: '800',
          textAlign: 'center'
        }}>
          ✅ {lang === 'hi' ? 'प्रोफ़ाइल जानकारी डेटाबेस में सुरक्षित रूप से अपडेट हो गई है!' : 'Profile details saved to SmritiCareDB!'}
        </div>
      )}

      {!isEditing ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '22px' }}>
          {/* Personal & Identity */}
          <div style={cardStyle}>
            <h3 style={cardTitleStyle}>🪪 {lang === 'hi' ? 'व्यक्तिगत एवं पहचान विवरण' : 'Personal & Identity Info'}</h3>
            <InfoRow label={lang === 'hi' ? 'पूरा नाम' : 'Full Name'} value={user.name} />
            <InfoRow label={lang === 'hi' ? 'भूमिका (Role)' : 'Role'} value={lang === 'hi' ? meta.labelHi : meta.labelEn} />
            <InfoRow label={lang === 'hi' ? 'आयु / लिंग' : 'Age & Gender'} value={`${user.age || '-'} yrs • ${user.gender || '-'}`} />
            <InfoRow label={lang === 'hi' ? 'व्यवसाय (Occupation)' : 'Occupation'} value={user.occupation || '-'} />
            <InfoRow label={lang === 'hi' ? 'रक्त समूह (Blood Group)' : 'Blood Group'} value={user.bloodGroup || '-'} highlight />
          </div>

          {/* Contact & Emergency Info */}
          <div style={cardStyle}>
            <h3 style={cardTitleStyle}>📞 {lang === 'hi' ? 'संपर्क और आपातकालीन जानकारी' : 'Contact & Emergency Info'}</h3>
            <InfoRow label={lang === 'hi' ? 'फ़ोन नंबर' : 'Contact Phone'} value={user.phone || '-'} />
            <InfoRow label={lang === 'hi' ? 'ईमेल आईडी (Mail ID)' : 'Mail ID'} value={user.email || '-'} />
            <InfoRow label={lang === 'hi' ? 'शहर / पता' : 'City & Address'} value={`${user.city || '-'}${user.address ? ` — ${user.address}` : ''}`} />
            <InfoRow label={lang === 'hi' ? 'आपातकालीन संपर्क व्यक्ति' : 'Emergency Contact'} value={user.emergencyContactName || '-'} />
            <InfoRow label={lang === 'hi' ? 'आपातकालीन फ़ोन' : 'Emergency Phone'} value={user.emergencyContactPhone || '-'} highlight />
          </div>

          {/* Role-Specific Necessary Medical / Professional Details */}
          <div style={cardStyle}>
            <h3 style={cardTitleStyle}>
              {user.role === 'patient'
                ? (lang === 'hi' ? '🩺 स्वास्थ्य एवं देखभाल विवरण' : '🩺 Medical & Care Details')
                : user.role === 'doctor'
                  ? (lang === 'hi' ? '🩺 चिकित्सकीय पंजीकरण विवरण' : '🩺 Clinical Credentials & Fee')
                  : user.role === 'caregiver'
                    ? (lang === 'hi' ? '🤝 देखभालकर्ता विवरण' : '🤝 Caregiver Assignment Info')
                    : (lang === 'hi' ? '🛡️ प्रशासनिक विवरण' : '🛡️ Administrative Details')}
            </h3>

            {user.role === 'patient' && (() => {
              const assignedCg = getCaregiverForPatient(user.id);
              return (
                <>
                  <InfoRow label={lang === 'hi' ? 'मुख्य स्वास्थ्य स्थिति' : 'Primary Condition'} value={user.condition || 'Cognitive Wellness'} />
                  <InfoRow label={lang === 'hi' ? 'एलर्जी (Allergies)' : 'Known Allergies'} value={user.allergies || 'None reported'} />
                  <InfoRow
                    label={lang === 'hi' ? 'आवंटित देखभालकर्ता' : 'Assigned Caregiver'}
                    value={assignedCg ? `${getDisplayName(assignedCg, lang)} (${assignedCg.id}) • ${assignedCg.phone}` : (lang === 'hi' ? 'अभी आवंटित नहीं' : 'Not assigned yet')}
                    highlight
                  />
                  <InfoRow label={lang === 'hi' ? 'परामर्श डॉक्टर ID' : 'Consulting Doctor'} value={user.consultingDoctorId || 'SC-DOC-301'} />
                  <InfoRow label={lang === 'hi' ? 'सक्रिय केयर प्लान' : 'Active Care Plan'} value={user.carePlan || 'Smriti Basic'} />
                </>
              );
            })()}

            {user.role === 'caregiver' && (
              <>
                <InfoRow label={lang === 'hi' ? 'विशेषज्ञता / संबंध' : 'Specialty / Relation'} value={user.specialty || 'Family Caregiver'} />
                <InfoRow label={lang === 'hi' ? 'ड्यूटी समय' : 'Availability Shift'} value={user.shift || 'Full-Time'} />
                <InfoRow
                  label={lang === 'hi' ? 'आवंटित रोगी IDs' : 'Assigned Patient IDs'}
                  value={(user.assignedPatientIds || []).length > 0 ? user.assignedPatientIds.join(', ') : 'None assigned yet'}
                />
              </>
            )}

            {user.role === 'doctor' && (
              <>
                <InfoRow label={lang === 'hi' ? 'विशेषज्ञता' : 'Specialization'} value={user.specialty || 'Neuro-Geriatrics'} />
                <InfoRow label={lang === 'hi' ? 'पंजीकरण संख्या (MCI/NMC)' : 'Medical Reg. No.'} value={user.licenseNo || 'NMC-UP-48219'} />
                <InfoRow label={lang === 'hi' ? 'परामर्श शुल्क' : 'Consultation Fee'} value={`₹${user.consultationFee || 800}`} highlight />
                <InfoRow label={lang === 'hi' ? 'क्लिनिक / अस्पताल' : 'Clinic / Hospital'} value={user.clinicName || 'Smriti Neuro Care Centre'} />
              </>
            )}

            {user.role === 'admin' && (
              <>
                <InfoRow label={lang === 'hi' ? 'विभाग' : 'Department'} value={user.department || 'Clinical Operations'} />
                <InfoRow label={lang === 'hi' ? 'संस्थान' : 'Facility / Network'} value={user.facilityName || 'SmritiCare Network'} />
                <InfoRow label={lang === 'hi' ? 'खाता स्थिति' : 'Account Status'} value={user.status?.toUpperCase()} />
              </>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} style={{
          backgroundColor: 'white',
          borderRadius: '24px',
          padding: '30px',
          boxShadow: 'var(--shadow-sm)',
          border: '2px solid var(--primary-purple-light)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px'
        }}>
          <h3 style={{ margin: 0, color: 'var(--primary-purple)', fontSize: 'calc(20px * var(--font-scale))' }}>
            ✏️ {lang === 'hi' ? 'अपनी प्रोफ़ाइल जानकारी अपडेट करें' : 'Update Profile Information'}
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'पूरा नाम' : 'Full Name'}</label>
              <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'आयु (Age)' : 'Age'}</label>
              <input type="number" min="1" max="120" required={!user.isSuperAdmin} value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'लिंग (Gender)' : 'Gender'}</label>
              <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} style={inputStyle}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'रक्त समूह (Blood Group)' : 'Blood Group'}</label>
              <select value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })} style={inputStyle}>
                <option value="">-- Select --</option>
                {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </div>
            {viewerIsSuperAdmin && !user.isSuperAdmin && (
              <>
                <div>
                  <label style={labelStyle}>👑 {lang === 'hi' ? 'भूमिका (Role)' : 'Account Role'}</label>
                  <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} style={inputStyle}>
                    <option value="patient">Patient</option>
                    <option value="caregiver">Caregiver</option>
                    <option value="doctor">Doctor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>👑 {lang === 'hi' ? 'खाता स्थिति' : 'Account Status'}</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} style={inputStyle}>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </>
            )}
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'व्यवसाय (Occupation)' : 'Occupation'}</label>
              <input type="text" value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'संपर्क फ़ोन' : 'Contact Phone'}</label>
              <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'ईमेल आईडी' : 'Mail ID'}</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'आपातकालीन संपर्क व्यक्ति' : 'Emergency Contact Name'}</label>
              <input type="text" value={form.emergencyContactName} onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'आपातकालीन फ़ोन नंबर' : 'Emergency Contact Phone'}</label>
              <input type="text" value={form.emergencyContactPhone} onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'शहर' : 'City'}</label>
              <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>{lang === 'hi' ? 'पता' : 'Address'}</label>
              <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} style={inputStyle} />
            </div>

            {(user.role === 'patient' || (viewerIsSuperAdmin && form.role === 'patient')) && (
              <>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? 'स्वास्थ्य स्थिति' : 'Condition / Diagnosis'}</label>
                  <input type="text" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? 'एलर्जी' : 'Allergies'}</label>
                  <input type="text" value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} style={inputStyle} />
                </div>
                {viewerIsSuperAdmin && (
                  <>
                    <div>
                      <label style={labelStyle}>👑 {lang === 'hi' ? 'केयर प्लान' : 'Active Care Plan'}</label>
                      <select value={form.carePlan} onChange={(e) => setForm({ ...form, carePlan: e.target.value })} style={inputStyle}>
                        {CARE_PLANS.map((p) => (
                          <option key={p.id} value={p.nameEn}>{p.nameEn} (₹{p.price}/mo)</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>👑 {lang === 'hi' ? 'परामर्श डॉक्टर ID' : 'Consulting Doctor ID'}</label>
                      <input type="text" value={form.consultingDoctorId} onChange={(e) => setForm({ ...form, consultingDoctorId: e.target.value })} style={inputStyle} />
                    </div>
                  </>
                )}
              </>
            )}

            {user.role === 'caregiver' && (
              <>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? 'विशेषज्ञता / संबंध' : 'Specialty / Relation'}</label>
                  <input type="text" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? 'ड्यूटी शिफ्ट' : 'Availability Shift'}</label>
                  <input type="text" value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })} style={inputStyle} />
                </div>
              </>
            )}

            {user.role === 'doctor' && (
              <>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? 'विशेषज्ञता' : 'Specialization'}</label>
                  <input type="text" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? 'पंजीकरण संख्या' : 'MCI / NMC License No.'}</label>
                  <input type="text" value={form.licenseNo} onChange={(e) => setForm({ ...form, licenseNo: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? 'परामर्श शुल्क (₹)' : 'Consultation Fee (₹)'}</label>
                  <input type="number" value={form.consultationFee} onChange={(e) => setForm({ ...form, consultationFee: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? 'क्लिनिक का नाम' : 'Clinic Name'}</label>
                  <input type="text" value={form.clinicName} onChange={(e) => setForm({ ...form, clinicName: e.target.value })} style={inputStyle} />
                </div>
              </>
            )}

            {user.role === 'admin' && (
              <>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? 'विभाग' : 'Department'}</label>
                  <input type="text" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? 'संस्थान' : 'Facility Name'}</label>
                  <input type="text" value={form.facilityName} onChange={(e) => setForm({ ...form, facilityName: e.target.value })} style={inputStyle} />
                </div>
              </>
            )}
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setIsEditing(false)} className="elder-btn" style={{ backgroundColor: '#F1F5F9', color: 'var(--text-dark)' }}>
              {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
            </button>
            <button type="submit" className="elder-btn" style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)' }}>
              💾 {lang === 'hi' ? 'प्रोफ़ाइल सहेजें' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function InfoRow({ label, value, highlight }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '10px 0', borderBottom: '1px solid #F1F5F9', gap: '12px' }}>
      <span style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', color: 'var(--text-muted)' }}>{label}</span>
      <span style={{ fontSize: 'calc(14px * var(--font-scale))', fontWeight: highlight ? '800' : '600', color: highlight ? '#B91C1C' : 'var(--text-dark)', textAlign: 'right' }}>
        {value}
      </span>
    </div>
  );
}

const cardStyle = {
  backgroundColor: 'white',
  borderRadius: '22px',
  padding: '24px',
  boxShadow: 'var(--shadow-sm)',
  border: '1px solid var(--border-soft)'
};

const cardTitleStyle = {
  margin: '0 0 14px',
  fontSize: 'calc(18px * var(--font-scale))',
  color: 'var(--primary-purple)',
  fontWeight: '800'
};

const labelStyle = {
  display: 'block',
  fontSize: 'calc(13px * var(--font-scale))',
  fontWeight: '700',
  marginBottom: '5px',
  color: 'var(--text-dark)'
};

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '12px',
  border: '1.5px solid #CBD5E1',
  fontSize: 'calc(14px * var(--font-scale))',
  fontFamily: 'inherit'
};
