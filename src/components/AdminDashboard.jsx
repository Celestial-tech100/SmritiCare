import { useState } from 'react';
import {
  activateOrUpdateSuperAdminCredentials,
  addGuidance,
  adminCreateUser,
  approveUser,
  assignCaregiverToDoctor,
  assignDoctorToPatient,
  assignPatientToCaregiver,
  BLOOD_GROUPS,
  createSuperAdminAccount,
  deleteGuidance,
  deleteUserById,
  generateNextId,
  getCaregiverForPatient,
  getGuidanceList,
  getSuperAdminStatus,
  getUsers,
  rejectPendingUser,
  ROLE_META,
  setSuperAdminSetupUnlocked,
  toggleTreatmentCompleted,
  toggleUserStatus,
  updateGuidanceStatus
} from '../utils/auth';
import { clearPendingOtp, sendRegistrationOtp, verifyRegistrationOtp } from '../utils/emailOtp';
import { exportFullDatabaseJSON, getDatabaseStats } from '../utils/db';
import { computePatientOverallStats, GAMES_CATALOG, getPatientProgress } from '../utils/patientProgress';
import TenureImprovementCard from './TenureImprovementCard';
import ProgressTrendChart from './ProgressTrendChart';
import MedicineListCard from './MedicineListCard';
import { downloadPatientReportPdf } from '../utils/pdfReport';
import { sound } from '../utils/audio';

