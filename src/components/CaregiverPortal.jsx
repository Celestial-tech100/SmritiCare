import { useRef, useState } from 'react';
import { getGuidanceList, getUsers, updateGuidanceStatus } from '../utils/auth';
import {
  GAMES_CATALOG,
  RELATION_OPTIONS,
  addPatientFamilyPhoto,
  computePatientOverallStats,
  deletePatientFamilyPhoto,
  getOverdueMedSlots,
  getPatientProgress,
  setPatientDoctorRemarks,
  togglePatientMedicine,
  updatePatientFamilyPhoto
} from '../utils/patientProgress';
import TenureImprovementCard from './TenureImprovementCard';
import ProgressTrendChart from './ProgressTrendChart';
import MedicineListCard from './MedicineListCard';
import MedicineAlertCard from './MedicineAlertCard';
import BehaviorLogCard from './BehaviorLogCard';
import LiveGpsCard from './LiveGpsCard';
import { downloadPatientReportPdf } from '../utils/pdfReport';
import { sound } from '../utils/audio';

function compressImageToDataUrl(file, maxSize = 480, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('invalid_image'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('read_failed'));
    reader.readAsDataURL(file);
  });
}

const EMPTY_PHOTO_FORM = {
  relation: 'Grandchild',
  personName: '',
  title: '',
  question: '',
  hint: '',
  story: '',
  distractor1: '',
  distractor2: '',
  imageData: ''
};

