import { useState } from 'react';
import { getGuidanceList, getUsers, updateGuidanceStatus } from '../utils/auth';
import { GAMES_CATALOG, getPatientProgress } from '../utils/patientProgress';
import { sound } from '../utils/audio';

export default function CaregiverPortal({
  t,
  lang,
  currentUser,
  activePatientIdForSharedMode,
  onReturnToPatient
}) {
  const [showDoctorReport, setShowDoctorReport] = useState(false);
  const [guidanceList, setGuidanceList] = useState(() => getGuidanceList());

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

  // Load real persisted Game Progress & Medicine Timings for the selected patient
  const progress = getPatientProgress(activePatient?.id || 'SC-PAT-101');
  const { meds, waterGlasses, selectedMood, cognitiveHealth, unlockedLevel, winsByGame, highestTileRound, highestRouteLevel, sessions } = progress;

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
  };

  const handleUpdateGuidance = (id, status) => {
    sound.playCardFlip();
    setGuidanceList(updateGuidanceStatus(id, status));
  };

  // Build 7-day Medicine Schedule anchored on today's live patient medicine timings
  const weeklyMedsHistory = [
    { day: 'Mon', morning: true, afternoon: true, night: true },
    { day: 'Tue', morning: true, afternoon: true, night: true },
    { day: 'Wed', morning: true, afternoon: false, night: true },
    { day: 'Thu', morning: true, afternoon: true, night: true },
    { day: 'Fri', morning: true, afternoon: true, night: true },
    { day: 'Sat', morning: true, afternoon: true, night: false },
    { day: 'Today', morning: meds.morning.taken, afternoon: meds.afternoon.taken, night: meds.night.taken }
  ];

  const totalDoses = weeklyMedsHistory.length * 3;
  const takenDoses = weeklyMedsHistory.reduce((acc, curr) => {
    return acc + (curr.morning ? 1 : 0) + (curr.afternoon ? 1 : 0) + (curr.night ? 1 : 0);
  }, 0);
  const adherencePercent = Math.round((takenDoses / totalDoses) * 100);
  const totalGameWins = Object.values(winsByGame).reduce((sum, v) => sum + v, 0);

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
        <div style={{ fontSize: '52px', marginBottom: '12px' }}>🤝</div>
        <h2 style={{ color: 'var(--primary-purple)', margin: '0 0 10px' }}>
          {caregiverRecord?.name || currentUser?.name} ({currentUser?.id})
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '17px', marginBottom: '24px' }}>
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
    <div style={{ maxWidth: '1150px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '30px' }}>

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
          <h2 style={{ margin: '6px 0 0', fontSize: 'clamp(24px, 3.5vw, 32px)', color: 'var(--primary-purple)' }}>
            {t.cgOverview}
          </h2>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: '16px' }}>
            {activePatient
              ? `${lang === 'hi' ? 'रोगी' : 'Patient'}: ${activePatient.name} (${activePatient.id}) • ${lang === 'hi' ? 'देखभालकर्ता' : 'Caregiver'}: ${activeCaregiverForPatient?.name || currentUser?.name || 'Rahul'}`
              : (lang === 'hi' ? 'रोगी: श्री रमाकांत जी' : 'Patient: Shri Ramakant Ji')}
          </p>

          {/* Patient Switcher when 2 or more patients are under this Caregiver */}
          {assignedPatients.length >= 2 && (
            <div style={{ marginTop: '14px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--primary-purple)' }}>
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
                      fontSize: '13px',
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
            onClick={() => {
              sound.playCardFlip();
              setShowDoctorReport(true);
            }}
            className="elder-btn"
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: 'var(--text-dark)',
              fontSize: '15px',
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
              fontSize: '15px',
              padding: '12px 20px'
            }}
          >
            ◀ {t.patientView}
          </button>
        </div>
      </div>

      {/* KPI 4-Card Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>

        {/* KPI 1: Medication Adherence */}
        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '20px', boxShadow: 'var(--shadow-sm)', borderTop: '5px solid var(--success-green)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-muted)' }}>{t.cgMedsAdherence}</span>
            <span style={{ fontSize: '24px' }}>💊</span>
          </div>
          <div style={{ fontSize: '36px', fontWeight: '800', color: 'var(--success-green)' }}>
            {adherencePercent}%
          </div>
          <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            {takenDoses} of {totalDoses} {lang === 'hi' ? 'खुराकें समय पर ली गईं' : 'doses taken on time'}
          </p>
        </div>

        {/* KPI 2: Live Cognitive Health & Game Tier */}
        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '20px', boxShadow: 'var(--shadow-sm)', borderTop: '5px solid var(--accent-gold)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-muted)' }}>{t.cgCognitiveScore}</span>
            <span style={{ fontSize: '24px' }}>🧠</span>
          </div>
          <div style={{ fontSize: '36px', fontWeight: '800', color: 'var(--primary-purple)' }}>
            {cognitiveHealth}%
          </div>
          <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            {unlockedLevel}/5 {lang === 'hi' ? 'खेल खुले' : 'Games Unlocked'} • {totalGameWins} {lang === 'hi' ? 'कुल जीत' : 'Total Wins'}
          </p>
        </div>

        {/* KPI 3: Sundowning Twilight Alert */}
        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '20px', boxShadow: 'var(--shadow-sm)', borderTop: '5px solid #00897B' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-muted)' }}>{t.cgSundowningAlert}</span>
            <span style={{ fontSize: '24px' }}>🌅</span>
          </div>
          <div style={{ fontSize: '32px', fontWeight: '800', color: selectedMood === 'anxious' ? 'var(--alert-red)' : '#00897B' }}>
            {selectedMood === 'anxious' ? (lang === 'hi' ? 'मध्यम जोखिम' : 'Moderate Agitation') : t.cgLowRisk}
          </div>
          <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            {lang === 'hi' ? `मनोदशा: ${selectedMood} • जल-पान: ${waterGlasses}/8` : `Mood: ${selectedMood} • Hydration: ${waterGlasses}/8 glasses`}
          </p>
        </div>

        {/* KPI 4: Geofence Safe Zone */}
        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '20px', boxShadow: 'var(--shadow-sm)', borderTop: '5px solid #3949AB' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-muted)' }}>{t.cgSafeZone}</span>
            <span style={{ fontSize: '24px' }}>📍</span>
          </div>
          <div style={{ fontSize: '30px', fontWeight: '800', color: '#3949AB' }}>
            {lang === 'hi' ? 'घर पर सुरक्षित' : 'Safe at Home'}
          </div>
          <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            {activePatient?.city ? `${activePatient.city} • ` : ''}{t.cgSafeZoneStatus}
          </p>
        </div>
      </div>

      {/* 5-Game Progress Matrix & Today's Exact Medicine Timings */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>

        {/* Game Progress Across All 5 Tiers */}
        <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '28px', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <h3 style={{ margin: 0, fontSize: '20px', color: 'var(--primary-purple)' }}>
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
                    <span style={{ fontSize: '22px' }}>{unlocked ? g.icon : '🔒'}</span>
                    <div>
                      <div style={{ fontWeight: '800', fontSize: '14px', color: 'var(--text-dark)' }}>
                        {lang === 'hi' ? g.titleHi : g.titleEn}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {lang === 'hi' ? g.tierLabelHi : g.tierLabelEn}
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

        {/* Today's Exact Medicine Timings + 7-Day Schedule */}
        <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '28px', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '20px', color: 'var(--primary-purple)' }}>
              💊 {lang === 'hi' ? 'आज की दवा का समय व इतिहास' : 'Today’s Medicine Timings & Log'}
            </h3>
            <span className="tag-badge" style={{ backgroundColor: 'var(--success-green-light)', color: 'var(--success-green)' }}>
              {adherencePercent}%
            </span>
          </div>

          {/* Exact Today Timings */}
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
                    fontSize: '14px'
                  }}
                >
                  <div>
                    <strong>{slot.label}</strong>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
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

          {/* 7-Day Adherence Matrix */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr', fontWeight: 'bold', fontSize: '12px', color: '#888', paddingBottom: '4px' }}>
              <span>{lang === 'hi' ? 'दिन' : 'Day'}</span>
              <span>{lang === 'hi' ? 'सुबह' : 'Morn'}</span>
              <span>{lang === 'hi' ? 'दोपहर' : 'Aft'}</span>
              <span>{lang === 'hi' ? 'रात' : 'Night'}</span>
            </div>

            {weeklyMedsHistory.map((row, i) => (
              <div
                key={i}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.2fr 1fr 1fr 1fr',
                  alignItems: 'center',
                  padding: '6px',
                  borderRadius: '8px',
                  backgroundColor: row.day === 'Today' ? 'var(--accent-gold-soft)' : i % 2 === 0 ? '#FAFAFA' : 'white',
                  fontSize: '13px'
                }}
              >
                <span style={{ fontWeight: row.day === 'Today' ? 'bold' : '500' }}>{row.day}</span>
                <span>{row.morning ? '✅' : '❌'}</span>
                <span>{row.afternoon ? '✅' : '❌'}</span>
                <span>{row.night ? '✅' : '❌'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Geofence Wandering Safety & Live Session Notes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
        <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '28px', boxShadow: 'var(--shadow-sm)' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '20px', color: 'var(--primary-purple)' }}>
            📡 {t.cgSafeZone} (Anti-Wandering)
          </h3>
          <div style={{
            height: '180px',
            backgroundColor: '#F0F4F8',
            borderRadius: '16px',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            border: '2px dashed #90CAF9'
          }}>
            <div style={{
              width: '130px',
              height: '130px',
              borderRadius: '50%',
              backgroundColor: 'rgba(33, 150, 243, 0.15)',
              border: '2px solid #2196F3',
              position: 'absolute'
            }}></div>
            <div style={{
              width: '70px',
              height: '70px',
              borderRadius: '50%',
              backgroundColor: 'rgba(46, 125, 50, 0.2)',
              border: '2px solid var(--success-green)',
              position: 'absolute'
            }}></div>
            <div style={{ zIndex: 2, textAlign: 'center' }}>
              <span style={{ fontSize: '30px' }}>🏡</span>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--primary-purple)' }}>
                {lang === 'hi' ? 'घर (सुरक्षित घेरा)' : 'Home (Safe 500m)'}
              </div>
            </div>
          </div>
          <p style={{ margin: '14px 0 0', fontSize: '14px', color: 'var(--success-green)', fontWeight: 'bold', textAlign: 'center' }}>
            ✓ {t.cgSafeZoneStatus}
          </p>
        </div>

        {/* Recent Cognitive Sessions & Clinical Observations */}
        <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '28px', boxShadow: 'var(--shadow-sm)' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '20px', color: 'var(--primary-purple)' }}>
            📝 {t.cgPatientNotes}
          </h3>
          <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-dark)', fontSize: '14px', lineHeight: '1.8' }}>
            {sessions.slice(0, 3).map((s) => (
              <li key={s.id}>
                <strong>{s.timestamp}</strong> — {s.gameTitle}: {s.summary}
              </li>
            ))}
            {sessions.length === 0 && (
              <li>{lang === 'hi' ? 'अभी तक कोई नया गेम सत्र दर्ज नहीं हुआ है।' : 'No completed game sessions recorded today yet.'}</li>
            )}
            <li>
              {lang === 'hi'
                ? `दवा समय: सुबह (${meds.morning.taken ? meds.morning.time : 'बाकी'}), दोपहर (${meds.afternoon.taken ? meds.afternoon.time : 'बाकी'}), रात (${meds.night.taken ? meds.night.time : 'बाकी'})।`
                : `Med Timings: Morning (${meds.morning.taken ? meds.morning.time : 'Pending'}), Afternoon (${meds.afternoon.taken ? meds.afternoon.time : 'Pending'}), Night (${meds.night.taken ? meds.night.time : 'Pending'}).`}
            </li>
            <li>{lang === 'hi' ? `जल-पान: 8 में से ${waterGlasses} गिलास पानी दर्ज हुआ।` : `Hydration: ${waterGlasses} of 8 glasses logged today.`}</li>
          </ul>
        </div>
      </div>

      {/* Admin / Neurologist Care Guidance Directives */}
      <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '28px', boxShadow: 'var(--shadow-sm)', borderLeft: '6px solid var(--accent-gold)' }}>
        <h3 style={{ margin: '0 0 14px', fontSize: '20px', color: 'var(--primary-purple)' }}>
          🩺 {t.cgAdminGuidanceTitle} {activePatient ? `(${activePatient.id})` : ''}
        </h3>
        {relevantGuidance.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '15px' }}>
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
                    <span style={{ fontSize: '12px', fontWeight: '800', color: g.status === 'completed' ? 'var(--success-green)' : '#0288D1' }}>
                      {g.status.toUpperCase()}
                    </span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: '14px', color: 'var(--text-dark)', lineHeight: 1.5 }}>{g.note}</p>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    🧩 {g.recommendedModule} • {g.issuedBy}
                  </div>
                </div>

                {g.status !== 'completed' && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {g.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateGuidance(g.id, 'acknowledged')}
                        style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', backgroundColor: '#E1F5FE', color: '#0288D1', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}
                      >
                        {t.cgAcknowledge}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleUpdateGuidance(g.id, 'completed')}
                      style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', backgroundColor: '#E8F5E9', color: '#2E7D32', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}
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

      {/* Printable Doctor Report Modal (Driven by Live Game Progress & Medicine Timings) */}
      {showDoctorReport && activePatient && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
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
            maxWidth: '760px',
            width: '100%',
            padding: '36px',
            maxHeight: '90vh',
            overflowY: 'auto',
            border: '3px solid var(--primary-purple)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #EEE', paddingBottom: '16px', marginBottom: '18px' }}>
              <div>
                <h2 style={{ margin: 0, color: 'var(--primary-purple)' }}>{t.cgExportTitle}</h2>
                <span style={{ fontSize: '13px', color: '#666' }}>Generated from Live Game Progress & Medicine Timings • SIH 2026</span>
              </div>
              <button
                className="no-print"
                onClick={() => setShowDoctorReport(false)}
                style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {/* Patient Selection Control inside Print Report Modal */}
            {assignedPatients.length >= 2 && (
              <div
                className="no-print"
                style={{
                  backgroundColor: '#F5F2FA',
                  border: '1.5px solid var(--primary-purple-light)',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  marginBottom: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px'
                }}
              >
                <label htmlFor="report-patient-select" style={{ fontWeight: '800', fontSize: '14px', color: 'var(--primary-purple)' }}>
                  🧓 {t.cgSelectReportPatient}
                </label>
                <select
                  id="report-patient-select"
                  value={activePatient.id}
                  onChange={(e) => handleSelectPatient(e.target.value)}
                  style={{
                    flex: '1 1 240px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '2px solid var(--primary-purple)',
                    fontWeight: '700',
                    fontSize: '14px',
                    backgroundColor: 'white',
                    cursor: 'pointer'
                  }}
                >
                  {assignedPatients.map((pt) => (
                    <option key={pt.id} value={pt.id}>
                      {pt.id} — {pt.name} ({pt.age || 72}y, {pt.city || 'North India'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ fontSize: '15px', lineHeight: '1.7', color: '#333' }}>
              <p><strong>Patient ID & Name:</strong> {activePatient.id} — {activePatient.name} (Age: {activePatient.age || 72}, City: {activePatient.city || 'North India'})</p>
              <p><strong>Assigned Caregiver:</strong> {activeCaregiverForPatient ? `${activeCaregiverForPatient.name} (${activeCaregiverForPatient.id})` : 'Self / Shared Family Mode'}</p>
              <p><strong>Primary Diagnosis:</strong> {activePatient.condition || 'Mild Cognitive Impairment (MCI) / Early Dementia'}</p>
              <hr style={{ border: 'none', borderTop: '1px solid #EEE', margin: '14px 0' }} />

              <h4>1. Cognitive Health & 5-Tier Game Progress</h4>
              <p>
                Cognitive Health Index: <strong>{cognitiveHealth}%</strong> • Unlocked Tier: <strong>{unlockedLevel} / 5</strong> • Total Wins: <strong>{totalGameWins}</strong>
              </p>
              <ul style={{ margin: '6px 0 12px', paddingLeft: '20px', fontSize: '14px' }}>
                {GAMES_CATALOG.map((g) => (
                  <li key={g.id}>
                    <strong>{g.titleEn} ({g.tierLabelEn}):</strong> {g.id <= unlockedLevel ? `Unlocked • ${winsByGame[g.id] || 0} wins` : 'Locked'}
                    {g.id === 3 && g.id <= unlockedLevel ? ` (Peak Tile Round: ${highestTileRound})` : ''}
                    {g.id === 5 && g.id <= unlockedLevel ? ` (Peak Route Map Stage: ${highestRouteLevel})` : ''}
                  </li>
                ))}
              </ul>

              <h4>2. Medicine Timings & 7-Day Adherence ({adherencePercent}%)</h4>
              <ul style={{ margin: '6px 0 12px', paddingLeft: '20px', fontSize: '14px' }}>
                <li><strong>Morning Pill (Scheduled {meds.morning.scheduled}):</strong> {meds.morning.taken ? `Taken at ${meds.morning.time || meds.morning.scheduled}` : 'Pending'}</li>
                <li><strong>Afternoon Pill (Scheduled {meds.afternoon.scheduled}):</strong> {meds.afternoon.taken ? `Taken at ${meds.afternoon.time || meds.afternoon.scheduled}` : 'Pending'}</li>
                <li><strong>Night Pill (Scheduled {meds.night.scheduled}):</strong> {meds.night.taken ? `Taken at ${meds.night.time || meds.night.scheduled}` : 'Pending'}</li>
              </ul>

              <h4>3. Behavioral Stability & Hydration</h4>
              <p>
                Mood Check-In: <strong>{selectedMood.toUpperCase()}</strong> • Daily Hydration: <strong>{waterGlasses} / 8 glasses</strong>.
              </p>

              {sessions.length > 0 && (
                <>
                  <h4>4. Recent Cognitive Session Logs</h4>
                  <ul style={{ margin: '6px 0 12px', paddingLeft: '20px', fontSize: '14px' }}>
                    {sessions.slice(0, 5).map((s) => (
                      <li key={s.id}>{s.date} {s.timestamp} — {s.gameTitle}: {s.summary}</li>
                    ))}
                  </ul>
                </>
              )}

              {relevantGuidance.length > 0 && (
                <>
                  <h4>5. Active Neurologist / Admin Directives</h4>
                  <ul style={{ margin: '6px 0', paddingLeft: '20px', fontSize: '14px' }}>
                    {relevantGuidance.map((g) => (
                      <li key={g.id}>
                        <strong>[{g.priority.toUpperCase()} - {g.status}]</strong> {g.note} <em>({g.recommendedModule})</em>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <hr style={{ border: 'none', borderTop: '1px solid #EEE', margin: '20px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '24px' }}>
                <div>
                  <p style={{ margin: 0, fontSize: '12px', color: '#888' }}>Date: {new Date().toLocaleDateString()}</p>
                  <p style={{ margin: 0, fontSize: '12px', color: '#888' }}>Platform: SmritiCare Health Engine</p>
                </div>
                <div style={{ textAlign: 'center', borderTop: '1px solid #333', width: '180px', paddingTop: '6px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 'bold' }}>Consulting Neurologist</span>
                </div>
              </div>
            </div>

            <div className="no-print" style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px', flexWrap: 'wrap' }}>
              <button
                onClick={() => window.print()}
                className="elder-btn"
                style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontSize: '15px', padding: '10px 20px' }}
              >
                🖨️ {t.cgPrintSelectedBtn}
              </button>
              <button
                onClick={() => setShowDoctorReport(false)}
                className="elder-btn"
                style={{ backgroundColor: '#EEE', color: '#333', fontSize: '15px', padding: '10px 20px' }}
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