export default function AdminDashboard({
  t,
  lang,
  currentUser,
  onUserUpdated,
  onOpenOwnProfile,
  onOpenCaregiverPreview,
  onOpenPatientPreview,
  onInspectProfile,
  onOpenBilling
}) {
  const isSuperAdmin = Boolean(currentUser?.isSuperAdmin);
  const [users, setUsers] = useState(() => getUsers());
  const [guidanceList, setGuidanceList] = useState(() => getGuidanceList());
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'allotments' | 'reports' | 'guidance' | 'directory'
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [reportPatientId, setReportPatientId] = useState(null);
  const [setupUnlocked, setSetupUnlocked] = useState(() => getSuperAdminStatus().setupUnlocked);
  const [showNewSuperModal, setShowNewSuperModal] = useState(false);
  const [newSuperForm, setNewSuperForm] = useState({ name: '', email: '', password: '', phone: '', age: '', bloodGroup: '', occupation: '' });
  const [newSuperError, setNewSuperError] = useState('');

  // Super Admin Mail Verification & Password Modal state
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [secStep, setSecStep] = useState('form'); // 'form' | 'verify'
  const [secEmail, setSecEmail] = useState(() => currentUser?.email || '');
  const [secOtp, setSecOtp] = useState('');
  const [secPassword, setSecPassword] = useState('');
  const [secConfirm, setSecConfirm] = useState('');
  const [secSending, setSecSending] = useState(false);
  const [secNotice, setSecNotice] = useState('');
  const [secError, setSecError] = useState('');

  // Create ID Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    role: 'patient',
    name: '',
    email: '',
    password: '',
    customId: '',
    age: '72',
    bloodGroup: 'O+',
    occupation: '',
    phone: '+91 98000-00000',
    emergencyContactName: '',
    emergencyContactPhone: '',
    city: 'Lucknow',
    specialty: 'Family Caregiver',
    licenseNo: 'NMC-UP-NEW',
    consultationFee: '800',
    department: 'Neuro-Geriatrics',
    linkedPatientId: '',
    adminCode: ''
  });
  const [createError, setCreateError] = useState('');

  // Guidance Form state
  const patients = users.filter((u) => u.role === 'patient');
  const caregivers = users.filter((u) => u.role === 'caregiver');
  const doctors = users.filter((u) => u.role === 'doctor');
  const admins = users.filter((u) => u.role === 'admin');
  const dbStats = getDatabaseStats();

  const [guidanceForm, setGuidanceForm] = useState(() => ({
    patientId: patients[0]?.id || 'SC-PAT-101',
    focusArea: 'cognitive',
    priority: 'important',
    recommendedModule: 'Smriti Mel (Round 3)',
    note: ''
  }));

  const unassignedPatients = patients.filter((p) => !getCaregiverForPatient(p.id, users));
  const assignedPatientsCount = patients.length - unassignedPatients.length;
  const completedPatientsCount = patients.filter((p) => Boolean(p.treatmentCompleted)).length;
  const pendingApprovals = users.filter((u) => u.status === 'pending_approval' && (u.role === 'admin' || u.role === 'doctor'));
  const pendingGuidanceCount = guidanceList.filter((g) => g.status === 'pending').length;

  const notify = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  const handleAssignDoctor = (patientId, doctorId) => {
    sound.playMatchSuccess();
    const updated = assignDoctorToPatient(patientId, doctorId);
    setUsers(updated);
    const patientName = updated.find((u) => u.id === patientId)?.name || patientId;
    const docName = doctorId ? updated.find((u) => u.id === doctorId)?.name : null;
    notify(
      docName
        ? (lang === 'hi' ? `${patientName} के लिए ${docName} नियुक्त किए गए।` : `Appointed ${docName} to ${patientName}.`)
        : (lang === 'hi' ? `${patientName} से डॉक्टर हटाए गए।` : `Unassigned doctor from ${patientName}.`)
    );
  };

  const handleAssignCaregiverToDoctor = (caregiverId, doctorId) => {
    sound.playMatchSuccess();
    const updated = assignCaregiverToDoctor(caregiverId, doctorId);
    setUsers(updated);
    const cgName = updated.find((u) => u.id === caregiverId)?.name || caregiverId;
    const docName = doctorId ? updated.find((u) => u.id === doctorId)?.name : null;
    notify(
      docName
        ? (lang === 'hi' ? `${cgName} को ${docName} की टीम में जोड़ा गया।` : `Assigned ${cgName} under ${docName}'s team.`)
        : (lang === 'hi' ? `${cgName} को डॉक्टर की टीम से हटाया गया।` : `Unassigned ${cgName} from doctor team.`)
    );
  };

  const handleAssignCaregiver = (patientId, caregiverId) => {
    sound.playMatchSuccess();
    const updated = assignPatientToCaregiver(patientId, caregiverId);
    setUsers(updated);
    const patientName = updated.find((u) => u.id === patientId)?.name || patientId;
    const cgName = caregiverId ? updated.find((u) => u.id === caregiverId)?.name : null;
    notify(
      cgName
        ? (lang === 'hi' ? `${patientName} को ${cgName} को आवंटित किया गया।` : `Allotted ${patientName} to ${cgName}.`)
        : (lang === 'hi' ? `${patientName} से देखभालकर्ता हटाया गया।` : `Unassigned caregiver from ${patientName}.`)
    );
  };

  const handleToggleSetupUnlock = () => {
    if (!isSuperAdmin) return;
    sound.playCardFlip();
    const nextVal = !setupUnlocked;
    const updatedSa = setSuperAdminSetupUnlocked(nextVal);
    setSetupUnlocked(nextVal);
    setUsers(getUsers());
    if (updatedSa && onUserUpdated && currentUser?.id === updatedSa.id) {
      onUserUpdated(updatedSa);
    }
    notify(
      nextVal
        ? (lang === 'hi'
            ? '🔓 लॉगिन पेज पर सुपर एडमिन सेटअप विकल्प अस्थायी रूप से खोला गया।'
            : '🔓 Super Admin setup option temporarily unlocked on the login page.')
        : (lang === 'hi'
            ? '🔒 लॉगिन पेज से सुपर एडमिन सेटअप विकल्प स्थायी रूप से छुपा दिया गया।'
            : '🔒 Super Admin setup option is now permanently hidden on the login page across all devices.')
    );
  };

  const handleCreateNewSuperAdmin = async (e) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setNewSuperError('');
    const res = await createSuperAdminAccount(newSuperForm);
    if (!res.ok) {
      sound.playGentleMiss();
      setNewSuperError(res.errorCode === 'duplicate' ? t.authErrDuplicate : t.authErrValidation);
      return;
    }
    sound.playVictory();
    setUsers(res.users);
    setShowNewSuperModal(false);
    setNewSuperForm({ name: '', email: '', password: '', phone: '', age: '', bloodGroup: '', occupation: '' });
    notify(
      lang === 'hi'
        ? `👑 नया सुपर एडमिन खाता ${res.user.id} (${res.user.name}) सफलतापूर्वक बनाया गया।`
        : `👑 Created new Super Admin ${res.user.id} (${res.user.name}).`
    );
  };

  const handleToggleStatus = (userId) => {
    const target = users.find((u) => u.id === userId);
    if ((currentUser && currentUser.id === userId) || target?.isSuperAdmin) return;
    sound.playCardFlip();
    const updated = toggleUserStatus(userId);
    setUsers(updated);
  };

  const handleToggleTreatmentCompleted = (userId) => {
    sound.playMatchSuccess();
    const updated = toggleTreatmentCompleted(userId);
    setUsers(updated);
    const target = updated.find((u) => u.id === userId);
    notify(
      target?.treatmentCompleted
        ? (lang === 'hi' ? `${target.name} का उपचार पूर्ण चिह्नित किया गया।` : `Marked ${target.name} as Treatment Completed.`)
        : (lang === 'hi' ? `${target?.name || userId} का उपचार पुनः सक्रिय किया गया।` : `Reopened active treatment for ${target?.name || userId}.`)
    );
  };

  const handleApprovePending = (userId) => {
    sound.playVictory();
    const updated = approveUser(userId);
    setUsers(updated);
    const target = updated.find((u) => u.id === userId);
    notify(
      lang === 'hi'
        ? `${target?.name || userId} (${target?.role}) को स्वीकृति मिल गई! अब वे लॉगिन कर सकते हैं।`
        : `Approved ${target?.name || userId} (${target?.role}). Full portal access granted!`
    );
  };

  const handleRejectPending = (userId) => {
    sound.playGentleMiss();
    const updated = rejectPendingUser(userId);
    setUsers(updated);
    notify(
      lang === 'hi'
        ? `लंबित आवेदन ${userId} अस्वीकार करके हटा दिया गया।`
        : `Rejected and removed pending registration ${userId}.`
    );
  };

  const handleDeleteUser = (userId) => {
    const target = users.find((u) => u.id === userId);
    if ((currentUser && currentUser.id === userId) || target?.isSuperAdmin) return;
    sound.playGentleMiss();
    const updated = deleteUserById(userId);
    setUsers(updated);
    notify(lang === 'hi' ? `आईडी ${userId} हटाया गया।` : `Removed ID ${userId}.`);
  };

  const handleCreateUserSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');
    if ((newUserForm.role === 'admin' || newUserForm.role === 'superadmin') && !isSuperAdmin) {
      sound.playGentleMiss();
      setCreateError(
        lang === 'hi'
          ? 'केवल सुपर एडमिन ही नया एडमिन या सुपर एडमिन खाता बना सकता है।'
          : 'Only Super Admin can create Admin or Super Admin accounts.'
      );
      return;
    }
    const res = await adminCreateUser(newUserForm);
    if (!res.ok) {
      sound.playGentleMiss();
      setCreateError(res.errorCode === 'duplicate' ? t.authErrDuplicate : t.authErrValidation);
      return;
    }
    sound.playVictory();
    setUsers(res.users);
    setShowCreateModal(false);
    setNewUserForm({
      role: 'patient',
      name: '',
      email: '',
      password: '',
      customId: '',
      age: '72',
      bloodGroup: 'O+',
      occupation: '',
      phone: '+91 98000-00000',
      emergencyContactName: '',
      emergencyContactPhone: '',
      city: 'Lucknow',
      specialty: 'Family Caregiver',
      licenseNo: 'NMC-UP-NEW',
      consultationFee: '800',
      department: 'Neuro-Geriatrics',
      linkedPatientId: '',
      adminCode: ''
    });
    notify(
      lang === 'hi'
        ? `नया आईडी ${res.createdUser.id} सफलतापूर्वक बनाया गया।`
        : `Created new ID ${res.createdUser.id} successfully.`
    );
  };

  const handlePublishGuidance = (e) => {
    e.preventDefault();
    if (!guidanceForm.note.trim()) return;
    sound.playMatchSuccess();
    const assignedCg = getCaregiverForPatient(guidanceForm.patientId, users);
    const updated = addGuidance({
      ...guidanceForm,
      caregiverId: assignedCg?.id || '',
      issuedBy: `${currentUser?.name || 'Admin'} (${currentUser?.id || 'SC-ADM-001'})`
    });
    setGuidanceList(updated);
    setGuidanceForm((prev) => ({ ...prev, note: '' }));
    notify(lang === 'hi' ? 'नैदानिक मार्गदर्शन सफलतापूर्वक जारी किया गया।' : 'Clinical guidance directive published.');
  };

  const handleGuidanceStatus = (id, status) => {
    sound.playCardFlip();
    setGuidanceList(updateGuidanceStatus(id, status));
  };

  const handleRemoveGuidance = (id) => {
    sound.playGentleMiss();
    setGuidanceList(deleteGuidance(id));
  };

  const handleSendSuperAdminOtp = async (e, isResend = false) => {
    if (e?.preventDefault) e.preventDefault();
    setSecError('');
    setSecNotice('');
    if (!secEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(secEmail.trim())) {
      setSecError(lang === 'hi' ? 'कृपया मान्य ईमेल आईडी लिखें।' : 'Please enter a valid Mail ID.');
      return;
    }
    setSecSending(true);
    const res = await sendRegistrationOtp({ email: secEmail, name: 'Divya H K' });
    setSecSending(false);
    if (!res.ok) {
      setSecError(res.message || (lang === 'hi' ? 'OTP भेजने में समस्या आई।' : 'Could not send OTP email.'));
      return;
    }
    sound.playMatchSuccess();
    setSecStep('verify');
    setSecOtp('');
    if (isResend) {
      setSecNotice(
        lang === 'hi'
          ? `✓ नया 6-अंकों का OTP ${secEmail} पर पुनः भेजा गया है!`
          : `✓ Fresh 6-digit verification code resent to ${secEmail}!`
      );
    }
  };

  const handleSaveSuperAdminSecurity = async (e) => {
    e.preventDefault();
    setSecError('');
    const otpCheck = verifyRegistrationOtp({ email: secEmail, enteredCode: secOtp });
    if (!otpCheck.ok) {
      sound.playGentleMiss();
      setSecError(lang === 'hi' ? 'गलत या समाप्त सत्यापन कोड!' : 'Invalid or expired 6-digit verification code.');
      return;
    }
    if (secPassword.length < 6 || secPassword !== secConfirm) {
      sound.playGentleMiss();
      setSecError(lang === 'hi' ? 'पासवर्ड कम से कम 6 अक्षरों का और एक जैसा हो।' : 'Password must be min 6 characters and match.');
      return;
    }
    const res = await activateOrUpdateSuperAdminCredentials({
      email: secEmail,
      password: secPassword,
      skipAuthCode: true
    });
    if (!res.ok) {
      sound.playGentleMiss();
      setSecError(res.errorCode === 'duplicate' ? t.authErrDuplicate : t.authErrValidation);
      return;
    }
    clearPendingOtp();
    setUsers(getUsers());
    if (onUserUpdated) onUserUpdated(res.user);
    setShowSecurityModal(false);
    setSecStep('form');
    setSecPassword('');
    setSecConfirm('');
    sound.playVictory();
    notify(
      lang === 'hi'
        ? `सुपर एडमिन ईमेल (${res.user.email}) और पासवर्ड सत्यापित व सेव हो गया!`
        : `Super Admin Mail ID (${res.user.email}) & Password verified and updated!`
    );
  };

  const filteredUsers = users.filter((u) => {
    const matchesRole = roleFilter === 'all'
      ? true
      : roleFilter === 'completed'
        ? (u.role === 'patient' && Boolean(u.treatmentCompleted))
        : u.role === roleFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch = !q ||
      u.id.toLowerCase().includes(q) ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const tabs = [
    { key: 'overview', icon: '📊', label: t.adminTabOverview },
    { key: 'teams', icon: '🏥', label: lang === 'hi' ? 'डॉक्टर व टीम प्रबंधन' : 'Doctors & Teams' },
    ...(isSuperAdmin
      ? [{ key: 'approvals', icon: '⏳', label: lang === 'hi' ? `अनुमति अनुरोध (${pendingApprovals.length})` : `Approvals (${pendingApprovals.length})` }]
      : []),
    { key: 'allotments', icon: '🔗', label: `${t.adminTabAllotments} (${patients.length})` },
    ...(isSuperAdmin
      ? [{ key: 'reports', icon: '📋', label: lang === 'hi' ? `रोगी प्रगति रिपोर्ट (${patients.length})` : `Patient Reports (${patients.length})` }]
      : []),
    { key: 'guidance', icon: '🩺', label: `${t.adminTabGuidance} (${guidanceList.length})` },
    { key: 'directory', icon: '🪪', label: `${t.adminTabDirectory} (${users.length})` }
  ];

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* Toast Notification */}
      {toastMsg && (
        <div style={{
          backgroundColor: '#1E123B',
          color: '#FDE68A',
          border: '1.5px solid #E89C19',
          padding: '12px 20px',
          borderRadius: '14px',
          fontWeight: '700',
          fontSize: 'calc(15px * var(--font-scale))',
          boxShadow: 'var(--shadow-md)',
          textAlign: 'center'
        }}>
          ✅ {toastMsg}
        </div>
      )}

      {/* Admin Command Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #3A1E7E 0%, #512DA8 100%)',
        color: 'white',
        borderRadius: '24px',
        padding: '26px 32px',
        boxShadow: 'var(--shadow-md)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        border: '2px solid rgba(251, 192, 45, 0.55)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
            <span className="tag-badge" style={{ backgroundColor: '#E89C19', color: '#170E2E' }}>
              {isSuperAdmin ? `👑 ${currentUser?.id} • SUPER ADMIN (DIVYA H K)` : `🛡️ ${currentUser?.id || 'SC-ADM-001'} • ADMIN`}
            </span>
            <span className="tag-badge" style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#E2E8F0' }}>
              {patients.length} {lang === 'hi' ? 'रोगी' : 'Patients'} • {caregivers.length} {lang === 'hi' ? 'देखभालकर्ता' : 'Caregivers'} • {doctors.length} {lang === 'hi' ? 'डॉक्टर' : 'Doctors'}
            </span>
          </div>
          <h2 style={{ margin: '4px 0', fontSize: 'calc(clamp(22px, 3.2vw, 30px) * var(--font-scale))', fontWeight: '800' }}>
            {isSuperAdmin ? (lang === 'hi' ? '👑 Divya H K — सुपर एडमिन मुख्य पोर्टल' : '👑 Divya H K — Super Admin Control Center') : t.adminTitle}
          </h2>
          <p style={{ margin: 0, color: '#CBD5E1', fontSize: 'calc(15px * var(--font-scale))' }}>
            {isSuperAdmin
              ? (lang === 'hi'
                  ? 'पूर्ण सिस्टम नियंत्रण: सभी खातों, प्रोफ़ाइल, केयर प्लान, आवंटन, बिलिंग व सुरक्षा सेटिंग्स का प्रबंधन करें।'
                  : 'Full system authority: edit every profile, role, care plan, allotment, fee billing & mail-verified password.')
              : t.adminSubtitle}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {isSuperAdmin && (
            <>
              {onOpenOwnProfile && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playCardFlip();
                    onOpenOwnProfile();
                  }}
                  className="elder-btn"
                  style={{
                    backgroundColor: '#FDE68A',
                    color: '#170E2E',
                    fontSize: 'calc(14px * var(--font-scale))',
                    padding: '10px 16px',
                    minHeight: '44px'
                  }}
                >
                  ✏️ {lang === 'hi' ? 'मेरी प्रोफ़ाइल भरें / संपादित करें' : 'Edit My Details (Divya H K)'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  sound.playCardFlip();
                  setSecEmail(currentUser?.email || '');
                  setSecError('');
                  setSecStep('form');
                  setShowSecurityModal(true);
                }}
                className="elder-btn"
                style={{
                  backgroundColor: '#A78BFA',
                  color: '#170E2E',
                  fontSize: 'calc(14px * var(--font-scale))',
                  padding: '10px 16px',
                  minHeight: '44px'
                }}
              >
                🔐 {lang === 'hi' ? 'ईमेल सत्यापन व पासवर्ड' : 'Mail Verify & Password'}
              </button>
              <button
                type="button"
                onClick={handleToggleSetupUnlock}
                className="elder-btn"
                style={{
                  backgroundColor: setupUnlocked ? '#FCA5A5' : '#1E293B',
                  color: setupUnlocked ? '#7F1D1D' : '#E2E8F0',
                  border: '1px solid rgba(255,255,255,0.28)',
                  fontSize: 'calc(13px * var(--font-scale))',
                  padding: '10px 14px',
                  minHeight: '44px'
                }}
              >
                {setupUnlocked
                  ? (lang === 'hi' ? '🔓 लॉगिन सेटअप खुला (बंद करें)' : '🔓 Setup Unlocked (Lock It)')
                  : (lang === 'hi' ? '🔒 लॉगिन सेटअप बंद' : '🔒 Unlock Login Setup')}
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playCardFlip();
                  setNewSuperError('');
                  setShowNewSuperModal(true);
                }}
                className="elder-btn"
                style={{
                  backgroundColor: '#F59E0B',
                  color: '#170E2E',
                  fontSize: 'calc(13px * var(--font-scale))',
                  padding: '10px 14px',
                  minHeight: '44px'
                }}
              >
                👑 {lang === 'hi' ? 'नया सुपर एडमिन बनाएं' : 'Create Super Admin'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              sound.playCardFlip();
              setActiveTab('teams');
            }}
            className="elder-btn"
            style={{
              backgroundColor: '#38BDF8',
              color: '#0F172A',
              fontSize: 'calc(14px * var(--font-scale))',
              padding: '10px 18px',
              minHeight: '44px'
            }}
          >
            🏥 {lang === 'hi' ? 'डॉक्टर व टीम प्रबंधन' : 'Manage Doctors & Teams'}
          </button>
          <button
            onClick={() => {
              sound.playCardFlip();
              setCreateError('');
              setShowCreateModal(true);
            }}
            className="elder-btn"
            style={{
              backgroundColor: '#34D399',
              color: '#064E3B',
              fontSize: 'calc(14px * var(--font-scale))',
              padding: '10px 18px',
              minHeight: '44px'
            }}
          >
            {t.adminCreateUserBtn}
          </button>
          <button
            onClick={() => {
              sound.playCardFlip();
              if (onOpenBilling) onOpenBilling();
            }}
            className="elder-btn"
            style={{
              backgroundColor: 'rgba(255,255,255,0.14)',
              color: 'white',
              border: '1px solid rgba(255,255,255,0.3)',
              fontSize: 'calc(14px * var(--font-scale))',
              padding: '10px 18px',
              minHeight: '44px'
            }}
          >
            💳 {lang === 'hi' ? 'शुल्क मंच' : 'Fees'}
          </button>
          <button
            onClick={() => {
              sound.playCardFlip();
              onOpenCaregiverPreview();
            }}
            className="elder-btn"
            style={{
              backgroundColor: 'rgba(255,255,255,0.14)',
              color: 'white',
              border: '1px solid rgba(255,255,255,0.3)',
              fontSize: 'calc(14px * var(--font-scale))',
              padding: '10px 18px',
              minHeight: '44px'
            }}
          >
            📊 {t.caregiverPortal}
          </button>
          <button
            onClick={() => {
              sound.playCardFlip();
              onOpenPatientPreview();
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
            🧓 {lang === 'hi' ? 'रोगी दृश्य' : 'Patient View'}
          </button>
        </div>
      </div>

      {/* 4 Live KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div style={kpiCardStyle('#E89C19')}>
          <div style={kpiHeaderStyle}>
            <span>{t.adminActivePatients}</span>
            <span style={{ fontSize: 'calc(22px * var(--font-scale))' }}>🧓</span>
          </div>
          <div style={{ fontSize: 'calc(34px * var(--font-scale))', fontWeight: '800', color: '#B45309' }}>
            {patients.length}
          </div>
          <div style={kpiSubStyle}>
            {assignedPatientsCount} {lang === 'hi' ? 'आवंटित' : 'allotted'} • {unassignedPatients.length} {lang === 'hi' ? 'प्रतीक्षारत' : 'unassigned'}
          </div>
        </div>

        <div style={kpiCardStyle('#2E7D32')}>
          <div style={kpiHeaderStyle}>
            <span>{lang === 'hi' ? 'देखभालकर्ता (Caregivers)' : 'Caregivers'}</span>
            <span style={{ fontSize: 'calc(22px * var(--font-scale))' }}>🤝</span>
          </div>
          <div style={{ fontSize: 'calc(34px * var(--font-scale))', fontWeight: '800', color: '#2E7D32' }}>
            {caregivers.length}
          </div>
          <div style={kpiSubStyle}>
            {caregivers.filter((c) => c.status === 'active').length} {lang === 'hi' ? 'सक्रिय देखभालकर्ता' : 'active caregivers'}
          </div>
        </div>

        <div style={kpiCardStyle('#6D28D9')}>
          <div style={kpiHeaderStyle}>
            <span>{lang === 'hi' ? 'एडमिन (Admins)' : 'Admins'}</span>
            <span style={{ fontSize: 'calc(22px * var(--font-scale))' }}>🛡️</span>
          </div>
          <div style={{ fontSize: 'calc(34px * var(--font-scale))', fontWeight: '800', color: '#6D28D9' }}>
            {admins.length}
          </div>
          <div style={kpiSubStyle}>
            {admins.filter((a) => a.status === 'active').length} {lang === 'hi' ? 'सक्रिय एडमिन' : 'active admins'}
          </div>
        </div>

        <div
          onClick={() => {
            sound.playCardFlip();
            setActiveTab('allotments');
          }}
          style={{
            ...kpiCardStyle(unassignedPatients.length > 0 ? '#D32F2F' : '#0288D1'),
            cursor: 'pointer'
          }}
        >
          <div style={kpiHeaderStyle}>
            <span>{t.adminUnassignedAlert}</span>
            <span style={{ fontSize: 'calc(22px * var(--font-scale))' }}>{unassignedPatients.length > 0 ? '⚠️' : '✅'}</span>
          </div>
          <div style={{ fontSize: 'calc(34px * var(--font-scale))', fontWeight: '800', color: unassignedPatients.length > 0 ? '#D32F2F' : '#0288D1' }}>
            {unassignedPatients.length}
          </div>
          <div style={kpiSubStyle}>
            {unassignedPatients.length > 0
              ? (lang === 'hi' ? 'आवंटन के लिए क्लिक करें ➡️' : 'Click to allot caregiver ➡️')
              : (lang === 'hi' ? 'सभी रोगी आवंटित हैं' : 'All patients have a caregiver')}
          </div>
        </div>

        <div
          onClick={() => {
            sound.playCardFlip();
            setRoleFilter('completed');
            setActiveTab('directory');
          }}
          style={{ ...kpiCardStyle('#16A34A'), cursor: 'pointer' }}
        >
          <div style={kpiHeaderStyle}>
            <span>{lang === 'hi' ? 'उपचार पूर्ण रोगी' : 'Treatment Completed'}</span>
            <span style={{ fontSize: 'calc(22px * var(--font-scale))' }}>✅</span>
          </div>
          <div style={{ fontSize: 'calc(34px * var(--font-scale))', fontWeight: '800', color: '#15803D' }}>
            {completedPatientsCount}
          </div>
          <div style={kpiSubStyle}>
            {patients.length > 0
              ? `${completedPatientsCount} / ${patients.length} ${lang === 'hi' ? 'रोगी पूर्ण • देखने हेतु क्लिक करें' : 'patients completed • click to view'}`
              : (lang === 'hi' ? 'कोई रोगी नहीं' : 'No patients yet')}
          </div>
        </div>

        <div
          onClick={() => {
            sound.playCardFlip();
            setActiveTab('guidance');
          }}
          style={{ ...kpiCardStyle('var(--primary-purple)'), cursor: 'pointer' }}
        >
          <div style={kpiHeaderStyle}>
            <span>{t.adminTabGuidance}</span>
            <span style={{ fontSize: 'calc(22px * var(--font-scale))' }}>🩺</span>
          </div>
          <div style={{ fontSize: 'calc(34px * var(--font-scale))', fontWeight: '800', color: 'var(--primary-purple)' }}>
            {guidanceList.length}
          </div>
          <div style={kpiSubStyle}>
            {pendingGuidanceCount} {lang === 'hi' ? 'देखभालकर्ता स्वीकृति बाकी' : 'pending acknowledgment'}
          </div>
        </div>
      </div>

      {/* Admin Workspace Sub-Navigation Tabs */}
      <div style={{
        display: 'flex',
        gap: '10px',
        flexWrap: 'wrap',
        backgroundColor: 'white',
        padding: '10px',
        borderRadius: '18px',
        boxShadow: 'var(--shadow-sm)',
        border: '1px solid var(--border-soft)'
      }}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => {
                sound.playCardFlip();
                setActiveTab(tab.key);
              }}
              style={{
                flex: '1 1 180px',
                padding: '12px 16px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: isActive ? 'var(--primary-purple)' : '#F8FAFC',
                color: isActive ? 'white' : 'var(--text-dark)',
                fontWeight: '800',
                fontSize: 'calc(14px * var(--font-scale))',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.2s'
              }}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & TELEMETRY */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: '22px' }}>
            {/* Dark Indigo Graphical Telemetry Panel */}
            <div style={{
              backgroundColor: '#1A152E',
              color: 'white',
              borderRadius: '24px',
              padding: '26px',
              boxShadow: 'var(--shadow-md)',
              border: '1.5px solid rgba(139, 92, 246, 0.35)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', gap: '8px' }}>
                <h3 style={{ margin: 0, fontSize: 'calc(18px * var(--font-scale))', fontWeight: '800' }}>
                  📈 {t.adminEngagementChart}
                </h3>
                <span style={{ color: '#34D399', fontWeight: '800', fontSize: 'calc(13px * var(--font-scale))' }}>
                  94% {lang === 'hi' ? 'अनुपालन' : 'Adherence'}
                </span>
              </div>

              <div style={{ width: '100%', height: '190px' }}>
                <svg viewBox="0 0 460 165" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                  <defs>
                    <linearGradient id="adminGoldFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {[28, 66, 104, 140].map((y, i) => (
                    <line
                      key={i}
                      x1="15"
                      y1={y}
                      x2="445"
                      y2={y}
                      stroke="rgba(148,163,184,0.22)"
                      strokeWidth="1.5"
                      strokeDasharray="6 6"
                    />
                  ))}

                  <path
                    d="M 28 124 C 95 110, 145 86, 232 76 C 315 66, 370 36, 434 26 L 434 140 L 28 140 Z"
                    fill="url(#adminGoldFill)"
                  />
                  <path
                    d="M 28 124 C 95 110, 145 86, 232 76 C 315 66, 370 36, 434 26"
                    fill="none"
                    stroke="#FBBF24"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 28 134 C 95 125, 165 102, 232 96 C 305 90, 365 68, 434 56"
                    fill="none"
                    stroke="#A78BFA"
                    strokeWidth="3"
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                  />

                  <circle cx="232" cy="76" r="6" fill="#A78BFA" stroke="#190F33" strokeWidth="2" />
                  <circle cx="434" cy="26" r="7" fill="#FBBF24" stroke="#190F33" strokeWidth="2" />

                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => (
                    <text key={d} x={28 + i * 67} y="158" fontSize="11" fill="#94A3B8" textAnchor="middle">
                      {d}
                    </text>
                  ))}
                </svg>
              </div>
              <div style={{ display: 'flex', gap: '18px', fontSize: 'calc(12px * var(--font-scale))', color: '#CBD5E1', marginTop: '8px' }}>
                <span>🟡 {lang === 'hi' ? 'संज्ञानात्मक सत्र' : 'Cognitive Sessions'}</span>
                <span>🟣 {lang === 'hi' ? 'औसत सटीकता' : 'Mean Recall Accuracy'}</span>
              </div>
            </div>

            {/* Security & Live Mapping Summary */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '24px',
              padding: '26px',
              boxShadow: 'var(--shadow-sm)',
              border: '1px solid var(--border-soft)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px'
            }}>
              <div>
                <h3 style={{ margin: '0 0 14px', fontSize: 'calc(18px * var(--font-scale))', color: 'var(--primary-purple)', fontWeight: '800' }}>
                  🔗 {lang === 'hi' ? 'रोगी–देखभालकर्ता त्वरित स्थिति' : 'Live Patient ↔ Caregiver Snapshot'}
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
                  {patients.map((p) => {
                    const cg = getCaregiverForPatient(p.id, users);
                    return (
                      <div
                        key={p.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 14px',
                          borderRadius: '12px',
                          backgroundColor: cg ? '#F8FAFC' : '#FEF2F2',
                          border: cg ? '1px solid #E2E8F0' : '1px solid #FECACA',
                          fontSize: 'calc(13px * var(--font-scale))',
                          gap: '8px'
                        }}
                      >
                        <div>
                          <strong style={{ color: 'var(--primary-purple)' }}>{p.id}</strong> • {p.name}
                        </div>
                        <span style={{ fontWeight: '700', color: cg ? 'var(--success-green)' : 'var(--alert-red)', flexShrink: 0 }}>
                          {cg ? `🤝 ${cg.id}` : `⚠️ ${t.adminUnassignedLabel}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 style={{ margin: '0 0 8px', fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span>🗄️ {lang === 'hi' ? 'डेटाबेस स्थिति' : 'Database'}: {dbStats.engine}</span>
                  <span className="tag-badge" style={{
                    backgroundColor: dbStats.serverConnected ? 'var(--success-green-light)' : '#FEF3C7',
                    color: dbStats.serverConnected ? 'var(--success-green)' : '#92400E',
                    fontSize: 'calc(11px * var(--font-scale))'
                  }}>
                    {dbStats.serverConnected
                      ? (dbStats.serverEngine === 'mongodb'
                          ? (lang === 'hi' ? '🟢 MongoDB Atlas जुड़ा हुआ है' : '🟢 MongoDB Atlas Connected')
                          : (lang === 'hi' ? '🟢 सर्वर DB सिंक सक्रिय' : '🟢 Server DB Synced'))
                      : (lang === 'hi' ? '🟡 ब्राउज़र स्थानीय DB' : '🟡 Local Browser DB')}
                  </span>
                </h4>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                  <span className="tag-badge" style={{ backgroundColor: '#EDE9FE', color: 'var(--primary-purple)' }}>
                    Profiles: {dbStats.usersCount}
                  </span>
                  <span className="tag-badge" style={{ backgroundColor: 'var(--success-green-light)', color: 'var(--success-green)' }}>
                    Reports: {dbStats.patientRecordsCount}
                  </span>
                  <span className="tag-badge" style={{ backgroundColor: 'var(--accent-gold-soft)', color: '#B45309' }}>
                    Invoices: {dbStats.invoicesCount}
                  </span>
                  <span className="tag-badge" style={{ backgroundColor: '#E0F2FE', color: '#0369A1' }}>
                    Consults: {dbStats.consultationsCount}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playCardFlip();
                    const json = exportFullDatabaseJSON();
                    const blob = new Blob([json], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `smriticare-db-backup-${new Date().toISOString().slice(0, 10)}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                    notify(lang === 'hi' ? 'डेटाबेस बैकअप डाउनलोड हो गया।' : 'SmritiCareDB JSON backup downloaded.');
                  }}
                  style={{
                    backgroundColor: '#F3F0F9',
                    border: '1px solid #C4B5FD',
                    color: 'var(--primary-purple)',
                    borderRadius: '10px',
                    padding: '7px 14px',
                    fontSize: 'calc(12px * var(--font-scale))',
                    fontWeight: '800',
                    cursor: 'pointer'
                  }}
                >
                  ⬇️ {lang === 'hi' ? 'डेटाबेस बैकअप (JSON)' : 'Export SmritiCareDB (JSON)'}
                </button>
              </div>

              <div>
                <h4 style={{ margin: '0 0 8px', fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-muted)' }}>
                  🔐 {t.adminSecurityCard}
                </h4>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <span className="tag-badge" style={{ backgroundColor: 'var(--success-green-light)', color: 'var(--success-green)' }}>
                    ✓ .map Protected
                  </span>
                  <span className="tag-badge" style={{ backgroundColor: '#EDE9FE', color: 'var(--primary-purple)' }}>
                    ✓ Bilingual HI/EN
                  </span>
                  <span className="tag-badge" style={{ backgroundColor: 'var(--accent-gold-soft)', color: '#B45309' }}>
                    ✓ {admins.length} Admin • {doctors.length} Doc
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PATIENT-CAREGIVER ALLOTMENTS */}
      {activeTab === 'allotments' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '24px', alignItems: 'start' }}>
          {/* Left: Every Patient & Who Is Seeing Them */}
          <div style={{
            backgroundColor: 'white',
            borderRadius: '24px',
            padding: '26px',
            boxShadow: 'var(--shadow-sm)',
            border: '1px solid var(--border-soft)'
          }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 'calc(20px * var(--font-scale))', color: 'var(--primary-purple)', fontWeight: '800' }}>
              🧓 {lang === 'hi' ? 'कौन सा रोगी किस देखभालकर्ता के पास है' : 'Patient Care Allotment'}
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-muted)' }}>
              {lang === 'hi'
                ? 'किसी भी रोगी के लिए देखभालकर्ता तुरंत बदलें या नया आवंटन करें।'
                : 'Assign or reassign a caregiver to any patient in real time.'}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {patients.map((patient) => {
                const assignedCg = getCaregiverForPatient(patient.id, users);
                return (
                  <div
                    key={patient.id}
                    style={{
                      padding: '18px',
                      borderRadius: '18px',
                      backgroundColor: assignedCg ? '#FAFAFA' : '#FFF5F5',
                      border: assignedCg ? '2px solid #E5E7EB' : '2px solid #FCA5A5',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
                      <div>
                        <span style={{ fontSize: 'calc(12px * var(--font-scale))', fontWeight: '800', color: 'var(--primary-purple)' }}>
                          {patient.id} • {patient.city || 'North India'} ({patient.age || 72}y)
                        </span>
                        <div style={{ fontSize: 'calc(17px * var(--font-scale))', fontWeight: '800', color: 'var(--text-dark)' }}>
                          {patient.name}
                        </div>
                        <div style={{ fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)' }}>
                          {patient.condition || 'Cognitive Care'}
                        </div>
                      </div>

                      <span style={{
                        padding: '5px 12px',
                        borderRadius: '999px',
                        fontSize: 'calc(12px * var(--font-scale))',
                        fontWeight: '800',
                        backgroundColor: assignedCg ? 'var(--success-green-light)' : 'var(--alert-red-soft)',
                        color: assignedCg ? 'var(--success-green)' : 'var(--alert-red)'
                      }}>
                        {assignedCg ? `✓ ${assignedCg.name.split('(')[0].trim()}` : `⚠️ ${t.adminUnassignedLabel}`}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <label style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', color: '#0369A1' }}>
                        🩺 {lang === 'hi' ? 'डॉक्टर नियुक्त करें:' : 'Appoint Doctor:'}
                      </label>
                      <select
                        value={patient.consultingDoctorId || ''}
                        onChange={(e) => handleAssignDoctor(patient.id, e.target.value)}
                        style={{
                          flex: 1,
                          minWidth: '200px',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          border: '2px solid #7DD3FC',
                          fontSize: 'calc(14px * var(--font-scale))',
                          fontWeight: '600',
                          backgroundColor: 'white',
                          cursor: 'pointer'
                        }}
                      >
                        <option value="">-- {lang === 'hi' ? 'कोई डॉक्टर नियुक्त नहीं' : 'No Doctor Appointed'} --</option>
                        {doctors.map((doc) => (
                          <option key={doc.id} value={doc.id} disabled={doc.status !== 'active'}>
                            {doc.id} — {doc.name} {doc.status !== 'active' ? `(${doc.status})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)' }}>
                      🤝 <strong>{lang === 'hi' ? 'देखभालकर्ता (डॉक्टर द्वारा नियुक्त):' : 'Caregiver (appointed by Doctor):'}</strong>{' '}
                      {assignedCg ? `${assignedCg.name} (${assignedCg.id})` : (lang === 'hi' ? 'अभी डॉक्टर द्वारा नियुक्त नहीं' : 'Not yet appointed by Doctor')}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Caregiver Workload & Assigned Patients */}
          <div style={{
            backgroundColor: 'white',
            borderRadius: '24px',
            padding: '26px',
            boxShadow: 'var(--shadow-sm)',
            border: '1px solid var(--border-soft)'
          }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 'calc(20px * var(--font-scale))', color: 'var(--primary-purple)', fontWeight: '800' }}>
              🤝 {t.adminCaregiverWorkload}
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-muted)' }}>
              {lang === 'hi'
                ? 'प्रत्येक देखभालकर्ता के पास कितने रोगी हैं और किसे देखना है।'
                : 'Live caseload distribution across all registered caregivers.'}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {caregivers.map((cg) => {
                const assignedList = (cg.assignedPatientIds || [])
                  .map((pid) => patients.find((p) => p.id === pid))
                  .filter(Boolean);
                const loadPercent = Math.min(100, assignedList.length * 33);

                return (
                  <div
                    key={cg.id}
                    style={{
                      padding: '18px',
                      borderRadius: '18px',
                      backgroundColor: '#F8FAFC',
                      border: '2px solid #E2E8F0'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px' }}>
                      <div>
                        <span style={{ fontSize: 'calc(12px * var(--font-scale))', fontWeight: '800', color: 'var(--success-green)' }}>
                          {cg.id} • {cg.specialty || 'Caregiver'}
                        </span>
                        <div style={{ fontSize: 'calc(17px * var(--font-scale))', fontWeight: '800', color: 'var(--text-dark)' }}>
                          {cg.name}
                        </div>
                      </div>
                      <span className="tag-badge" style={{ backgroundColor: '#EDE9FE', color: 'var(--primary-purple)' }}>
                        {assignedList.length} {t.adminPatientsAssignedCount}
                      </span>
                    </div>

                    {/* Workload Bar */}
                    <div style={{ height: '8px', backgroundColor: '#E2E8F0', borderRadius: '999px', overflow: 'hidden', marginBottom: '12px' }}>
                      <div style={{
                        width: `${loadPercent}%`,
                        height: '100%',
                        backgroundColor: assignedList.length >= 3 ? '#E89C19' : 'var(--success-green)',
                        transition: 'width 0.3s'
                      }} />
                    </div>

                    {/* Assigned Patient Chips */}
                    {assignedList.length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {assignedList.map((pt) => (
                          <div
                            key={pt.id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '8px',
                              backgroundColor: 'white',
                              border: '1px solid #CBD5E1',
                              borderRadius: '999px',
                              padding: '5px 12px',
                              fontSize: 'calc(13px * var(--font-scale))',
                              fontWeight: '600'
                            }}
                          >
                            <span>🧓 {pt.id}: {pt.name.split('(')[0].trim()}</span>
                            <button
                              type="button"
                              onClick={() => handleAssignCaregiver(pt.id, '')}
                              title="Unassign"
                              style={{
                                border: 'none',
                                background: 'none',
                                color: 'var(--alert-red)',
                                fontWeight: '800',
                                cursor: 'pointer',
                                padding: 0
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        {lang === 'hi' ? 'अभी कोई रोगी आवंटित नहीं है।' : 'No patients allotted yet.'}
                      </div>
                    )}

                    {/* Quick Allot Unassigned Patient */}
                    {unassignedPatients.length > 0 && cg.status === 'active' && (
                      <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {unassignedPatients.map((up) => (
                          <button
                            key={up.id}
                            type="button"
                            onClick={() => handleAssignCaregiver(up.id, cg.id)}
                            style={{
                              backgroundColor: 'var(--accent-gold-soft)',
                              border: '1px solid var(--accent-gold)',
                              color: '#92400E',
                              borderRadius: '10px',
                              padding: '6px 12px',
                              fontSize: 'calc(12px * var(--font-scale))',
                              fontWeight: '800',
                              cursor: 'pointer'
                            }}
                          >
                            + {lang === 'hi' ? `आवंटित करें: ${up.id}` : `Allot ${up.id}`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GUIDANCE & CARE DIRECTIVES */}
      {activeTab === 'guidance' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px', alignItems: 'start' }}>
          {/* Issue Guidance Form */}
          <div style={{
            backgroundColor: 'white',
            borderRadius: '24px',
            padding: '28px',
            boxShadow: 'var(--shadow-sm)',
            border: '2px solid var(--primary-purple-light)'
          }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 'calc(20px * var(--font-scale))', color: 'var(--primary-purple)', fontWeight: '800' }}>
              🩺 {t.adminIssueGuidance}
            </h3>

            <form onSubmit={handlePublishGuidance} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={labelStyle}>{t.adminGuidanceTarget}</label>
                <select
                  value={guidanceForm.patientId}
                  onChange={(e) => setGuidanceForm({ ...guidanceForm, patientId: e.target.value })}
                  style={fieldStyle}
                >
                  {patients.map((p) => {
                    const cg = getCaregiverForPatient(p.id, users);
                    return (
                      <option key={p.id} value={p.id}>
                        {p.id} — {p.name} {cg ? `(Caregiver: ${cg.id})` : '(Unassigned)'}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>{t.adminGuidanceFocus}</label>
                  <select
                    value={guidanceForm.focusArea}
                    onChange={(e) => setGuidanceForm({ ...guidanceForm, focusArea: e.target.value })}
                    style={fieldStyle}
                  >
                    <option value="cognitive">{lang === 'hi' ? 'संज्ञानात्मक अभ्यास' : 'Cognitive Therapy'}</option>
                    <option value="medication">{lang === 'hi' ? 'दवा व जल-पान' : 'Medication & Hydration'}</option>
                    <option value="sundowning">{lang === 'hi' ? 'संध्याकाल शांत देखभाल' : 'Sundowning / Mood'}</option>
                    <option value="safety">{lang === 'hi' ? 'सुरक्षा व जीपीएस' : 'Safety & Geofence'}</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>{t.adminGuidancePriority}</label>
                  <select
                    value={guidanceForm.priority}
                    onChange={(e) => setGuidanceForm({ ...guidanceForm, priority: e.target.value })}
                    style={fieldStyle}
                  >
                    <option value="routine">{lang === 'hi' ? 'सामान्य' : 'Routine'}</option>
                    <option value="important">{lang === 'hi' ? 'महत्वपूर्ण' : 'Important'}</option>
                    <option value="urgent">{lang === 'hi' ? 'अत्यावश्यक' : 'Urgent'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={labelStyle}>{t.adminGuidanceModule}</label>
                <select
                  value={guidanceForm.recommendedModule}
                  onChange={(e) => setGuidanceForm({ ...guidanceForm, recommendedModule: e.target.value })}
                  style={fieldStyle}
                >
                  <option value="Smriti Mel (Round 3)">🧩 Smriti Mel (3D Tile Match)</option>
                  <option value="Tasveer Pehchano">📸 Tasveer Pehchano (Family Vault)</option>
                  <option value="Din-Charya Routine Sequencer">🌅 Din-Charya (Routine Sequencer)</option>
                  <option value="Hydration + Evening Pill Check">💊 Meds + Jal-Paan Focus</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>{t.adminGuidanceNote}</label>
                <textarea
                  required
                  rows={4}
                  value={guidanceForm.note}
                  onChange={(e) => setGuidanceForm({ ...guidanceForm, note: e.target.value })}
                  placeholder={lang === 'hi'
                    ? 'उदा. शाम 5 बजे से पहले परिवार की तस्वीरों वाला अभ्यास करवाएं और 8 गिलास पानी सुनिश्चित करें...'
                    : 'e.g. Guide 10 mins of Tasveer Pehchano before 5 PM and monitor afternoon medication adherence...'}
                  style={{ ...fieldStyle, resize: 'vertical' }}
                />
              </div>

              <button
                type="submit"
                className="elder-btn"
                style={{
                  backgroundColor: 'var(--accent-gold)',
                  color: 'var(--text-dark)',
                  width: '100%',
                  fontSize: 'calc(16px * var(--font-scale))'
                }}
              >
                📤 {t.adminGuidanceSubmit}
              </button>
            </form>
          </div>

          {/* Active Guidance Directives Feed */}
          <div style={{
            backgroundColor: 'white',
            borderRadius: '24px',
            padding: '28px',
            boxShadow: 'var(--shadow-sm)',
            border: '1px solid var(--border-soft)'
          }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 'calc(20px * var(--font-scale))', color: 'var(--primary-purple)', fontWeight: '800' }}>
              📋 {t.adminActiveDirectives}
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {guidanceList.map((g) => {
                const pt = patients.find((p) => p.id === g.patientId);
                const cg = users.find((u) => u.id === g.caregiverId) || getCaregiverForPatient(g.patientId, users);
                const priorityStyle = g.priority === 'urgent'
                  ? { bg: 'var(--alert-red-soft)', fg: 'var(--alert-red)' }
                  : g.priority === 'important'
                    ? { bg: 'var(--accent-gold-soft)', fg: '#B45309' }
                    : { bg: '#EEF2FF', fg: '#4338CA' };

                return (
                  <div
                    key={g.id}
                    style={{
                      padding: '18px',
                      borderRadius: '18px',
                      backgroundColor: '#FAFAFA',
                      border: '1.5px solid #E5E7EB',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span className="tag-badge" style={{ backgroundColor: priorityStyle.bg, color: priorityStyle.fg }}>
                          {g.priority}
                        </span>
                        <span style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '800', color: 'var(--primary-purple)' }}>
                          {g.patientId} {pt ? `(${pt.name.split('(')[0].trim()})` : ''}
                        </span>
                      </div>

                      <span style={{
                        fontSize: 'calc(12px * var(--font-scale))',
                        fontWeight: '800',
                        color: g.status === 'completed' ? 'var(--success-green)' : g.status === 'acknowledged' ? '#0288D1' : '#B45309'
                      }}>
                        ● {g.status.toUpperCase()}
                      </span>
                    </div>

                    <div style={{ fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-dark)', lineHeight: 1.5 }}>
                      {g.note}
                    </div>

                    <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                      <span>🧩 {g.recommendedModule}</span>
                      <span>🤝 {cg ? `${cg.name.split('(')[0].trim()} (${cg.id})` : t.adminUnassignedLabel}</span>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderTop: '1px solid #EEE', paddingTop: '10px' }}>
                      {g.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => handleGuidanceStatus(g.id, 'completed')}
                          style={miniBtnStyle('#E8F5E9', '#2E7D32')}
                        >
                          ✓ {t.cgMarkDone}
                        </button>
                      )}
                      {g.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleGuidanceStatus(g.id, 'acknowledged')}
                          style={miniBtnStyle('#E1F5FE', '#0288D1')}
                        >
                          {t.cgAcknowledge}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveGuidance(g.id)}
                        style={miniBtnStyle('#FFEBEE', '#D32F2F')}
                      >
                        🗑️ {t.adminDeleteUser}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MANAGE IDS & ACCOUNTS */}
      {activeTab === 'directory' && (
        <div style={{
          backgroundColor: 'white',
          borderRadius: '24px',
          padding: '28px',
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-soft)'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '20px'
          }}>
            <h3 style={{ margin: 0, fontSize: 'calc(20px * var(--font-scale))', color: 'var(--primary-purple)', fontWeight: '800' }}>
              🪪 {t.adminDirectoryTitle}
            </h3>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={lang === 'hi' ? 'ID या नाम खोजें...' : 'Search ID, name or email...'}
                style={{
                  padding: '8px 14px',
                  borderRadius: '999px',
                  border: '1.5px solid #CBD5E1',
                  fontSize: 'calc(13px * var(--font-scale))',
                  outline: 'none'
                }}
              />

              {[
                { key: 'all', label: t.adminFilterAll },
                { key: 'patient', label: t.authRolePatient },
                { key: 'completed', label: lang === 'hi' ? `✅ पूर्ण (${completedPatientsCount})` : `✅ Completed (${completedPatientsCount})` },
                { key: 'caregiver', label: t.authRoleCaregiver },
                { key: 'doctor', label: t.authRoleDoctor },
                { key: 'admin', label: t.authRoleAdmin }
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => {
                    sound.playCardFlip();
                    setRoleFilter(tab.key);
                  }}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '999px',
                    border: roleFilter === tab.key ? 'none' : '1px solid #CBD5E1',
                    backgroundColor: roleFilter === tab.key ? 'var(--primary-purple)' : 'white',
                    color: roleFilter === tab.key ? 'white' : 'var(--text-dark)',
                    fontSize: 'calc(13px * var(--font-scale))',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 'calc(14px * var(--font-scale))' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #E2E8F0', color: 'var(--text-muted)' }}>
                  <th style={thStyle}>ID</th>
                  <th style={thStyle}>{lang === 'hi' ? 'नाम' : 'Name'}</th>
                  <th style={thStyle}>{lang === 'hi' ? 'भूमिका' : 'Role'}</th>
                  <th style={thStyle}>{lang === 'hi' ? 'ईमेल' : 'Email'}</th>
                  <th style={thStyle}>{lang === 'hi' ? 'आवंटन / विवरण' : 'Allotment / Info'}</th>
                  <th style={thStyle}>{lang === 'hi' ? 'स्थिति' : 'Status'}</th>
                  <th style={thStyle}>{lang === 'hi' ? 'कार्रवाई' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const meta = ROLE_META[u.role] || ROLE_META.patient;
                  const isSelf = currentUser && currentUser.id === u.id;
                  const isPending = u.status === 'pending_approval';
                  const isActive = u.status === 'active';
                  const canManageRow = isSuperAdmin || (u.role !== 'admin' && !u.isSuperAdmin);
                  const seenBy = u.role === 'patient' ? getCaregiverForPatient(u.id, users) : null;

                  return (
                    <tr key={u.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ ...tdStyle, fontWeight: '800', color: 'var(--primary-purple)' }}>
                        {u.id} {u.isSuperAdmin && <span style={{ color: '#B45309', fontSize: 'calc(11px * var(--font-scale))' }}>👑 SUPER</span>}
                      </td>
                      <td style={{ ...tdStyle, fontWeight: '600' }}>{u.name}</td>
                      <td style={tdStyle}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          backgroundColor: '#F3F0F9',
                          color: 'var(--primary-purple)',
                          fontWeight: '700',
                          fontSize: 'calc(12px * var(--font-scale))'
                        }}>
                          {meta.icon} {lang === 'hi' ? meta.labelHi : meta.labelEn}
                        </span>
                      </td>
                      <td style={{ ...tdStyle, color: 'var(--text-muted)' }}>{u.email}</td>
                      <td style={{ ...tdStyle, color: 'var(--text-muted)' }}>
                        {u.role === 'patient'
                          ? (seenBy ? `Seen by ${seenBy.id}` : t.adminUnassignedLabel)
                          : u.role === 'caregiver'
                            ? ((u.assignedPatientIds || []).length > 0 ? `Caring for: ${(u.assignedPatientIds || []).join(', ')}` : 'No patients')
                            : (u.department || u.createdAt)}
                      </td>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <span style={{
                            color: isPending ? '#B45309' : isActive ? 'var(--success-green)' : 'var(--alert-red)',
                            fontWeight: '800',
                            fontSize: 'calc(13px * var(--font-scale))'
                          }}>
                            {isPending
                              ? (lang === 'hi' ? '⏳ पुष्टि प्रतीक्षित' : '⏳ Pending Approval')
                              : isActive ? `● ${t.adminActiveLabel}` : `● ${t.adminSuspendedLabel}`}
                          </span>
                          {u.role === 'patient' && u.treatmentCompleted && (
                            <span
                              title={u.treatmentCompletedAt ? `Completed on ${u.treatmentCompletedAt}` : 'Treatment Completed'}
                              style={{
                                display: 'inline-block',
                                width: 'fit-content',
                                padding: '2px 8px',
                                borderRadius: '999px',
                                backgroundColor: '#DCFCE7',
                                color: '#166534',
                                fontWeight: '800',
                                fontSize: 'calc(11px * var(--font-scale))'
                              }}
                            >
                              ✅ {lang === 'hi' ? 'उपचार पूर्ण' : 'Completed'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          {u.role === 'patient' && (
                            <button
                              type="button"
                              onClick={() => handleToggleTreatmentCompleted(u.id)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '8px',
                                border: u.treatmentCompleted ? '1px solid #86EFAC' : '1px solid #16A34A',
                                backgroundColor: u.treatmentCompleted ? '#DCFCE7' : '#F0FDF4',
                                color: '#166534',
                                fontWeight: '700',
                                fontSize: 'calc(12px * var(--font-scale))',
                                cursor: 'pointer'
                              }}
                            >
                              {u.treatmentCompleted
                                ? (lang === 'hi' ? '↩ पुनः सक्रिय करें' : '↩ Reopen')
                                : (lang === 'hi' ? '✅ उपचार पूर्ण' : '✅ Treatment Completed')}
                            </button>
                          )}
                          {onInspectProfile && canManageRow && (!u.isSuperAdmin || isSuperAdmin) && (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playCardFlip();
                                onInspectProfile(u);
                              }}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '8px',
                                border: '1px solid #C4B5FD',
                                backgroundColor: '#F5F2FA',
                                color: 'var(--primary-purple)',
                                fontWeight: '700',
                                fontSize: 'calc(12px * var(--font-scale))',
                                cursor: 'pointer'
                              }}
                            >
                              🪪 {isSuperAdmin ? 'Edit All' : 'Profile'}
                            </button>
                          )}
                          {isSuperAdmin && isPending && (
                            <button
                              type="button"
                              onClick={() => handleApprovePending(u.id)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '8px',
                                border: 'none',
                                backgroundColor: '#16A34A',
                                color: 'white',
                                fontWeight: '700',
                                fontSize: 'calc(12px * var(--font-scale))',
                                cursor: 'pointer'
                              }}
                            >
                              ✅ Approve
                            </button>
                          )}
                          {canManageRow && !u.isSuperAdmin && !isPending && (
                            <button
                              disabled={isSelf}
                              onClick={() => handleToggleStatus(u.id)}
                              style={{
                                padding: '6px 12px',
                                borderRadius: '8px',
                                border: '1px solid #CBD5E1',
                                backgroundColor: isSelf ? '#F1F5F9' : 'white',
                                color: isSelf ? '#94A3B8' : 'var(--text-dark)',
                                fontWeight: '700',
                                fontSize: 'calc(12px * var(--font-scale))',
                                cursor: isSelf ? 'not-allowed' : 'pointer'
                              }}
                            >
                              {isActive ? t.adminSuspend : t.adminActivate}
                            </button>
                          )}
                          {!isSelf && !u.isSuperAdmin && canManageRow && (
                            <button
                              onClick={() => handleDeleteUser(u.id)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '8px',
                                border: '1px solid #FECACA',
                                backgroundColor: '#FEF2F2',
                                color: '#DC2626',
                                fontWeight: '700',
                                fontSize: 'calc(12px * var(--font-scale))',
                                cursor: 'pointer'
                              }}
                            >
                              {t.adminDeleteUser}
                            </button>
                          )}
                          {(u.isSuperAdmin || !canManageRow) && !isSuperAdmin && (
                            <span style={{ fontSize: 'calc(12px * var(--font-scale))', fontWeight: '800', color: '#B45309' }}>
                              🔒 {u.isSuperAdmin ? 'Protected Owner' : 'Super Admin Only'}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE NEW ROLE ID MODAL */}
      {showCreateModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '24px',
            maxWidth: '520px',
            width: '100%',
            padding: '30px',
            border: '3px solid var(--primary-purple)',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <h3 style={{ margin: 0, color: 'var(--primary-purple)', fontSize: 'calc(22px * var(--font-scale))' }}>
                {t.adminCreateUserBtn}
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                style={{ border: 'none', background: 'none', fontSize: 'calc(22px * var(--font-scale))', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUserSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={labelStyle}>{t.authSelectRole}</label>
                <select
                  value={newUserForm.role}
                  onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                  style={fieldStyle}
                >
                  <option value="patient">{t.authRolePatient}</option>
                  <option value="caregiver">{t.authRoleCaregiver}</option>
                  <option value="doctor">{t.authRoleDoctor}</option>
                  {isSuperAdmin && <option value="admin">{t.authRoleAdmin}</option>}
                </select>
              </div>

              <div>
                <label style={labelStyle}>{t.authNameLabel}</label>
                <input
                  type="text"
                  required
                  value={newUserForm.name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                  style={fieldStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>{t.authEmailLabel}</label>
                <input
                  type="email"
                  required
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  style={fieldStyle}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>ID ({generateNextId(newUserForm.role, users)})</label>
                  <input
                    type="text"
                    value={newUserForm.customId}
                    onChange={(e) => setNewUserForm({ ...newUserForm, customId: e.target.value })}
                    placeholder={generateNextId(newUserForm.role, users)}
                    style={fieldStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>{t.authPasswordLabel}</label>
                  <input
                    type="password"
                    required
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    placeholder="min 6 chars"
                    style={fieldStyle}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>Age</label>
                  <input type="number" value={newUserForm.age} onChange={(e) => setNewUserForm({ ...newUserForm, age: e.target.value })} style={fieldStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Blood Group</label>
                  <select value={newUserForm.bloodGroup} onChange={(e) => setNewUserForm({ ...newUserForm, bloodGroup: e.target.value })} style={fieldStyle}>
                    {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>Occupation</label>
                  <input type="text" value={newUserForm.occupation} onChange={(e) => setNewUserForm({ ...newUserForm, occupation: e.target.value })} style={fieldStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Contact Phone</label>
                  <input type="text" value={newUserForm.phone} onChange={(e) => setNewUserForm({ ...newUserForm, phone: e.target.value })} style={fieldStyle} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>Emergency Contact Name</label>
                  <input type="text" value={newUserForm.emergencyContactName} onChange={(e) => setNewUserForm({ ...newUserForm, emergencyContactName: e.target.value })} style={fieldStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Emergency Phone</label>
                  <input type="text" value={newUserForm.emergencyContactPhone} onChange={(e) => setNewUserForm({ ...newUserForm, emergencyContactPhone: e.target.value })} style={fieldStyle} />
                </div>
              </div>

              {newUserForm.role === 'patient' && (
                <div>
                  <label style={labelStyle}>City</label>
                  <input
                    type="text"
                    value={newUserForm.city}
                    onChange={(e) => setNewUserForm({ ...newUserForm, city: e.target.value })}
                    style={fieldStyle}
                  />
                </div>
              )}

              {newUserForm.role === 'doctor' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={labelStyle}>MCI / NMC Reg No.</label>
                    <input type="text" value={newUserForm.licenseNo} onChange={(e) => setNewUserForm({ ...newUserForm, licenseNo: e.target.value })} style={fieldStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Consultation Fee (₹)</label>
                    <input type="number" value={newUserForm.consultationFee} onChange={(e) => setNewUserForm({ ...newUserForm, consultationFee: e.target.value })} style={fieldStyle} />
                  </div>
                </div>
              )}

              {newUserForm.role === 'caregiver' && (
                <div>
                  <label style={labelStyle}>{t.authLinkedPatientLabel} (Optional)</label>
                  <select
                    value={newUserForm.linkedPatientId}
                    onChange={(e) => setNewUserForm({ ...newUserForm, linkedPatientId: e.target.value })}
                    style={fieldStyle}
                  >
                    <option value="">-- Assign Later --</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>{p.id} — {p.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {newUserForm.role === 'admin' && !isSuperAdmin && (
                <div style={{ backgroundColor: '#FFFBEB', border: '1.5px solid #F59E0B', borderRadius: '12px', padding: '12px' }}>
                  <label style={{ ...labelStyle, color: '#92400E' }}>🛡️ Admin Permission Code *</label>
                  <input
                    type="password"
                    required
                    value={newUserForm.adminCode}
                    onChange={(e) => setNewUserForm({ ...newUserForm, adminCode: e.target.value })}
                    placeholder="Super Admin code required"
                    style={fieldStyle}
                  />
                </div>
              )}

              {createError && (
                <div style={{ color: 'var(--alert-red)', fontWeight: '700', fontSize: 'calc(13px * var(--font-scale))' }}>
                  ⚠️ {createError}
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="elder-btn"
                  style={{ flex: 1, backgroundColor: '#F1F5F9', color: 'var(--text-dark)', fontSize: 'calc(15px * var(--font-scale))' }}
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="elder-btn"
                  style={{ flex: 1, backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontSize: 'calc(15px * var(--font-scale))' }}
                >
                  {t.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* SUPER ADMIN MAIL VERIFICATION & PASSWORD MODAL */}
      {showSecurityModal && isSuperAdmin && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 10, 32, 0.72)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px',
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '24px',
            maxWidth: '480px',
            width: '100%',
            padding: '28px',
            border: '3px solid #E89C19',
            boxShadow: '0 24px 60px rgba(0,0,0,0.4)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, color: 'var(--primary-purple)', fontSize: 'calc(20px * var(--font-scale))' }}>
                👑 {lang === 'hi' ? 'Divya H K — ईमेल सत्यापन व पासवर्ड' : 'Divya H K — Mail Verify & Password'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  clearPendingOtp();
                  setShowSecurityModal(false);
                }}
                style={{ border: 'none', background: 'none', fontSize: 'calc(22px * var(--font-scale))', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {secStep === 'form' ? (
              <form onSubmit={handleSendSuperAdminOtp} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <p style={{ margin: 0, fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)' }}>
                  {lang === 'hi'
                    ? 'अपना ईमेल सत्यापित करके नया पासवर्ड बनाने के लिए अपनी Gmail / Mail ID दर्ज करें।'
                    : 'Enter your Mail ID (Gmail) to receive a 6-digit verification code and set your Super Admin password.'}
                </p>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? 'ईमेल आईडी (Gmail) *' : 'Mail ID (Gmail) *'}</label>
                  <input
                    type="email"
                    required
                    value={secEmail}
                    onChange={(e) => setSecEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    style={fieldStyle}
                  />
                </div>
                {secError && <div style={{ color: 'var(--alert-red)', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700' }}>⚠️ {secError}</div>}
                <button
                  type="submit"
                  disabled={secSending}
                  className="elder-btn"
                  style={{ backgroundColor: '#4A2882', color: 'white', fontSize: 'calc(15px * var(--font-scale))', minHeight: '44px' }}
                >
                  {secSending
                    ? (lang === 'hi' ? 'कोड भेजा जा रहा है...' : 'Sending Code...')
                    : (lang === 'hi' ? 'Gmail पर सत्यापन कोड भेजें ➡️' : 'Send Mail Verification Code ➡️')}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSaveSuperAdminSecurity} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ backgroundColor: '#F5F2FA', borderRadius: '12px', padding: '12px', fontSize: 'calc(13px * var(--font-scale))' }}>
                  {lang === 'hi'
                    ? `${secEmail} पर 6-अंकों का सत्यापन कोड भेजा गया है। कृपया अपना Gmail इनबॉक्स जांचें।`
                    : `A 6-digit verification code has been sent to ${secEmail}. Please check your Gmail inbox.`}
                </div>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? '6-अंकों का OTP कोड *' : '6-Digit Mail Verification Code *'}</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={secOtp}
                    onChange={(e) => setSecOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    style={{ ...fieldStyle, textAlign: 'center', fontSize: 'calc(20px * var(--font-scale))', fontWeight: '800', letterSpacing: '6px' }}
                  />
                </div>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? 'नया पासवर्ड *' : 'Create / New Password *'}</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={secPassword}
                    onChange={(e) => setSecPassword(e.target.value)}
                    placeholder="min 6 characters"
                    style={fieldStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>{lang === 'hi' ? 'पासवर्ड की पुष्टि करें *' : 'Confirm Password *'}</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={secConfirm}
                    onChange={(e) => setSecConfirm(e.target.value)}
                    placeholder="re-enter password"
                    style={fieldStyle}
                  />
                </div>
                {secNotice && (
                  <div style={{ backgroundColor: '#DCFCE7', color: '#166534', border: '1px solid #86EFAC', borderRadius: '10px', padding: '8px 12px', fontSize: 'calc(12px * var(--font-scale))', fontWeight: '700' }}>
                    {secNotice}
                  </div>
                )}
                {secError && (
                  <div style={{ color: 'var(--alert-red)', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <span>⚠️ {secError}</span>
                    <button
                      type="button"
                      disabled={secSending}
                      onClick={() => handleSendSuperAdminOtp(null, true)}
                      style={{
                        backgroundColor: 'white',
                        color: '#B45309',
                        border: '1.5px solid #F59E0B',
                        borderRadius: '8px',
                        padding: '4px 10px',
                        fontSize: 'calc(12px * var(--font-scale))',
                        fontWeight: '800',
                        cursor: 'pointer'
                      }}
                    >
                      🔄 {secSending ? (lang === 'hi' ? 'भेज रहे हैं...' : 'Sending...') : (lang === 'hi' ? 'कोड पुनः भेजें' : 'Resend Code')}
                    </button>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    disabled={secSending}
                    onClick={() => handleSendSuperAdminOtp(null, true)}
                    style={{ background: 'none', border: 'none', color: '#B45309', fontWeight: '800', fontSize: 'calc(12px * var(--font-scale))', cursor: 'pointer' }}
                  >
                    🔄 {secSending ? (lang === 'hi' ? 'भेजा जा रहा है...' : 'Resending...') : (lang === 'hi' ? 'कोड पुनः भेजें' : 'Resend Verification Code')}
                  </button>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setSecStep('form')}
                    className="elder-btn"
                    style={{ flex: 1, backgroundColor: '#F1F5F9', color: 'var(--text-dark)', fontSize: 'calc(14px * var(--font-scale))', minHeight: '42px' }}
                  >
                    ◀ Back
                  </button>
                  <button
                    type="submit"
                    className="elder-btn"
                    style={{ flex: 1.5, backgroundColor: '#E89C19', color: '#170E2E', fontSize: 'calc(14px * var(--font-scale))', minHeight: '42px' }}
                  >
                    ✓ {lang === 'hi' ? 'सत्यापित करें व सेव करें' : 'Verify & Save Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* DEDICATED PAGE: MANAGE DOCTORS, PATIENTS & CAREGIVER TEAMS */}
      {activeTab === 'teams' && (
        <div style={{
          backgroundColor: 'white',
          borderRadius: '24px',
          padding: '28px',
          boxShadow: 'var(--shadow-sm)',
          border: '2px solid #BAE6FD',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <span className="tag-badge" style={{ backgroundColor: '#E0F2FE', color: '#0369A1', marginBottom: '6px' }}>
                🏥 {isSuperAdmin ? 'Super Admin Full Team Control' : 'Admin Doctor & Team Control'}
              </span>
              <h3 style={{ margin: '4px 0 0', fontSize: 'calc(22px * var(--font-scale))', color: 'var(--primary-purple)', fontWeight: '800' }}>
                {lang === 'hi' ? 'डॉक्टर–रोगी एवं डॉक्टर–देखभालकर्ता टीम प्रबंधन' : 'Doctor ↔ Patient & Caregiver Team Management'}
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-muted)' }}>
                {lang === 'hi'
                  ? 'रोगी को डॉक्टर नियुक्त करें और प्रत्येक डॉक्टर को उनकी सहायक देखभालकर्ता टीम आवंटित करें। देखभालकर्ता बदलने पर नई देखभालकर्ता को पिछली सभी रिपोर्ट स्वतः मिल जाती हैं।'
                  : 'Assign Doctors to Patients and Caregivers (assistants) under each Doctor. Reassigning a caregiver automatically carries over all previous patient reports, history & photos.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playCardFlip();
                setActiveTab('overview');
              }}
              className="elder-btn"
              style={{ backgroundColor: '#F1F5F9', color: 'var(--text-dark)', fontSize: 'calc(14px * var(--font-scale))', minHeight: '42px' }}
            >
              ◀ {lang === 'hi' ? 'डैशबोर्ड पर लौटें' : 'Back to Overview'}
            </button>
          </div>

          {/* Section 1: Assign Caregivers under Doctors */}
          <div style={{ backgroundColor: '#F8FAFC', borderRadius: '18px', padding: '20px', border: '1.5px solid #E2E8F0' }}>
            <h4 style={{ margin: '0 0 12px', color: '#0369A1', fontSize: 'calc(17px * var(--font-scale))' }}>
              🤝 {lang === 'hi' ? '1. डॉक्टर की टीम में देखभालकर्ता नियुक्त करें' : '1. Assign Caregivers Under Doctors'}
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
              {caregivers.map((cg) => (
                <div key={cg.id} style={{ backgroundColor: 'white', padding: '14px', borderRadius: '14px', border: '1.5px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div>
                    <strong style={{ color: 'var(--primary-purple)' }}>{cg.name}</strong>{' '}
                    <span style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)' }}>({cg.id})</span>
                  </div>
                  <select
                    value={cg.supervisingDoctorId || ''}
                    onChange={(e) => handleAssignCaregiverToDoctor(cg.id, e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '10px', border: '1.5px solid #7DD3FC', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '600', backgroundColor: 'white' }}
                  >
                    <option value="">-- {lang === 'hi' ? 'कोई डॉक्टर नहीं' : 'Unassigned to Doctor'} --</option>
                    {doctors.map((doc) => (
                      <option key={doc.id} value={doc.id} disabled={doc.status !== 'active'}>
                        {doc.id} — {doc.name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Assign Doctors to Patients (Super Admin can also edit Caregiver directly) */}
          <div style={{ backgroundColor: '#FAF5FF', borderRadius: '18px', padding: '20px', border: '1.5px solid #E9D5FF' }}>
            <h4 style={{ margin: '0 0 12px', color: 'var(--primary-purple)', fontSize: 'calc(17px * var(--font-scale))' }}>
              🩺 {lang === 'hi' ? '2. रोगियों को डॉक्टर नियुक्त करें' : '2. Assign Doctors to Patients'}
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '12px' }}>
              {patients.map((pt) => {
                const currentCg = getCaregiverForPatient(pt.id, users);
                return (
                  <div key={pt.id} style={{ backgroundColor: 'white', padding: '14px', borderRadius: '14px', border: '1.5px solid #DDD6FE', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div>
                      <strong style={{ color: 'var(--text-dark)' }}>{pt.name}</strong>{' '}
                      <span style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--primary-purple)', fontWeight: '700' }}>({pt.id})</span>
                    </div>
                    <label style={{ fontSize: 'calc(11px * var(--font-scale))', fontWeight: '700', color: '#0369A1' }}>🩺 Consulting Doctor</label>
                    <select
                      value={pt.consultingDoctorId || ''}
                      onChange={(e) => handleAssignDoctor(pt.id, e.target.value)}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '10px', border: '1.5px solid #7DD3FC', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '600' }}
                    >
                      <option value="">-- Unassigned --</option>
                      {doctors.map((doc) => (
                        <option key={doc.id} value={doc.id} disabled={doc.status !== 'active'}>{doc.id} — {doc.name}</option>
                      ))}
                    </select>
                    {isSuperAdmin ? (
                      <>
                        <label style={{ fontSize: 'calc(11px * var(--font-scale))', fontWeight: '700', color: '#15803D', marginTop: '2px' }}>👑 Super Admin Override — Caregiver</label>
                        <select
                          value={currentCg?.id || ''}
                          onChange={(e) => handleAssignCaregiver(pt.id, e.target.value)}
                          style={{ width: '100%', padding: '8px 10px', borderRadius: '10px', border: '1.5px solid #86EFAC', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '600' }}
                        >
                          <option value="">-- Unassigned --</option>
                          {caregivers.map((c) => (
                            <option key={c.id} value={c.id} disabled={c.status !== 'active'}>{c.id} — {c.name}</option>
                          ))}
                        </select>
                      </>
                    ) : (
                      <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)' }}>
                        🤝 Caregiver (set by Doctor): <strong>{currentCg ? currentCg.name : 'Unassigned'}</strong>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 3: Live Doctor Team Overview Cards */}
          <div>
            <h4 style={{ margin: '0 0 12px', color: 'var(--primary-purple)', fontSize: 'calc(17px * var(--font-scale))' }}>
              📋 {lang === 'hi' ? '3. प्रत्येक डॉक्टर की टीम सारांश' : '3. Doctor Team Overview'}
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
              {doctors.map((doc) => {
                const docPatients = patients.filter((p) => p.consultingDoctorId === doc.id);
                const docCaregivers = caregivers.filter((c) => c.supervisingDoctorId === doc.id);
                return (
                  <div key={doc.id} style={{ backgroundColor: '#F8FAFC', borderRadius: '16px', padding: '18px', border: '2px solid #CBD5E1' }}>
                    <div style={{ fontWeight: '800', fontSize: 'calc(16px * var(--font-scale))', color: '#0369A1' }}>🩺 {doc.name} ({doc.id})</div>
                    <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)', marginBottom: '10px' }}>{doc.specialty || 'Neuro-Geriatrics'}</div>
                    <div style={{ fontSize: 'calc(13px * var(--font-scale))', marginBottom: '6px' }}>
                      <strong>Caregivers ({docCaregivers.length}):</strong>{' '}
                      {docCaregivers.length > 0 ? docCaregivers.map((c) => c.name.split('(')[0].trim()).join(', ') : 'None assigned yet'}
                    </div>
                    <div style={{ fontSize: 'calc(13px * var(--font-scale))' }}>
                      <strong>Patients ({docPatients.length}):</strong>{' '}
                      {docPatients.length > 0 ? docPatients.map((p) => `${p.id}: ${p.name.split('(')[0].trim()}`).join(', ') : 'None appointed yet'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB: SUPER ADMIN DEDICATED APPROVALS PAGE (Admin & Doctor Registrations) */}
      {isSuperAdmin && activeTab === 'approvals' && (
        <div style={{
          backgroundColor: 'white',
          borderRadius: '24px',
          padding: '28px',
          boxShadow: 'var(--shadow-sm)',
          border: '2px solid #FDE68A',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px'
        }}>
          <div>
            <span className="tag-badge" style={{ backgroundColor: '#FEF3C7', color: '#92400E', marginBottom: '6px' }}>
              👑 {lang === 'hi' ? 'केवल सुपर एडमिन नियंत्रण पृष्ठ' : 'Super Admin Only • Role Confirmation'}
            </span>
            <h3 style={{ margin: '4px 0 0', fontSize: 'calc(21px * var(--font-scale))', color: 'var(--primary-purple)' }}>
              ⏳ {lang === 'hi' ? 'लंबित एडमिन और डॉक्टर आवेदन' : 'Pending Admin & Doctor Approvals'}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-muted)' }}>
              {lang === 'hi'
                ? 'नए एडमिन और डॉक्टर पंजीकरण आपकी पुष्टि तक लॉगिन नहीं कर सकते। यहाँ से स्वीकृति या अस्वीकृति दें।'
                : 'New Admin and Doctor accounts cannot sign in until you approve them here.'}
            </p>
          </div>

          {pendingApprovals.length === 0 ? (
            <div style={{ backgroundColor: '#F0FDF4', border: '1.5px dashed #86EFAC', borderRadius: '16px', padding: '26px', textAlign: 'center', color: '#166534', fontWeight: '700' }}>
              ✅ {lang === 'hi' ? 'अभी कोई लंबित एडमिन या डॉक्टर आवेदन नहीं है।' : 'No pending Admin or Doctor approval requests right now.'}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '16px' }}>
              {pendingApprovals.map((applicant) => {
                const meta = ROLE_META[applicant.role] || ROLE_META.doctor;
                return (
                  <div
                    key={applicant.id}
                    style={{
                      backgroundColor: '#FFFBEB',
                      border: '2px solid #FCD34D',
                      borderRadius: '18px',
                      padding: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '12px'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
                        <span className="tag-badge" style={{ backgroundColor: '#4A2882', color: 'white' }}>
                          {meta.icon} {lang === 'hi' ? meta.labelHi : meta.labelEn}
                        </span>
                        <span style={{ fontSize: 'calc(12px * var(--font-scale))', fontWeight: '800', color: '#92400E' }}>
                          {applicant.id} • {applicant.createdAt}
                        </span>
                      </div>
                      <h4 style={{ margin: '0 0 6px', fontSize: 'calc(18px * var(--font-scale))', color: 'var(--text-dark)' }}>{applicant.name}</h4>
                      <div style={{ fontSize: 'calc(13px * var(--font-scale))', lineHeight: 1.7, color: '#334155' }}>
                        <div><strong>Email:</strong> {applicant.email}</div>
                        <div><strong>Phone:</strong> {applicant.phone || '—'} • <strong>Age:</strong> {applicant.age || '—'} • <strong>Blood:</strong> {applicant.bloodGroup || '—'}</div>
                        <div><strong>Occupation / Dept:</strong> {applicant.occupation || applicant.department || applicant.specialty || '—'}</div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => handleApprovePending(applicant.id)}
                        className="elder-btn"
                        style={{ flex: 1, backgroundColor: '#16A34A', color: 'white', fontSize: 'calc(13px * var(--font-scale))', minHeight: '40px' }}
                      >
                        ✅ {lang === 'hi' ? 'स्वीकृति दें' : 'Approve & Grant Access'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRejectPending(applicant.id)}
                        className="elder-btn"
                        style={{ backgroundColor: '#FEF2F2', color: '#DC2626', border: '1.5px solid #FCA5A5', fontSize: 'calc(13px * var(--font-scale))', minHeight: '40px' }}
                      >
                        ✕ {lang === 'hi' ? 'अस्वीकार' : 'Reject'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: SUPER ADMIN READ-ONLY PATIENT PROGRESS REPORTS */}
      {isSuperAdmin && activeTab === 'reports' && (
        <div style={{
          backgroundColor: 'white',
          borderRadius: '24px',
          padding: '28px',
          boxShadow: 'var(--shadow-sm)',
          border: '2px solid #DDD6FE',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px'
        }}>
          <div>
            <span className="tag-badge" style={{ backgroundColor: '#FEF3C7', color: '#92400E', marginBottom: '6px' }}>
              👑 {lang === 'hi' ? 'केवल सुपर एडमिन दृश्य (सिर्फ़ पढ़ने हेतु)' : 'Super Admin Only • Read-Only Reports'}
            </span>
            <h3 style={{ margin: '4px 0 0', fontSize: 'calc(21px * var(--font-scale))', color: 'var(--primary-purple)' }}>
              📋 {lang === 'hi' ? 'सभी रोगियों की प्रगति रिपोर्ट एवं आवश्यक विवरण' : 'All Patients Progress Reports & Essential Details'}
            </h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '18px' }}>
            {patients.map((pt) => {
              const prog = getPatientProgress(pt.id, pt.createdAt || null);
              const stats = computePatientOverallStats(prog, pt.createdAt || null);
              const cg = getCaregiverForPatient(pt.id, users);
              const sign = stats.improvementDelta >= 0 ? `+${stats.improvementDelta}` : `${stats.improvementDelta}`;

              return (
                <div
                  key={pt.id}
                  style={{
                    backgroundColor: '#FAFAFA',
                    borderRadius: '18px',
                    padding: '20px',
                    border: '1.5px solid #E2E8F0',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '6px', flexWrap: 'wrap' }}>
                      <span className="tag-badge" style={{ backgroundColor: '#EDE9FE', color: 'var(--primary-purple)' }}>
                        {pt.id} • {pt.age || '—'}y
                      </span>
                      <span className="tag-badge" style={{ backgroundColor: '#FEE2E2', color: '#B91C1C' }}>
                        🩸 {pt.bloodGroup || '—'}
                      </span>
                    </div>
                    <h4 style={{ margin: '0 0 4px', fontSize: 'calc(18px * var(--font-scale))', color: 'var(--text-dark)' }}>{pt.name}</h4>
                    <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)', marginBottom: '10px' }}>
                      {pt.carePlan || 'Smriti Basic'} • {pt.city || 'North India'}
                    </div>
                    <div style={{ fontSize: 'calc(13px * var(--font-scale))', lineHeight: 1.75, backgroundColor: 'white', borderRadius: '12px', padding: '10px 12px', border: '1px solid #E2E8F0' }}>
                      <div>🪔 <strong>Tenure:</strong> {stats.daysWithSmritiCare} {stats.daysWithSmritiCare === 1 ? 'Day' : 'Days'} ({sign}% pts)</div>
                      <div>🧠 <strong>Cognitive Health:</strong> {stats.currentHealth}% (Tier {stats.unlockedLevel}/5)</div>
                      <div>💊 <strong>Meds:</strong> {stats.overallAdherencePercent}% overall • {stats.medicinesCount} listed</div>
                      <div>🏆 <strong>Wins:</strong> {stats.totalGameWins} • 📸 {stats.familyPhotosCount}</div>
                      <div>🤝 <strong>Caregiver:</strong> {cg ? `${cg.name.split('(')[0].trim()} (${cg.id})` : 'Unassigned'}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playCardFlip();
                      setReportPatientId(pt.id);
                    }}
                    className="elder-btn"
                    style={{ width: '100%', backgroundColor: 'var(--primary-purple)', color: 'white', fontSize: 'calc(14px * var(--font-scale))', minHeight: '42px' }}
                  >
                    📄 {lang === 'hi' ? 'पूरी प्रगति रिपोर्ट देखें' : 'View Full Progress Report'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUPER ADMIN READ-ONLY FULL PATIENT PROGRESS REPORT MODAL */}
      {isSuperAdmin && reportPatientId && (() => {
        const pt = patients.find((u) => u.id === reportPatientId);
        if (!pt) return null;
        const prog = getPatientProgress(pt.id, pt.createdAt || null);
        const stats = computePatientOverallStats(prog, pt.createdAt || null);
        const cg = getCaregiverForPatient(pt.id, users);
        return (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '20px' }}>
            <div style={{ backgroundColor: 'white', borderRadius: '24px', maxWidth: '840px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '32px', border: '3px solid var(--primary-purple)', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #EEE', paddingBottom: '12px' }}>
                <div>
                  <span className="tag-badge" style={{ backgroundColor: '#FEF3C7', color: '#92400E', marginBottom: '6px' }}>👑 Super Admin Read-Only Report</span>
                  <h2 style={{ margin: '4px 0 0', color: 'var(--primary-purple)', fontSize: 'calc(22px * var(--font-scale))' }}>{pt.name} ({pt.id})</h2>
                </div>
                <button type="button" className="no-print" onClick={() => setReportPatientId(null)} style={{ background: 'none', border: 'none', fontSize: 'calc(24px * var(--font-scale))', cursor: 'pointer' }}>✕</button>
              </div>
              <div style={{ backgroundColor: '#F8FAFC', borderRadius: '14px', padding: '14px 18px', border: '1px solid #E2E8F0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px', fontSize: 'calc(13px * var(--font-scale))' }}>
                <div><strong>Age / Blood:</strong> {pt.age || '—'} / {pt.bloodGroup || '—'}</div>
                <div><strong>City:</strong> {pt.city || '—'}</div>
                <div><strong>Phone:</strong> {pt.phone || '—'}</div>
                <div><strong>Emergency:</strong> {pt.emergencyContactPhone || '—'}</div>
                <div><strong>Caregiver:</strong> {cg ? `${cg.name} (${cg.id})` : 'Unassigned'}</div>
              </div>
              <TenureImprovementCard stats={stats} lang={lang} patientName={pt.name.split('(')[0].trim()} compact />
              <ProgressTrendChart stats={stats} lang={lang} compact />
              <MedicineListCard patientId={pt.id} medicines={prog.medicines || []} lang={lang} editable={false} compact />
              <div>
                <h4 style={{ margin: '0 0 8px', color: 'var(--primary-purple)' }}>5-Tier Game Progress</h4>
                <ul style={{ margin: 0, paddingLeft: '20px', fontSize: 'calc(13px * var(--font-scale))', lineHeight: 1.7 }}>
                  {GAMES_CATALOG.map((g) => (
                    <li key={g.id}><strong>{g.titleEn}:</strong> {g.id <= stats.unlockedLevel ? `Unlocked • ${prog.winsByGame[g.id] || 0} wins` : 'Locked'}</li>
                  ))}
                </ul>
              </div>
              <div style={{ backgroundColor: '#F8FAFC', border: '2px solid #7DD3FC', borderRadius: '14px', padding: '14px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap', gap: '6px' }}>
                  <h4 style={{ margin: 0, color: '#0369A1', fontSize: 'calc(14px * var(--font-scale))' }}>🩺 Doctor’s Remarks</h4>
                  {prog.doctorRemarks?.updatedAt && (
                    <span style={{ fontSize: 'calc(12px * var(--font-scale))', color: '#64748B' }}>{prog.doctorRemarks.author} • {prog.doctorRemarks.updatedAt}</span>
                  )}
                </div>
                <p style={{ margin: 0, fontSize: 'calc(13px * var(--font-scale))', color: prog.doctorRemarks?.text ? '#1E293B' : '#64748B', fontStyle: prog.doctorRemarks?.text ? 'normal' : 'italic', whiteSpace: 'pre-wrap' }}>
                  {prog.doctorRemarks?.text || 'No doctor remarks added yet.'}
                </p>
              </div>
              <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    sound.playCardFlip();
                    downloadPatientReportPdf({
                      patient: pt,
                      stats,
                      progress: prog,
                      caregiverName: cg ? `${cg.name} (${cg.id})` : 'Unassigned',
                      gamesCatalog: GAMES_CATALOG
                    });
                  }}
                  className="elder-btn"
                  style={{ backgroundColor: 'var(--primary-purple)', color: 'white', fontSize: 'calc(14px * var(--font-scale))', minHeight: '42px' }}
                >
                  ⬇ {lang === 'hi' ? 'PDF डाउनलोड' : 'Download PDF'}
                </button>
                <button type="button" onClick={() => window.print()} className="elder-btn" style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontSize: 'calc(14px * var(--font-scale))', minHeight: '42px' }}>🖨️ {lang === 'hi' ? 'प्रिंट करें' : 'Print Report'}</button>
                <button type="button" onClick={() => setReportPatientId(null)} className="elder-btn" style={{ backgroundColor: '#EEE', color: '#333', fontSize: 'calc(14px * var(--font-scale))', minHeight: '42px' }}>{t.close}</button>
              </div>
            </div>
          </div>
        );
      })()}
      {/* SUPER ADMIN ONLY: CREATE ANOTHER SUPER ADMIN MODAL */}
      {isSuperAdmin && showNewSuperModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 10, 32, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '24px',
            maxWidth: '480px',
            width: '100%',
            padding: '28px',
            border: '3px solid #F59E0B',
            boxShadow: 'var(--shadow-lg)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, color: 'var(--primary-purple)', fontSize: 'calc(20px * var(--font-scale))', fontWeight: '800' }}>
                👑 {lang === 'hi' ? 'नया सुपर एडमिन खाता बनाएं' : 'Create Another Super Admin'}
              </h3>
              <button type="button" onClick={() => setShowNewSuperModal(false)} style={{ background: 'none', border: 'none', fontSize: 'calc(22px * var(--font-scale))', cursor: 'pointer' }}>✕</button>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)' }}>
              {lang === 'hi'
                ? 'केवल वर्तमान सुपर एडमिन (Divya H K) ही नया सुपर एडमिन बना सकता है।'
                : 'Exclusive owner action — creates a full-privilege Super Admin ID directly.'}
            </p>
            <form onSubmit={handleCreateNewSuperAdmin} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <label style={labelStyle}>Full Name *</label>
                <input required type="text" value={newSuperForm.name} onChange={(e) => setNewSuperForm((p) => ({ ...p, name: e.target.value }))} style={fieldStyle} />
              </div>
              <div>
                <label style={labelStyle}>Email Address *</label>
                <input required type="email" value={newSuperForm.email} onChange={(e) => setNewSuperForm((p) => ({ ...p, email: e.target.value }))} style={fieldStyle} />
              </div>
              <div>
                <label style={labelStyle}>Password (min 6 chars) *</label>
                <input required minLength={6} type="password" value={newSuperForm.password} onChange={(e) => setNewSuperForm((p) => ({ ...p, password: e.target.value }))} style={fieldStyle} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>Phone</label>
                  <input type="text" value={newSuperForm.phone} onChange={(e) => setNewSuperForm((p) => ({ ...p, phone: e.target.value }))} style={fieldStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Age</label>
                  <input type="number" value={newSuperForm.age} onChange={(e) => setNewSuperForm((p) => ({ ...p, age: e.target.value }))} style={fieldStyle} />
                </div>
              </div>
              {newSuperError && <div style={{ color: 'var(--alert-red)', fontWeight: '700', fontSize: 'calc(13px * var(--font-scale))' }}>⚠️ {newSuperError}</div>}
              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="button" onClick={() => setShowNewSuperModal(false)} className="elder-btn" style={{ flex: 1, backgroundColor: '#F1F5F9', color: 'var(--text-dark)', fontSize: 'calc(14px * var(--font-scale))' }}>{t.cancel}</button>
                <button type="submit" className="elder-btn" style={{ flex: 1.5, backgroundColor: '#F59E0B', color: '#170E2E', fontSize: 'calc(14px * var(--font-scale))' }}>👑 Create Super Admin</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const kpiCardStyle = (accent) => ({
  backgroundColor: 'white',
  padding: '20px',
  borderRadius: '20px',
  boxShadow: 'var(--shadow-sm)',
  borderTop: `5px solid ${accent}`
});

const kpiHeaderStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  fontSize: 'calc(13px * var(--font-scale))',
  fontWeight: '700',
  color: 'var(--text-muted)',
  marginBottom: '8px'
};

const kpiSubStyle = {
  marginTop: '6px',
  fontSize: 'calc(12px * var(--font-scale))',
  color: 'var(--text-muted)'
};

const labelStyle = {
  display: 'block',
  fontSize: 'calc(13px * var(--font-scale))',
  fontWeight: '700',
  marginBottom: '5px',
  color: 'var(--text-dark)'
};

const fieldStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '12px',
  border: '1.5px solid #CBD5E1',
  fontSize: 'calc(14px * var(--font-scale))',
  fontFamily: 'inherit'
};

const miniBtnStyle = (bg, color) => ({
  padding: '6px 12px',
  borderRadius: '8px',
  border: 'none',
  backgroundColor: bg,
  color,
  fontWeight: '700',
  fontSize: 'calc(12px * var(--font-scale))',
  cursor: 'pointer'
});

const thStyle = {
  padding: '12px 10px',
  fontWeight: '800',
  fontSize: 'calc(12px * var(--font-scale))',
  textTransform: 'uppercase'
};

const tdStyle = {
  padding: '14px 10px'
};