export default function CaregiverPortal({
  t,
  lang,
  currentUser,
  activePatientIdForSharedMode,
  onReturnToPatient
}) {
  const [showDoctorReport, setShowDoctorReport] = useState(false);
  const [guidanceList, setGuidanceList] = useState(() => getGuidanceList());
  const [progressTick, setProgressTick] = useState(0);
  const [remarksDraft, setRemarksDraft] = useState('');
  const [remarksSavedMsg, setRemarksSavedMsg] = useState('');

  // Family Photo Vault Editor state
  const [photoForm, setPhotoForm] = useState(EMPTY_PHOTO_FORM);
  const [editingPhotoId, setEditingPhotoId] = useState(null);
  const [showPhotoForm, setShowPhotoForm] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState('');
  const [photoError, setPhotoError] = useState('');
  const fileInputRef = useRef(null);

  const allUsers = getUsers();
  const allPatients = allUsers.filter((u) => u.role === 'patient');
  const isCaregiverLogin = currentUser?.role === 'caregiver';
  const caregiverRecord = isCaregiverLogin
    ? allUsers.find((u) => u.id === currentUser.id)
    : null;
  const assignedIds = caregiverRecord?.assignedPatientIds || [];

  const assignedPatients = isCaregiverLogin
    ? allPatients.filter((p) => assignedIds.includes(p.id))
    : allPatients;

  const [selectedPatientId, setSelectedPatientId] = useState(
    () => activePatientIdForSharedMode || assignedPatients[0]?.id || ''
  );

  const activePatient =
    assignedPatients.find((p) => p.id === selectedPatientId) ||
    assignedPatients[0] ||
    null;

  const activePatientId = activePatient?.id || 'SC-PAT-101';

  // Load real persisted Game Progress, Family Photos, Medicines & Overall History
  // eslint-disable-next-line no-unused-vars
  const _tick = progressTick;
  const progress = getPatientProgress(activePatientId, activePatient?.createdAt || null);
  const overallStats = computePatientOverallStats(progress, activePatient?.createdAt || null);
  const overdueSlots = getOverdueMedSlots(progress.meds, 30);

  const {
    meds,
    medicines,
    waterGlasses,
    selectedMood,
    cognitiveHealth,
    unlockedLevel,
    winsByGame,
    highestTileRound,
    highestRouteLevel,
    sessions,
    familyPhotos
  } = progress;

  const activeCaregiverForPatient = activePatient
    ? allUsers.find((u) => u.role === 'caregiver' && (u.assignedPatientIds || []).includes(activePatient.id))
    : caregiverRecord;

  const relevantGuidance = guidanceList.filter((g) => {
    if (activePatient) {
      return g.patientId === activePatient.id;
    }
    if (isCaregiverLogin) {
      return assignedIds.includes(g.patientId) || g.caregiverId === currentUser?.id;
    }
    return true;
  });

  const handleSelectPatient = (pid) => {
    sound.playCardFlip();
    setSelectedPatientId(pid);
    setEditingPhotoId(null);
    setPhotoForm(EMPTY_PHOTO_FORM);
    setShowPhotoForm(false);
    setPhotoFeedback('');
    setPhotoError('');
  };

  const canEditRemarks = currentUser?.role === 'doctor' || currentUser?.role === 'admin';

  const handleOpenDoctorReport = () => {
    sound.playCardFlip();
    setRemarksDraft(progress.doctorRemarks?.text || '');
    setRemarksSavedMsg('');
    setShowDoctorReport(true);
  };

  const handleSaveDoctorRemarks = () => {
    sound.playMatchSuccess();
    const authorLabel = currentUser?.name
      ? `${currentUser.name} (${currentUser.id})`
      : 'Consulting Doctor';
    setPatientDoctorRemarks(activePatientId, { text: remarksDraft, author: authorLabel });
    setProgressTick((tick) => tick + 1);
    setRemarksSavedMsg(lang === 'hi' ? 'डॉक्टर की टिप्पणी सेव हो गई!' : 'Doctor remarks saved to report!');
    setTimeout(() => setRemarksSavedMsg(''), 3000);
  };

  const handleMarkMedTaken = (slotKey) => {
    sound.playPillCheck();
    togglePatientMedicine(activePatientId, slotKey);
    setProgressTick((tick) => tick + 1);
  };

  const handleUpdateGuidance = (id, status) => {
    sound.playCardFlip();
    setGuidanceList(updateGuidanceStatus(id, status));
  };

  // ---------- Family Photo Vault Handlers ----------
  const handlePhotoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    try {
      const compressed = await compressImageToDataUrl(file, 480, 0.72);
      setPhotoForm((prev) => ({ ...prev, imageData: compressed }));
    } catch {
      setPhotoError(lang === 'hi' ? 'तस्वीर पढ़ने में समस्या हुई। कृपया JPG/PNG चुनें।' : 'Could not load that image. Please select a valid JPG or PNG file.');
    }
  };

  const handleStartAddPhoto = () => {
    sound.playCardFlip();
    setEditingPhotoId(null);
    setPhotoForm(EMPTY_PHOTO_FORM);
    setPhotoError('');
    setPhotoFeedback('');
    setShowPhotoForm(true);
  };

  const handleStartEditPhoto = (photo) => {
    sound.playCardFlip();
    setEditingPhotoId(photo.id);
    setPhotoForm({
      relation: photo.relation || 'Grandchild',
      personName: photo.personName || '',
      title: photo.title || '',
      question: photo.question || '',
      hint: photo.hint || '',
      story: photo.story || '',
      distractor1: photo.distractors?.[0] || '',
      distractor2: photo.distractors?.[1] || '',
      imageData: photo.imageData || ''
    });
    setPhotoError('');
    setPhotoFeedback('');
    setShowPhotoForm(true);
  };

  const handleSavePhoto = (e) => {
    e.preventDefault();
    setPhotoError('');
    if (!photoForm.imageData) {
      setPhotoError(lang === 'hi' ? 'कृपया पहले परिवार की एक तस्वीर अपलोड करें।' : 'Please upload a family photo first.');
      return;
    }
    if (!photoForm.personName.trim()) {
      setPhotoError(lang === 'hi' ? 'कृपया तस्वीर में व्यक्ति का नाम लिखें।' : 'Please enter the person’s name.');
      return;
    }

    const payload = {
      imageData: photoForm.imageData,
      relation: photoForm.relation,
      personName: photoForm.personName.trim(),
      title: photoForm.title.trim(),
      question: photoForm.question.trim(),
      hint: photoForm.hint.trim(),
      story: photoForm.story.trim(),
      distractors: [photoForm.distractor1.trim(), photoForm.distractor2.trim()].filter(Boolean),
      addedBy: currentUser?.name || 'Caregiver'
    };

    if (editingPhotoId) {
      updatePatientFamilyPhoto(activePatientId, editingPhotoId, payload);
      setPhotoFeedback(lang === 'hi' ? 'तस्वीर की जानकारी सफलतापूर्वक अपडेट की गई!' : 'Family photo details updated and saved!');
    } else {
      addPatientFamilyPhoto(activePatientId, payload);
      setPhotoFeedback(lang === 'hi' ? 'नई पारिवारिक तस्वीर वॉल्ट में जोड़ी गई! अब रोगी इसे गेम 2 में खेल सकते हैं।' : 'Family photo added to vault! Patient can now play it in Game 2.');
    }

    sound.playMatchSuccess();
    setProgressTick((tick) => tick + 1);
    setEditingPhotoId(null);
    setPhotoForm(EMPTY_PHOTO_FORM);
    setShowPhotoForm(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setTimeout(() => setPhotoFeedback(''), 4000);
  };

  const handleDeletePhoto = (photoId) => {
    sound.playCardFlip();
    deletePatientFamilyPhoto(activePatientId, photoId);
    setProgressTick((tick) => tick + 1);
    if (editingPhotoId === photoId) {
      setEditingPhotoId(null);
      setPhotoForm(EMPTY_PHOTO_FORM);
      setShowPhotoForm(false);
    }
    setPhotoFeedback(lang === 'hi' ? 'तस्वीर वॉल्ट से हटाई गई।' : 'Photo removed from patient vault.');
    setTimeout(() => setPhotoFeedback(''), 3000);
  };

  const {
    overallAdherencePercent,
    totalTakenDoses,
    totalScheduledDoses,
    totalGameWins,
    recentMedDays,
    allMedHistoryDays
  } = overallStats;

  if (isCaregiverLogin && assignedPatients.length === 0) {
    return (
      <div style={{
        maxWidth: '720px',
        margin: '0 auto',
        width: '100%',
        backgroundColor: 'white',
        borderRadius: '24px',
        padding: '40px 32px',
        textAlign: 'center',
        boxShadow: 'var(--shadow-md)',
        border: '2px solid var(--accent-gold)'
      }}>
        <div style={{ fontSize: 'calc(52px * var(--font-scale))', marginBottom: '12px' }}>🤝</div>
        <h2 style={{ color: 'var(--primary-purple)', margin: '0 0 10px' }}>
          {caregiverRecord?.name || currentUser?.name} ({currentUser?.id})
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 'calc(17px * var(--font-scale))', marginBottom: '24px' }}>
          {t.cgNoPatientsAllotted}
        </p>
        <button
          onClick={onReturnToPatient}
          className="elder-btn"
          style={{ backgroundColor: 'var(--primary-purple)', color: 'white' }}
        >
          ◀ {t.patientView}
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '26px' }}>

      {/* Portal Header */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '24px',
        padding: '28px 36px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        borderLeft: '8px solid var(--primary-purple)'
      }}>
        <div style={{ flex: '1 1 320px' }}>
          <span className="tag-badge" style={{ backgroundColor: 'var(--primary-purple)', color: 'white', marginBottom: '8px' }}>
            🔒 {t.caregiverPortal} {isCaregiverLogin ? `• ${assignedPatients.length} ${lang === 'hi' ? 'रोगी' : 'Patient(s)'}` : ''}
          </span>
          <h2 style={{ margin: '6px 0 0', fontSize: 'calc(clamp(24px, 3.5vw, 32px) * var(--font-scale))', color: 'var(--primary-purple)' }}>
            {t.cgOverview}
          </h2>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 'calc(16px * var(--font-scale))' }}>
            {activePatient
              ? `${lang === 'hi' ? 'रोगी' : 'Patient'}: ${activePatient.name} (${activePatient.id}) • ${lang === 'hi' ? 'देखभालकर्ता' : 'Caregiver'}: ${activeCaregiverForPatient?.name || currentUser?.name || 'Rahul'}`
              : (lang === 'hi' ? 'रोगी: श्री रमाकांत जी' : 'Patient: Shri Ramakant Ji')}
          </p>

          {assignedPatients.length >= 2 && (
            <div style={{ marginTop: '14px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '800', color: 'var(--primary-purple)' }}>
                {t.cgSelectPatient}:
              </span>
              {assignedPatients.map((pt) => {
                const isSelected = activePatient?.id === pt.id;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => handleSelectPatient(pt.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '999px',
                      border: isSelected ? '2px solid var(--primary-purple)' : '1.5px solid #D8D0E8',
                      backgroundColor: isSelected ? 'var(--primary-purple)' : '#F8F6FC',
                      color: isSelected ? 'white' : 'var(--primary-purple)',
                      fontWeight: '700',
                      fontSize: 'calc(13px * var(--font-scale))',
                      cursor: 'pointer'
                    }}
                  >
                    🧓 {pt.id}: {pt.name.split('(')[0].trim()}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            onClick={handleOpenDoctorReport}
            className="elder-btn"
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: 'var(--text-dark)',
              fontSize: 'calc(15px * var(--font-scale))',
              padding: '12px 20px',
              boxShadow: '0 4px 12px rgba(232, 156, 25, 0.3)'
            }}
          >
            📋 {t.cgDoctorReportBtn}
          </button>
          <button
            onClick={onReturnToPatient}
            className="elder-btn"
            style={{
              backgroundColor: 'var(--primary-purple)',
              color: 'white',
              fontSize: 'calc(15px * var(--font-scale))',
              padding: '12px 20px'
            }}
          >
            ◀ {t.patientView}
          </button>
        </div>
      </div>

      {/* Missed-Dose Overdue Warning Banner */}
      {overdueSlots.length > 0 && (
        <div style={{
          backgroundColor: '#FEF2F2',
          border: '2px solid #DC2626',
          borderRadius: '18px',
          padding: '16px 22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div style={{ color: '#991B1B', fontWeight: '800', fontSize: 'calc(15px * var(--font-scale))' }}>
            ⚠️ {lang === 'hi' ? 'छूटी हुई दवा चेतावनी:' : 'Missed Dose Alert:'}{' '}
            {overdueSlots.map((s) => `${lang === 'hi' ? s.labelHi : s.labelEn} (${s.scheduled}, overdue ${s.overdueMinutes} min)`).join(' • ')}
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {overdueSlots.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => handleMarkMedTaken(s.key)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#16A34A',
                  color: 'white',
                  fontWeight: '800',
                  fontSize: 'calc(13px * var(--font-scale))',
                  cursor: 'pointer'
                }}
              >
                ✓ {lang === 'hi' ? `${s.labelHi} ली गई` : `Mark ${s.labelEn} Taken`}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SmritiCare Clinic Tenure & Overall Improvement Card */}
      <TenureImprovementCard
        stats={overallStats}
        lang={lang}
        patientName={activePatient?.name?.split('(')[0].trim()}
      />

      {/* Weekly Progress Trend Graph */}
      <ProgressTrendChart stats={overallStats} lang={lang} />

      {/* Medicine List & Pill Strip Photo Manager (Editable by Caregiver) */}
      <MedicineListCard
        patientId={activePatientId}
        patientName={activePatient?.name?.split('(')[0].trim()}
        medicines={medicines}
        lang={lang}
        editable
        addedBy={currentUser?.name || 'Caregiver'}
        onChanged={() => setProgressTick((tick) => tick + 1)}
      />

      {/* Quick WhatsApp / SMS Medicine Reminder & Missed-Dose Alerts */}
      <MedicineAlertCard
        patientName={activePatient?.name?.split('(')[0].trim() || activePatientId}
        patientPhone={activePatient?.phone || ''}
        meds={meds}
        medicines={medicines}
        lang={lang}
      />

      {/* Sundowning & Behavior Log (Trigger -> Behavior -> What Helped + Sleep & Meals) */}
      <BehaviorLogCard
        patientId={activePatientId}
        patientName={activePatient?.name?.split('(')[0].trim() || activePatientId}
        behaviorLogs={progress.behaviorLogs || []}
        lang={lang}
        editable
        loggedBy={currentUser?.name || 'Caregiver'}
        onChanged={() => setProgressTick((tick) => tick + 1)}
      />

      {/* KPI 4-Card Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '20px', boxShadow: 'var(--shadow-sm)', borderTop: '5px solid var(--success-green)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: 'calc(14px * var(--font-scale))', fontWeight: 'bold', color: 'var(--text-muted)' }}>
              {lang === 'hi' ? 'कुल दवा नियमितता' : 'Overall Meds Adherence'}
            </span>
            <span style={{ fontSize: 'calc(24px * var(--font-scale))' }}>💊</span>
          </div>
          <div style={{ fontSize: 'calc(36px * var(--font-scale))', fontWeight: '800', color: 'var(--success-green)' }}>
            {overallAdherencePercent}%
          </div>
          <p style={{ margin: '6px 0 0', fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)' }}>
            {totalTakenDoses} of {totalScheduledDoses} {lang === 'hi' ? `खुराकें (${overallStats.totalTrackedDays} दिन)` : `doses (${overallStats.totalTrackedDays} day(s) tracked)`}
          </p>
        </div>

        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '20px', boxShadow: 'var(--shadow-sm)', borderTop: '5px solid var(--accent-gold)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: 'calc(14px * var(--font-scale))', fontWeight: 'bold', color: 'var(--text-muted)' }}>{t.cgCognitiveScore}</span>
            <span style={{ fontSize: 'calc(24px * var(--font-scale))' }}>🧠</span>
          </div>
          <div style={{ fontSize: 'calc(36px * var(--font-scale))', fontWeight: '800', color: 'var(--primary-purple)' }}>
            {cognitiveHealth}%
          </div>
          <p style={{ margin: '6px 0 0', fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)' }}>
            {unlockedLevel}/5 {lang === 'hi' ? 'खेल खुले' : 'Games Unlocked'} • {totalGameWins} {lang === 'hi' ? 'कुल जीत' : 'Total Wins'}
          </p>
        </div>

        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '20px', boxShadow: 'var(--shadow-sm)', borderTop: '5px solid #00897B' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: 'calc(14px * var(--font-scale))', fontWeight: 'bold', color: 'var(--text-muted)' }}>{t.cgSundowningAlert}</span>
            <span style={{ fontSize: 'calc(24px * var(--font-scale))' }}>🌅</span>
          </div>
          <div style={{ fontSize: 'calc(32px * var(--font-scale))', fontWeight: '800', color: selectedMood === 'anxious' ? 'var(--alert-red)' : '#00897B' }}>
            {selectedMood === 'anxious' ? (lang === 'hi' ? 'मध्यम जोखिम' : 'Moderate Agitation') : t.cgLowRisk}
          </div>
          <p style={{ margin: '6px 0 0', fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)' }}>
            {lang === 'hi' ? `मनोदशा: ${selectedMood} • औसत पानी: ${overallStats.avgWaterGlasses}/8` : `Mood: ${selectedMood} • Avg Water: ${overallStats.avgWaterGlasses}/8`}
          </p>
        </div>

        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '20px', boxShadow: 'var(--shadow-sm)', borderTop: '5px solid #3949AB' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: 'calc(14px * var(--font-scale))', fontWeight: 'bold', color: 'var(--text-muted)' }}>{t.cgSafeZone}</span>
            <span style={{ fontSize: 'calc(24px * var(--font-scale))' }}>📍</span>
          </div>
          <div style={{ fontSize: 'calc(30px * var(--font-scale))', fontWeight: '800', color: '#3949AB' }}>
            {lang === 'hi' ? 'घर पर सुरक्षित' : 'Safe at Home'}
          </div>
          <p style={{ margin: '6px 0 0', fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)' }}>
            {activePatient?.city ? `${activePatient.city} • ` : ''}{t.cgSafeZoneStatus}
          </p>
        </div>
      </div>

      {/* 📸 Family Photo Vault Manager (Tasveer Vault — Per Patient) */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '24px',
        padding: '28px',
        boxShadow: 'var(--shadow-sm)',
        border: '2px solid #DDD6FE'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 'calc(21px * var(--font-scale))', color: 'var(--primary-purple)' }}>
              📸 {lang === 'hi' ? 'तस्वीर वॉल्ट: परिवार की असली तस्वीरें जोड़ें' : 'Tasveer Vault: Family Photos Manager'}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-muted)' }}>
              {lang === 'hi'
                ? `${activePatient?.name || activePatientId} के लिए पोता/पोती, बेटा, बेटी, पत्नी/पति या परिवार की तस्वीरें अपलोड व संपादित करें — ये सीधे गेम 2 (तस्वीर पहचानो) में चलेंगी।`
                : `Upload and edit real photos of Grandchild, Son, Daughter, Wife/Husband, or Family for ${activePatient?.name || activePatientId}. Patients play with these exact photos in Game 2 (Family Vault).`}
            </p>
          </div>
          <button
            type="button"
            onClick={showPhotoForm ? () => { setShowPhotoForm(false); setEditingPhotoId(null); } : handleStartAddPhoto}
            className="elder-btn"
            style={{
              backgroundColor: showPhotoForm ? '#E2E8F0' : 'var(--primary-purple)',
              color: showPhotoForm ? '#1E293B' : 'white',
              fontSize: 'calc(14px * var(--font-scale))',
              padding: '10px 18px',
              minHeight: '42px'
            }}
          >
            {showPhotoForm ? (lang === 'hi' ? '✕ बंद करें' : '✕ Close Form') : (lang === 'hi' ? '➕ नई तस्वीर जोड़ें' : '➕ Add Family Photo')}
          </button>
        </div>

        {photoFeedback && (
          <div style={{ backgroundColor: 'var(--success-green-light)', color: 'var(--success-green)', border: '1.5px solid var(--success-green)', borderRadius: '12px', padding: '10px 14px', fontSize: 'calc(14px * var(--font-scale))', fontWeight: '700', marginBottom: '14px' }}>
            ✅ {photoFeedback}
          </div>
        )}
        {photoError && (
          <div style={{ backgroundColor: '#FEF2F2', color: '#B91C1C', border: '1.5px solid #FCA5A5', borderRadius: '12px', padding: '10px 14px', fontSize: 'calc(14px * var(--font-scale))', fontWeight: '700', marginBottom: '14px' }}>
            ⚠️ {photoError}
          </div>
        )}

        {showPhotoForm && (
          <form
            onSubmit={handleSavePhoto}
            style={{
              backgroundColor: '#F8F6FC',
              border: '2px dashed var(--primary-purple-light)',
              borderRadius: '18px',
              padding: '20px',
              marginBottom: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}
          >
            <div style={{ fontWeight: '800', fontSize: 'calc(16px * var(--font-scale))', color: 'var(--primary-purple)' }}>
              {editingPhotoId
                ? (lang === 'hi' ? '✏️ तस्वीर की जानकारी संपादित करें' : '✏️ Edit Family Photo Details')
                : (lang === 'hi' ? '📤 नई पारिवारिक तस्वीर अपलोड करें' : '📤 Upload New Family Photo')}
            </div>

            <div style={{ display: 'flex', gap: '18px', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{
                width: '120px',
                height: '120px',
                borderRadius: '16px',
                border: '2px solid var(--primary-purple)',
                backgroundColor: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                flexShrink: 0
              }}>
                {photoForm.imageData ? (
                  <img src={photoForm.imageData} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span style={{ fontSize: 'calc(36px * var(--font-scale))', opacity: 0.4 }}>📷</span>
                )}
              </div>
              <div style={{ flex: '1 1 240px' }}>
                <label style={formLabelStyle}>
                  {lang === 'hi' ? 'परिवार की तस्वीर चुनें (JPG / PNG) *' : 'Choose Family Photo (JPG / PNG) *'}
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  style={{ ...formInputStyle, backgroundColor: 'white', cursor: 'pointer' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
              <div>
                <label style={formLabelStyle}>{lang === 'hi' ? 'रिश्ता (Relation) *' : 'Relationship *'}</label>
                <select
                  value={photoForm.relation}
                  onChange={(e) => setPhotoForm((p) => ({ ...p, relation: e.target.value }))}
                  style={formInputStyle}
                >
                  {RELATION_OPTIONS.map((rel) => (
                    <option key={rel.key} value={rel.key}>
                      {rel.icon} {lang === 'hi' ? `${rel.labelHi} (${rel.labelEn})` : rel.labelEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={formLabelStyle}>{lang === 'hi' ? 'व्यक्ति का नाम *' : 'Person Name *'}</label>
                <input
                  type="text"
                  required
                  value={photoForm.personName}
                  onChange={(e) => setPhotoForm((p) => ({ ...p, personName: e.target.value }))}
                  placeholder={lang === 'hi' ? 'जैसे: प्रिया / राहुल' : 'e.g. Priya / Rahul'}
                  style={formInputStyle}
                />
              </div>
              <div>
                <label style={formLabelStyle}>{lang === 'hi' ? 'शीर्षक (वैकल्पिक)' : 'Occasion Title (Optional)'}</label>
                <input
                  type="text"
                  value={photoForm.title}
                  onChange={(e) => setPhotoForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder={lang === 'hi' ? 'जैसे: दिवाली की शाम' : 'e.g. Diwali Evening 2024'}
                  style={formInputStyle}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div>
                <label style={formLabelStyle}>{lang === 'hi' ? 'संकेत / हिंट (वैकल्पिक)' : 'Memory Hint (Optional)'}</label>
                <input
                  type="text"
                  value={photoForm.hint}
                  onChange={(e) => setPhotoForm((p) => ({ ...p, hint: e.target.value }))}
                  placeholder={lang === 'hi' ? 'जैसे: दिल्ली में रहने वाले बेटे' : 'e.g. Loves listening to bedtime stories'}
                  style={formInputStyle}
                />
              </div>
              <div>
                <label style={formLabelStyle}>{lang === 'hi' ? 'प्रश्न (वैकल्पिक)' : 'Custom Question (Optional)'}</label>
                <input
                  type="text"
                  value={photoForm.question}
                  onChange={(e) => setPhotoForm((p) => ({ ...p, question: e.target.value }))}
                  placeholder={lang === 'hi' ? 'इस तस्वीर में कौन हैं?' : 'Who is in this family photo?'}
                  style={formInputStyle}
                />
              </div>
            </div>

            <div>
              <label style={formLabelStyle}>{lang === 'hi' ? 'इस याद से जुड़ी कहानी (वैकल्पिक)' : 'Warm Memory Story (Shown after right answer)'}</label>
              <textarea
                rows={2}
                value={photoForm.story}
                onChange={(e) => setPhotoForm((p) => ({ ...p, story: e.target.value }))}
                style={{ ...formInputStyle, resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
              <div>
                <label style={formLabelStyle}>{lang === 'hi' ? 'गलत विकल्प 1' : 'Wrong Choice Option 1 (Optional)'}</label>
                <input
                  type="text"
                  value={photoForm.distractor1}
                  onChange={(e) => setPhotoForm((p) => ({ ...p, distractor1: e.target.value }))}
                  placeholder="e.g. Suresh (Neighbor)"
                  style={formInputStyle}
                />
              </div>
              <div>
                <label style={formLabelStyle}>{lang === 'hi' ? 'गलत विकल्प 2' : 'Wrong Choice Option 2 (Optional)'}</label>
                <input
                  type="text"
                  value={photoForm.distractor2}
                  onChange={(e) => setPhotoForm((p) => ({ ...p, distractor2: e.target.value }))}
                  placeholder="e.g. Amit (Friend)"
                  style={formInputStyle}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => { setShowPhotoForm(false); setEditingPhotoId(null); }}
                style={{ padding: '10px 18px', borderRadius: '10px', border: '1px solid #CBD5E1', backgroundColor: 'white', fontWeight: '700', cursor: 'pointer' }}
              >
                {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="elder-btn"
                style={{ backgroundColor: 'var(--success-green)', color: 'white', fontSize: 'calc(14px * var(--font-scale))', padding: '10px 22px', minHeight: '42px' }}
              >
                💾 {editingPhotoId ? (lang === 'hi' ? 'अपडेट सेव करें' : 'Save Changes') : (lang === 'hi' ? 'वॉल्ट में सेव करें' : 'Save to Patient Vault')}
              </button>
            </div>
          </form>
        )}

        {familyPhotos.length === 0 ? (
          <div style={{ backgroundColor: '#F8FAFC', borderRadius: '16px', padding: '24px', textAlign: 'center', border: '1.5px dashed #CBD5E1', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 'calc(36px * var(--font-scale))', marginBottom: '6px' }}>🖼️</div>
            <div style={{ fontWeight: '700', fontSize: 'calc(15px * var(--font-scale))', color: 'var(--text-dark)' }}>
              {lang === 'hi' ? 'अभी कोई पारिवारिक तस्वीर नहीं जोड़ी गई है।' : 'No custom family photos added yet.'}
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '16px' }}>
            {familyPhotos.map((photo) => {
              const relMeta = RELATION_OPTIONS.find((r) => r.key === photo.relation) || RELATION_OPTIONS[5];
              return (
                <div
                  key={photo.id}
                  style={{
                    borderRadius: '16px',
                    border: '1.5px solid #E2E8F0',
                    backgroundColor: '#FAFAFA',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <img
                      src={photo.imageData}
                      alt={photo.personName}
                      style={{ width: '100%', height: '145px', objectFit: 'cover', display: 'block' }}
                    />
                    <div style={{ padding: '12px' }}>
                      <span className="tag-badge" style={{ backgroundColor: '#EDE9FE', color: 'var(--primary-purple)', fontSize: 'calc(11px * var(--font-scale))' }}>
                        {relMeta.icon} {lang === 'hi' ? (photo.relationHi || relMeta.labelHi) : relMeta.labelEn}
                      </span>
                      <div style={{ fontWeight: '800', fontSize: 'calc(15px * var(--font-scale))', color: 'var(--text-dark)', marginTop: '6px' }}>
                        {photo.personName}
                      </div>
                      <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {photo.title}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', padding: '0 12px 12px' }}>
                    <button
                      type="button"
                      onClick={() => handleStartEditPhoto(photo)}
                      style={{ flex: 1, padding: '6px 8px', borderRadius: '8px', border: '1px solid var(--primary-purple)', backgroundColor: 'white', color: 'var(--primary-purple)', fontWeight: '700', fontSize: 'calc(12px * var(--font-scale))', cursor: 'pointer' }}
                    >
                      ✏️ {lang === 'hi' ? 'संपादित करें' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(photo.id)}
                      style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #FCA5A5', backgroundColor: '#FEF2F2', color: '#B91C1C', fontWeight: '700', fontSize: 'calc(12px * var(--font-scale))', cursor: 'pointer' }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5-Game Progress Matrix & Real Persisted Medicine History */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
        <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '28px', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <h3 style={{ margin: 0, fontSize: 'calc(20px * var(--font-scale))', color: 'var(--primary-purple)' }}>
              🎮 {lang === 'hi' ? '5-स्तरीय खेल प्रगति रिपोर्ट' : '5-Tier Cognitive Game Progress'}
            </h3>
            <span className="tag-badge" style={{ backgroundColor: 'var(--accent-gold-soft)', color: '#B45309' }}>
              {cognitiveHealth}% Health
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {GAMES_CATALOG.map((g) => {
              const unlocked = g.id <= unlockedLevel;
              const wins = winsByGame[g.id] || 0;
              return (
                <div
                  key={g.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: '14px',
                    backgroundColor: unlocked ? '#FAFAFA' : '#F3F4F6',
                    border: unlocked ? `1.5px solid ${g.color}` : '1px dashed #CBD5E1',
                    gap: '10px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: 'calc(22px * var(--font-scale))' }}>{unlocked ? g.icon : '🔒'}</span>
                    <div>
                      <div style={{ fontWeight: '800', fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-dark)' }}>
                        {lang === 'hi' ? g.titleHi : g.titleEn}
                      </div>
                      <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)' }}>
                        {lang === 'hi' ? g.tierLabelHi : g.tierLabelEn}
                        {g.id === 2 ? ` • ${familyPhotos.length} ${lang === 'hi' ? 'फोटो' : 'photos'}` : ''}
                        {g.id === 3 && unlocked ? ` • Best Round ${highestTileRound}` : ''}
                        {g.id === 5 && unlocked ? ` • Map Lv ${highestRouteLevel}` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="tag-badge" style={{
                    backgroundColor: wins > 0 ? 'var(--success-green-light)' : unlocked ? '#EDE9FE' : '#E2E8F0',
                    color: wins > 0 ? 'var(--success-green)' : unlocked ? 'var(--primary-purple)' : '#64748B'
                  }}>
                    {wins > 0 ? `🏆 ${wins} ${lang === 'hi' ? 'जीत' : 'Wins'}` : unlocked ? (lang === 'hi' ? 'खुला' : 'Unlocked') : (lang === 'hi' ? 'लॉक' : 'Locked')}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '28px', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: 'calc(20px * var(--font-scale))', color: 'var(--primary-purple)' }}>
              💊 {lang === 'hi' ? 'दवा समय व सहेजा गया इतिहास' : 'Medicine Timings & Saved History'}
            </h3>
            <span className="tag-badge" style={{ backgroundColor: 'var(--success-green-light)', color: 'var(--success-green)' }}>
              {overallAdherencePercent}%
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '18px' }}>
            {[
              { key: 'morning', label: t.morningMeds },
              { key: 'afternoon', label: t.afternoonMeds },
              { key: 'night', label: t.nightMeds }
            ].map((slot) => {
              const info = meds[slot.key];
              return (
                <div
                  key={slot.key}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 14px',
                    borderRadius: '12px',
                    backgroundColor: info.taken ? 'var(--success-green-light)' : '#FFF7ED',
                    border: info.taken ? '1px solid var(--success-green)' : '1px solid #FDBA74',
                    fontSize: 'calc(14px * var(--font-scale))'
                  }}
                >
                  <div>
                    <strong>{slot.label}</strong>
                    <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)' }}>
                      {lang === 'hi' ? 'निर्धारित समय' : 'Scheduled'}: {info.scheduled}
                    </div>
                  </div>
                  <div style={{ fontWeight: '800', color: info.taken ? 'var(--success-green)' : '#C2410C' }}>
                    {info.taken
                      ? `✅ ${lang === 'hi' ? 'ली गई' : 'Taken'} (${info.time || info.scheduled})`
                      : `⏳ ${t.medPending}`}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ fontSize: 'calc(12px * var(--font-scale))', fontWeight: '700', color: 'var(--primary-purple)', marginBottom: '2px' }}>
              📅 {lang === 'hi' ? 'पिछला रिकॉर्ड इतिहास (डेटाबेस से)' : 'Recorded Medicine History (from Database)'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr 1fr', fontWeight: 'bold', fontSize: 'calc(12px * var(--font-scale))', color: '#888', paddingBottom: '4px' }}>
              <span>{lang === 'hi' ? 'तिथि' : 'Date'}</span>
              <span>{lang === 'hi' ? 'सुबह' : 'Morn'}</span>
              <span>{lang === 'hi' ? 'दोपहर' : 'Aft'}</span>
              <span>{lang === 'hi' ? 'रात' : 'Night'}</span>
            </div>

            {recentMedDays.map((row) => (
              <div
                key={row.date}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.3fr 1fr 1fr 1fr',
                  alignItems: 'center',
                  padding: '6px',
                  borderRadius: '8px',
                  backgroundColor: row.label === 'Today' ? 'var(--accent-gold-soft)' : '#FAFAFA',
                  fontSize: 'calc(13px * var(--font-scale))'
                }}
              >
                <span style={{ fontWeight: row.label === 'Today' ? 'bold' : '500' }}>{row.label}</span>
                <span title={row.morningTime || ''}>{row.morning ? '✅' : '❌'}</span>
                <span title={row.afternoonTime || ''}>{row.afternoon ? '✅' : '❌'}</span>
                <span title={row.nightTime || ''}>{row.night ? '✅' : '❌'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Real Browser GPS & Safe-Zone Radar + Recent Sessions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
        <LiveGpsCard
          patientId={activePatientId}
          location={progress.location}
          lang={lang}
          canSetHome={false}
          onLocationUpdated={() => setProgressTick((tick) => tick + 1)}
        />

        <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '28px', boxShadow: 'var(--shadow-sm)' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 'calc(20px * var(--font-scale))', color: 'var(--primary-purple)' }}>
            📝 {t.cgPatientNotes}
          </h3>
          <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-dark)', fontSize: 'calc(14px * var(--font-scale))', lineHeight: '1.8' }}>
            {sessions.slice(0, 4).map((s) => (
              <li key={s.id}><strong>{s.date} {s.timestamp}</strong> — {s.gameTitle}: {s.summary}</li>
            ))}
            {sessions.length === 0 && (
              <li>{lang === 'hi' ? 'अभी तक कोई नया गेम सत्र दर्ज नहीं हुआ है।' : 'No completed game sessions recorded yet.'}</li>
            )}
            <li>
              {lang === 'hi'
                ? `दवा समय: सुबह (${meds.morning.taken ? meds.morning.time : 'बाकी'}), दोपहर (${meds.afternoon.taken ? meds.afternoon.time : 'बाकी'}), रात (${meds.night.taken ? meds.night.time : 'बाकी'})।`
                : `Med Timings: Morning (${meds.morning.taken ? meds.morning.time : 'Pending'}), Afternoon (${meds.afternoon.taken ? meds.afternoon.time : 'Pending'}), Night (${meds.night.taken ? meds.night.time : 'Pending'}).`}
            </li>
            <li>{lang === 'hi' ? `जल-पान: 8 में से ${waterGlasses} गिलास पानी दर्ज हुआ (औसत: ${overallStats.avgWaterGlasses}/दिन)।` : `Hydration: ${waterGlasses}/8 glasses today (Avg: ${overallStats.avgWaterGlasses}/day).`}</li>
          </ul>
        </div>
      </div>

      {/* Admin / Neurologist Care Guidance Directives */}
      <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '28px', boxShadow: 'var(--shadow-sm)', borderLeft: '6px solid var(--accent-gold)' }}>
        <h3 style={{ margin: '0 0 14px', fontSize: 'calc(20px * var(--font-scale))', color: 'var(--primary-purple)' }}>
          🩺 {t.cgAdminGuidanceTitle} {activePatient ? `(${activePatient.id})` : ''}
        </h3>
        {relevantGuidance.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'calc(15px * var(--font-scale))' }}>
            {lang === 'hi' ? 'इस रोगी के लिए अभी कोई नया निर्देश नहीं है।' : 'No pending clinical directives for this patient right now.'}
          </p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            {relevantGuidance.map((g) => (
              <div
                key={g.id}
                style={{
                  padding: '16px',
                  borderRadius: '16px',
                  backgroundColor: '#FAFAFA',
                  border: '1.5px solid #E2E8F0',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span className="tag-badge" style={{
                      backgroundColor: g.priority === 'urgent' ? 'var(--alert-red-soft)' : 'var(--accent-gold-soft)',
                      color: g.priority === 'urgent' ? 'var(--alert-red)' : '#B45309'
                    }}>
                      {g.priority} • {g.patientId}
                    </span>
                    <span style={{ fontSize: 'calc(12px * var(--font-scale))', fontWeight: '800', color: g.status === 'completed' ? 'var(--success-green)' : '#0288D1' }}>
                      {g.status.toUpperCase()}
                    </span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-dark)', lineHeight: 1.5 }}>{g.note}</p>
                  <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)' }}>
                    🧩 {g.recommendedModule} • {g.issuedBy}
                  </div>
                </div>

                {g.status !== 'completed' && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {g.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateGuidance(g.id, 'acknowledged')}
                        style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', backgroundColor: '#E1F5FE', color: '#0288D1', fontWeight: '700', fontSize: 'calc(12px * var(--font-scale))', cursor: 'pointer' }}
                      >
                        {t.cgAcknowledge}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleUpdateGuidance(g.id, 'completed')}
                      style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', backgroundColor: '#E8F5E9', color: '#2E7D32', fontWeight: '700', fontSize: 'calc(12px * var(--font-scale))', cursor: 'pointer' }}
                    >
                      ✓ {t.cgMarkDone}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Printable Doctor Report Modal */}
      {showDoctorReport && activePatient && (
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
            borderRadius: '24px',
            maxWidth: '820px',
            width: '100%',
            padding: '32px',
            maxHeight: '90vh',
            overflowY: 'auto',
            border: '3px solid var(--primary-purple)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #EEE', paddingBottom: '12px' }}>
              <div>
                <h2 style={{ margin: 0, color: 'var(--primary-purple)' }}>{t.cgExportTitle}</h2>
                <span style={{ fontSize: 'calc(13px * var(--font-scale))', color: '#666' }}>Overall Progress Report (Day 1 to Latest Record) • SmritiCare Database</span>
              </div>
              <button className="no-print" onClick={() => setShowDoctorReport(false)} style={{ background: 'none', border: 'none', fontSize: 'calc(24px * var(--font-scale))', cursor: 'pointer' }}>✕</button>
            </div>

            {assignedPatients.length >= 2 && (
              <div className="no-print" style={{ backgroundColor: '#F5F2FA', border: '1.5px solid var(--primary-purple-light)', borderRadius: '14px', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <label htmlFor="report-patient-select" style={{ fontWeight: '800', fontSize: 'calc(14px * var(--font-scale))', color: 'var(--primary-purple)' }}>🧓 {t.cgSelectReportPatient}</label>
                <select id="report-patient-select" value={activePatient.id} onChange={(e) => handleSelectPatient(e.target.value)} style={{ flex: '1 1 240px', padding: '8px 12px', borderRadius: '10px', border: '2px solid var(--primary-purple)', fontWeight: '700', fontSize: 'calc(14px * var(--font-scale))', backgroundColor: 'white' }}>
                  {assignedPatients.map((pt) => (
                    <option key={pt.id} value={pt.id}>{pt.id} — {pt.name}</option>
                  ))}
                </select>
              </div>
            )}

            <TenureImprovementCard stats={overallStats} lang={lang} patientName={activePatient.name.split('(')[0].trim()} compact />
            <ProgressTrendChart stats={overallStats} lang={lang} compact />
            <MedicineListCard patientId={activePatientId} medicines={medicines} lang={lang} editable={false} compact />

            <div style={{ fontSize: 'calc(14px * var(--font-scale))', lineHeight: '1.7', color: '#333' }}>
              <h4>1. 5-Tier Cognitive Game Progress</h4>
              <ul style={{ margin: '6px 0 12px', paddingLeft: '20px' }}>
                {GAMES_CATALOG.map((g) => (
                  <li key={g.id}>
                    <strong>{g.titleEn} ({g.tierLabelEn}):</strong> {g.id <= unlockedLevel ? `Unlocked • ${winsByGame[g.id] || 0} wins` : 'Locked'}
                    {g.id === 3 && g.id <= unlockedLevel ? ` (Peak Tile Round: ${highestTileRound})` : ''}
                    {g.id === 5 && g.id <= unlockedLevel ? ` (Peak Route Map Stage: ${highestRouteLevel})` : ''}
                  </li>
                ))}
              </ul>

              <h4>2. Cumulative Medicine History ({overallAdherencePercent}% across {overallStats.totalTrackedDays} tracked day(s))</h4>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'calc(13px * var(--font-scale))', marginBottom: '12px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F1F5F9', textAlign: 'left' }}>
                    <th style={thStyle}>Date</th>
                    <th style={thStyle}>Morning</th>
                    <th style={thStyle}>Afternoon</th>
                    <th style={thStyle}>Night</th>
                    <th style={thStyle}>Taken</th>
                  </tr>
                </thead>
                <tbody>
                  {allMedHistoryDays.slice(0, 14).map((d) => (
                    <tr key={d.date} style={{ borderBottom: '1px solid #E2E8F0' }}>
                      <td style={tdStyle}>{d.label}</td>
                      <td style={tdStyle}>{d.morning ? `✅ ${d.morningTime || ''}` : '❌'}</td>
                      <td style={tdStyle}>{d.afternoon ? `✅ ${d.afternoonTime || ''}` : '❌'}</td>
                      <td style={tdStyle}>{d.night ? `✅ ${d.nightTime || ''}` : '❌'}</td>
                      <td style={tdStyle}><strong>{d.takenCount}/3</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* Doctor's Remarks Section */}
              <div style={{
                marginTop: '14px',
                backgroundColor: '#F8FAFC',
                border: '2px solid #7DD3FC',
                borderRadius: '14px',
                padding: '16px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                  <h4 style={{ margin: 0, color: '#0369A1', fontSize: 'calc(15px * var(--font-scale))' }}>
                    🩺 {lang === 'hi' ? 'डॉक्टर की टिप्पणी (Doctor’s Remarks)' : 'Doctor’s Remarks'}
                  </h4>
                  {progress.doctorRemarks?.updatedAt && (
                    <span style={{ fontSize: 'calc(12px * var(--font-scale))', color: '#64748B' }}>
                      {progress.doctorRemarks.author} • {progress.doctorRemarks.updatedAt}
                    </span>
                  )}
                </div>

                {canEditRemarks ? (
                  <>
                    <textarea
                      rows={3}
                      value={remarksDraft}
                      onChange={(e) => setRemarksDraft(e.target.value)}
                      placeholder={lang === 'hi' ? 'प्रिंट या भेजने से पहले अपनी चिकित्सकीय टिप्पणी लिखें...' : 'Write your clinical remarks, observations, or follow-up advice before printing/sending...'}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1.5px solid #CBD5E1',
                        fontSize: 'calc(14px * var(--font-scale))',
                        fontFamily: 'inherit',
                        resize: 'vertical',
                        boxSizing: 'border-box',
                        backgroundColor: 'white'
                      }}
                    />
                    <div className="no-print" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginTop: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 'calc(12px * var(--font-scale))', fontWeight: '700', color: 'var(--success-green)' }}>
                        {remarksSavedMsg ? `✅ ${remarksSavedMsg}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={handleSaveDoctorRemarks}
                        style={{
                          padding: '7px 14px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#0288D1',
                          color: 'white',
                          fontWeight: '700',
                          fontSize: 'calc(13px * var(--font-scale))',
                          cursor: 'pointer'
                        }}
                      >
                        💾 {lang === 'hi' ? 'टिप्पणी सेव करें' : 'Save Remarks'}
                      </button>
                    </div>
                  </>
                ) : (
                  <p style={{ margin: 0, fontSize: 'calc(14px * var(--font-scale))', color: progress.doctorRemarks?.text ? '#1E293B' : '#64748B', fontStyle: progress.doctorRemarks?.text ? 'normal' : 'italic', whiteSpace: 'pre-wrap' }}>
                    {progress.doctorRemarks?.text || (lang === 'hi' ? 'डॉक्टर द्वारा अभी कोई टिप्पणी नहीं लिखी गई है।' : 'No doctor remarks added yet.')}
                  </p>
                )}
              </div>
            </div>

            <div className="no-print" style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  sound.playCardFlip();
                  downloadPatientReportPdf({
                    patient: activePatient,
                    stats: overallStats,
                    progress,
                    caregiverName: activeCaregiverForPatient ? `${activeCaregiverForPatient.name} (${activeCaregiverForPatient.id})` : 'Unassigned',
                    gamesCatalog: GAMES_CATALOG
                  });
                }}
                className="elder-btn"
                style={{ backgroundColor: 'var(--primary-purple)', color: 'white', fontSize: 'calc(15px * var(--font-scale))', padding: '10px 20px' }}
              >
                ⬇ {lang === 'hi' ? 'PDF रिपोर्ट डाउनलोड करें' : 'Download PDF Report'}
              </button>
              <button onClick={() => window.print()} className="elder-btn" style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontSize: 'calc(15px * var(--font-scale))', padding: '10px 20px' }}>
                🖨️ {t.cgPrintSelectedBtn}
              </button>
              <button onClick={() => setShowDoctorReport(false)} className="elder-btn" style={{ backgroundColor: '#EEE', color: '#333', fontSize: 'calc(15px * var(--font-scale))', padding: '10px 20px' }}>
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const formLabelStyle = { display: 'block', fontSize: 'calc(12px * var(--font-scale))', fontWeight: '700', color: 'var(--primary-purple)', marginBottom: '4px' };
const formInputStyle = { width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1.5px solid #CBD5E1', fontSize: 'calc(13px * var(--font-scale))', fontFamily: 'inherit', boxSizing: 'border-box' };
const thStyle = { padding: '8px 10px', borderBottom: '2px solid #CBD5E1', fontWeight: '700' };
const tdStyle = { padding: '7px 10px' };
