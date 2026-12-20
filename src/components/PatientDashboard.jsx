import { useState } from 'react';
import { sound } from '../utils/audio';
import { speech } from '../utils/speech';
import { GAMES_CATALOG, computePatientOverallStats, getOverdueMedSlots } from '../utils/patientProgress';
import { getCarePlanMeta, hasPlanAccess } from '../utils/billing';
import TenureImprovementCard from './TenureImprovementCard';
import MedicineListCard from './MedicineListCard';
import LiveGpsCard from './LiveGpsCard';
import SoothingMusicCard from './SoothingMusicCard';

function getRequiredPlanTierForGame(gameId) {
  if (gameId >= 5) return 'clinic'; // Game 5 requires Complete (clinic) plan
  if (gameId >= 3) return 'pro'; // Games 3 & 4 require Pro plan (or higher)
  return 'basic';
}

export default function PatientDashboard({
  t,
  lang,
  carePlan = 'Smriti Basic',
  patientId,
  patientJoinedDate,
  patientProgress,
  onToggleMed,
  onAddWater,
  onSelectMood,
  onStartGame,
  onOpenBilling
}) {
  const [lockMessage, setLockMessage] = useState('');
  const [lockNeedsUpgrade, setLockNeedsUpgrade] = useState(false);
  const currentPlanMeta = getCarePlanMeta(carePlan);
  const overallStats = computePatientOverallStats(patientProgress, patientJoinedDate);
  const overdueSlots = getOverdueMedSlots(patientProgress.meds, 30);
  const medicines = Array.isArray(patientProgress.medicines) ? patientProgress.medicines : [];

  const {
    meds,
    waterGlasses,
    selectedMood,
    cognitiveHealth,
    unlockedLevel,
    highestTileRound,
    winsByGame
  } = patientProgress;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 12) return t.greetingMorning;
    if (hour >= 12 && hour < 17) return t.greetingAfternoon;
    if (hour >= 17 && hour < 21) return t.greetingEvening;
    return t.greetingNight;
  };

  const handleMedClick = (slot) => {
    sound.playPillCheck();
    const wasTaken = meds[slot].taken;
    onToggleMed(slot);
    const slotName = slot === 'morning' ? t.morningMeds : slot === 'afternoon' ? t.afternoonMeds : t.nightMeds;
    const statusMsg = !wasTaken
      ? (lang === 'hi' ? `${slotName} ली गई। बहुत अच्छा!` : `${slotName} marked taken. Great job!`)
      : (lang === 'hi' ? `${slotName} बाकी है।` : `${slotName} marked pending.`);
    speech.speak(statusMsg, lang);
  };

  const handleWaterClick = () => {
    if (waterGlasses < 8) {
      sound.playWaterDrop();
      onAddWater();
      speech.speak(`${waterGlasses + 1} ${t.glassesDrank}. ${t.waterEncourage}`, lang);
    }
  };

  const handleMoodClick = (moodKey, moodLabel) => {
    sound.playCardFlip();
    onSelectMood(moodKey);
    speech.speak(`${moodLabel}. ${t.moodSaved}`, lang);
  };

  const getGameAccess = (game) => {
    const reqTier = getRequiredPlanTierForGame(game.id);
    const planAllowed = hasPlanAccess(carePlan, reqTier);
    const levelUnlocked = game.id <= unlockedLevel;
    const requiredPlanLabel = reqTier === 'clinic' ? 'Neuro-Clinic Complete' : 'Family Care Pro';
    return {
      planAllowed,
      levelUnlocked,
      isUnlocked: planAllowed && levelUnlocked,
      reqTier,
      requiredPlanLabel
    };
  };

  const handleGameCardClick = (game) => {
    const { planAllowed, levelUnlocked, requiredPlanLabel } = getGameAccess(game);
    if (!planAllowed) {
      sound.playGentleMiss();
      const msg = lang === 'hi'
        ? `🔒 "${game.titleHi}" खेलने के लिए "${requiredPlanLabel}" प्लान सब्सक्राइब करें।`
        : `🔒 Upgrade to "${requiredPlanLabel}" plan to unlock "${game.titleEn}".`;
      setLockMessage(msg);
      setLockNeedsUpgrade(true);
      speech.speak(msg, lang);
      return;
    }
    if (!levelUnlocked) {
      sound.playGentleMiss();
      const prevGame = GAMES_CATALOG.find((g) => g.id === game.id - 1);
      const prevTitle = prevGame ? (lang === 'hi' ? prevGame.titleHi : prevGame.titleEn) : `Game ${game.id - 1}`;
      const msg = game.id === 4
        ? (lang === 'hi'
            ? `🔒 खेल 4 खोलने के लिए "${prevTitle}" का कम से कम स्तर 5 (Level 5) पूरा करें!`
            : `🔒 Complete at least till Level 5 of "${prevTitle}" to unlock Game 4!`)
        : (lang === 'hi'
            ? `🔒 पहले "${prevTitle}" जीतकर अपना स्वास्थ्य स्कोर बढ़ाएं, फिर यह खेल खुलेगा!`
            : `🔒 Win "${prevTitle}" to boost your Cognitive Health and unlock this game!`);
      setLockMessage(msg);
      setLockNeedsUpgrade(false);
      speech.speak(msg, lang);
      return;
    }
    setLockMessage('');
    setLockNeedsUpgrade(false);
    sound.playCardFlip();
    onStartGame(game.key);
  };

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '30px' }}>

      {/* Welcome & Cognitive Health Banner */}
      <div style={{
        background: 'linear-gradient(135deg, white 0%, var(--accent-gold-soft) 100%)',
        padding: '28px 34px',
        borderRadius: '24px',
        border: '2px solid var(--accent-gold)',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '20px'
      }}>
        <div style={{ flex: '1 1 300px' }}>
          <h2 style={{
            margin: '0 0 6px',
            fontSize: 'calc(clamp(26px, 4vw, 36px) * var(--font-scale))',
            color: 'var(--primary-purple)',
            fontWeight: '800'
          }}>
            {getGreeting()}
          </h2>
          <p style={{ margin: 0, fontSize: 'calc(clamp(16px, 2vw, 20px) * var(--font-scale))', color: 'var(--text-muted)' }}>
            {new Date().toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-US', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })}
          </p>
        </div>

        {/* Cognitive Health & Unlock Progress Meter */}
        <div style={{
          backgroundColor: 'white',
          padding: '16px 22px',
          borderRadius: '18px',
          border: '2px solid var(--primary-purple-light)',
          minWidth: '260px',
          flex: '0 1 340px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '800', color: 'var(--primary-purple)' }}>
              🧠 {lang === 'hi' ? 'संज्ञानात्मक स्वास्थ्य स्कोर' : 'Cognitive Health Score'}
            </span>
            <span style={{ fontSize: 'calc(20px * var(--font-scale))', fontWeight: '800', color: 'var(--success-green)' }}>
              {cognitiveHealth}%
            </span>
          </div>
          <div style={{ height: '12px', backgroundColor: '#EDE9FE', borderRadius: '999px', overflow: 'hidden', marginBottom: '8px' }}>
            <div style={{
              width: `${cognitiveHealth}%`,
              height: '100%',
              background: 'linear-gradient(90deg, var(--primary-purple) 0%, var(--accent-gold) 65%, var(--success-green) 100%)',
              borderRadius: '999px',
              transition: 'width 0.4s ease'
            }} />
          </div>
          <div style={{ fontSize: 'calc(12px * var(--font-scale))', fontWeight: '700', color: 'var(--text-muted)' }}>
            🔓 {unlockedLevel} / 5 {lang === 'hi' ? 'खेल खुले हैं (जीतकर अगले खोलें)' : 'Games Unlocked (Win to unlock next)'}
          </div>
        </div>
      </div>

      {/* Missed-Dose Overdue Warning Banner */}
      {overdueSlots.length > 0 && (
        <div style={{
          backgroundColor: '#FEF2F2',
          border: '2px solid #DC2626',
          borderRadius: '20px',
          padding: '16px 22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div style={{ color: '#991B1B', fontWeight: '800', fontSize: 'calc(16px * var(--font-scale))' }}>
            ⚠️ {lang === 'hi' ? 'दवा का समय निकल गया है:' : 'Missed Dose Reminder:'}{' '}
            {overdueSlots.map((s) => `${lang === 'hi' ? s.labelHi : s.labelEn} (${s.scheduled})`).join(' • ')}
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {overdueSlots.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => handleMedClick(s.key)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: 'var(--success-green)',
                  color: 'white',
                  fontWeight: '800',
                  fontSize: 'calc(14px * var(--font-scale))',
                  cursor: 'pointer'
                }}
              >
                ✓ {lang === 'hi' ? `${s.labelHi} ली` : `Mark ${s.labelEn} Taken`}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SmritiCare Tenure & Overall Improvement Card */}
      <TenureImprovementCard stats={overallStats} lang={lang} compact />

      {/* Daily Routine Trackers (Meds with Timings, Water, Mood) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '24px' }}>

        {/* Medicine Pill Box with Timings */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '24px',
          padding: '28px',
          boxShadow: 'var(--shadow-sm)',
          border: '2px solid #E0E0E0',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: 'calc(22px * var(--font-scale))', color: 'var(--primary-purple)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>💊</span> {t.medicinesTitle}
              </h3>
              <span className="tag-badge" style={{ backgroundColor: 'var(--accent-gold-soft)', color: '#B45309' }}>
                {lang === 'hi' ? 'समय सहित' : 'Timed Doses'}
              </span>
            </div>

            <p style={{ fontSize: 'calc(15px * var(--font-scale))', color: 'var(--text-muted)', margin: '0 0 16px' }}>
              {t.tapToToggleMed}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[
                { key: 'morning', label: t.morningMeds },
                { key: 'afternoon', label: t.afternoonMeds },
                { key: 'night', label: t.nightMeds }
              ].map((dose) => {
                const slotData = meds[dose.key];
                const isTaken = slotData.taken;
                const slotMeds = medicines.filter((m) => m.slot === dose.key);
                const firstStripPhoto = slotMeds.find((m) => Boolean(m.stripImageData))?.stripImageData || '';
                const isOverdue = overdueSlots.some((o) => o.key === dose.key);
                return (
                  <div
                    key={dose.key}
                    onClick={() => handleMedClick(dose.key)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 18px',
                      borderRadius: '16px',
                      backgroundColor: isTaken ? 'var(--success-green-light)' : isOverdue ? '#FEF2F2' : '#FAFAFA',
                      border: isTaken ? '2px solid var(--success-green)' : isOverdue ? '2px solid #DC2626' : '2px solid #E4E4E4',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      gap: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      {firstStripPhoto && (
                        <img
                          src={firstStripPhoto}
                          alt={dose.label}
                          style={{ width: '44px', height: '44px', borderRadius: '10px', objectFit: 'cover', border: '1.5px solid #CBD5E1', flexShrink: 0 }}
                        />
                      )}
                      <div>
                        <div style={{ fontWeight: 'bold', fontSize: 'calc(18px * var(--font-scale))', color: 'var(--text-dark)' }}>
                          {dose.label}
                        </div>
                        <div style={{ fontSize: 'calc(13px * var(--font-scale))', color: isOverdue ? '#B91C1C' : 'var(--text-muted)', fontWeight: isOverdue ? '700' : '400' }}>
                          🕒 {lang === 'hi' ? 'निर्धारित' : 'Scheduled'}: {slotData.scheduled}
                          {isTaken && slotData.time ? ` • ✅ ${slotData.time}` : isOverdue ? (lang === 'hi' ? ' • देरी हो गई' : ' • OVERDUE') : ''}
                        </div>
                      </div>
                    </div>

                    <div style={{
                      backgroundColor: isTaken ? 'var(--success-green)' : isOverdue ? '#DC2626' : '#DCDCDC',
                      color: isTaken || isOverdue ? 'white' : '#333',
                      padding: '6px 14px',
                      borderRadius: '12px',
                      fontWeight: 'bold',
                      fontSize: 'calc(14px * var(--font-scale))',
                      flexShrink: 0
                    }}>
                      {isTaken ? `✓ ${t.medTaken}` : `⏳ ${t.medPending}`}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Hydration Tracker (Jal-Paan) */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '24px',
          padding: '28px',
          boxShadow: 'var(--shadow-sm)',
          border: '2px solid #E0E0E0',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: 'calc(22px * var(--font-scale))', color: 'var(--primary-purple)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>💧</span> {t.waterTitle}
              </h3>
              <span className="tag-badge" style={{ backgroundColor: '#E1F5FE', color: '#0288D1' }}>
                {waterGlasses} / 8 {t.glassesDrank}
              </span>
            </div>

            <p style={{ fontSize: 'calc(15px * var(--font-scale))', color: 'var(--text-muted)', margin: '0 0 16px' }}>
              {t.waterEncourage}
            </p>

            <div style={{
              display: 'flex',
              gap: '10px',
              flexWrap: 'wrap',
              marginBottom: '24px',
              padding: '12px',
              backgroundColor: '#F8FDFF',
              borderRadius: '16px',
              border: '1px solid #B3E5FC'
            }}>
              {Array.from({ length: 8 }).map((_, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: 'calc(28px * var(--font-scale))',
                    opacity: i < waterGlasses ? 1 : 0.25,
                    filter: i < waterGlasses ? 'drop-shadow(0 2px 4px rgba(2, 136, 209, 0.4))' : 'none',
                    transition: 'all 0.3s'
                  }}
                >
                  💧
                </span>
              ))}
            </div>
          </div>

          <button
            onClick={handleWaterClick}
            className="elder-btn"
            style={{
              backgroundColor: '#0288D1',
              color: 'white',
              width: '100%',
              fontSize: 'calc(18px * var(--font-scale))'
            }}
          >
            {t.addWater}
          </button>
        </div>

        {/* Sundowning / Mood Tracker */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '24px',
          padding: '28px',
          boxShadow: 'var(--shadow-sm)',
          border: '2px solid #E0E0E0',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: 'calc(22px * var(--font-scale))', color: 'var(--primary-purple)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>🪷</span> {t.moodTitle}
              </h3>
              <span className="tag-badge" style={{ backgroundColor: '#F3E5F5', color: 'var(--primary-purple)' }}>
                {lang === 'hi' ? 'दैनिक मनोदशा' : 'Mood'}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
              {[
                { key: 'calm', icon: '😊', label: t.moodCalm },
                { key: 'happy', icon: '😄', label: t.moodHappy },
                { key: 'tired', icon: '😐', label: t.moodTired },
                { key: 'anxious', icon: '😟', label: t.moodAnxious }
              ].map((mood) => {
                const isSelected = selectedMood === mood.key;
                return (
                  <button
                    key={mood.key}
                    onClick={() => handleMoodClick(mood.key, mood.label)}
                    style={{
                      padding: '14px 10px',
                      borderRadius: '16px',
                      backgroundColor: isSelected ? 'var(--accent-gold-soft)' : '#FAFAFA',
                      border: isSelected ? '2px solid var(--accent-gold)' : '2px solid #E0E0E0',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                      transition: 'all 0.2s'
                    }}
                  >
                    <span style={{ fontSize: 'calc(32px * var(--font-scale))' }}>{mood.icon}</span>
                    <span style={{ fontSize: 'calc(14px * var(--font-scale))', fontWeight: 'bold', color: 'var(--text-dark)' }}>
                      {mood.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p style={{ margin: 0, fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)', textAlign: 'center' }}>
            {t.moodSaved}
          </p>
        </div>
      </div>

      {/* Soothing Music & Bhajans (3 Calming Offline Tracks) */}
      <SoothingMusicCard lang={lang} />

      {/* Read-Only Medicine List & Pill Strip Photos for Patient & Family Check */}
      <MedicineListCard
        patientId={patientId}
        medicines={medicines}
        lang={lang}
        editable={false}
      />

      {/* Live GPS Safety Share Card for Patient */}
      <LiveGpsCard
        patientId={patientId}
        location={patientProgress.location}
        lang={lang}
        canSetHome={false}
      />

      {/* Progressive 5-Game Cognitive Suite */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
          <h2 style={{
            fontSize: 'calc(clamp(26px, 4vw, 34px) * var(--font-scale))',
            color: 'var(--primary-purple)',
            margin: 0,
            fontWeight: '800'
          }}>
            🧠 {t.cognitiveHubTitle}
          </h2>
          <span style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontWeight: 'bold', padding: '6px 14px', borderRadius: '20px', fontSize: 'calc(14px * var(--font-scale))' }}>
            {GAMES_CATALOG.filter((g) => getGameAccess(g).isUnlocked).length} / 5 {lang === 'hi' ? 'उपलब्ध' : 'Unlocked'} • {lang === 'hi' ? currentPlanMeta.nameHi : currentPlanMeta.nameEn}
          </span>
        </div>
        <p style={{ fontSize: 'calc(17px * var(--font-scale))', color: 'var(--text-muted)', margin: 0 }}>
          {lang === 'hi'
            ? 'खेल 1 से शुरू करें — आपका स्तर और आपका केयर प्लान दोनों तय करते हैं कि कौन से खेल खुलेंगे।'
            : 'Start at Beginner (Game 1) — games unlock based on both your level progress and your active care plan.'}
        </p>
      </div>

      {lockMessage && (
        <div style={{
          backgroundColor: '#FFF7ED',
          border: '2px solid #F59E0B',
          color: '#92400E',
          padding: '14px 20px',
          borderRadius: '16px',
          fontWeight: '700',
          fontSize: 'calc(16px * var(--font-scale))',
          textAlign: 'center',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          flexWrap: 'wrap'
        }}>
          <span>{lockMessage}</span>
          {lockNeedsUpgrade && onOpenBilling && (
            <button
              type="button"
              onClick={() => {
                sound.playCardFlip();
                onOpenBilling();
              }}
              style={{
                padding: '8px 16px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: 'var(--primary-purple)',
                color: 'white',
                fontWeight: '800',
                fontSize: 'calc(13px * var(--font-scale))',
                cursor: 'pointer'
              }}
            >
              💳 {lang === 'hi' ? 'प्लान अपग्रेड करें' : 'Upgrade Plan'}
            </button>
          )}
        </div>
      )}

      {/* All 5 Game Cards Grid (Beginner -> Intermediate -> Advanced -> Expert -> Master) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '22px' }}>
        {GAMES_CATALOG.map((game) => {
          const { planAllowed, levelUnlocked, isUnlocked, requiredPlanLabel } = getGameAccess(game);
          const wins = winsByGame[game.id] || 0;
          const prevGame = GAMES_CATALOG.find((g) => g.id === game.id - 1);

          return (
            <div
              key={game.id}
              onClick={() => handleGameCardClick(game)}
              style={{
                backgroundColor: isUnlocked ? 'white' : '#F3F4F6',
                borderRadius: '24px',
                padding: '28px 24px',
                border: isUnlocked ? `3px solid ${game.color}` : !planAllowed ? '2px dashed #F59E0B' : '2px dashed #CBD5E1',
                boxShadow: isUnlocked ? 'var(--shadow-md)' : 'none',
                cursor: isUnlocked ? 'pointer' : 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: '250px',
                opacity: isUnlocked ? 1 : 0.86,
                position: 'relative',
                transition: 'all 0.25s'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 'calc(44px * var(--font-scale))', filter: isUnlocked ? 'none' : 'grayscale(80%)' }}>
                    {isUnlocked ? game.icon : '🔒'}
                  </span>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    {!planAllowed && (
                      <span className="tag-badge" style={{ backgroundColor: '#FEF3C7', color: '#92400E', border: '1px solid #F59E0B', fontSize: 'calc(11px * var(--font-scale))' }}>
                        👑 {game.id === 5 ? 'Complete Plan' : 'Pro Plan'}
                      </span>
                    )}
                    <span className="tag-badge" style={{
                      backgroundColor: isUnlocked ? game.color : '#64748B',
                      color: 'white'
                    }}>
                      {lang === 'hi' ? game.tierLabelHi : game.tierLabelEn}
                    </span>
                  </div>
                </div>

                <h3 style={{ margin: '0 0 8px', fontSize: 'calc(22px * var(--font-scale))', color: isUnlocked ? 'var(--text-dark)' : '#475569', fontWeight: '800' }}>
                  {lang === 'hi' ? game.titleHi : game.titleEn}
                </h3>
                <p style={{ margin: 0, fontSize: 'calc(16px * var(--font-scale))', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {isUnlocked
                    ? (lang === 'hi' ? game.descHi : game.descEn)
                    : !planAllowed
                      ? (lang === 'hi'
                          ? `इस खेल को खोलने के लिए "${requiredPlanLabel}" प्लान आवश्यक है${!levelUnlocked && game.id === 4 ? ' और गेम 3 स्तर 5 पूरा करें।' : '।'}`
                          : `Requires "${requiredPlanLabel}" plan to unlock${!levelUnlocked && game.id === 4 ? ' (plus complete Game 3 Level 5).' : '.'}`)
                      : game.id === 4
                        ? (lang === 'hi'
                            ? `खेल 4 को खोलने के लिए "${prevGame?.titleHi}" में कम से कम स्तर 5 (Level 5) तक पूरा करें।`
                            : `Complete at least till Level 5 of "${prevGame?.titleEn}" to unlock Game 4.`)
                        : (lang === 'hi'
                            ? `खोलने के लिए "${prevGame?.titleHi}" जीतें।`
                            : `Complete "${prevGame?.titleEn}" to unlock this stage.`)}
                </p>
              </div>

              <div style={{
                marginTop: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderTop: '1px solid #E5E7EB',
                paddingTop: '14px'
              }}>
                <span style={{ fontSize: 'calc(14px * var(--font-scale))', fontWeight: '800', color: isUnlocked ? 'var(--success-green)' : !planAllowed ? '#B45309' : '#64748B' }}>
                  {isUnlocked
                    ? `🏆 ${wins} ${lang === 'hi' ? 'जीत' : wins === 1 ? 'Win' : 'Wins'}`
                    : !planAllowed
                      ? (lang === 'hi' ? 'अपग्रेड करें' : `Upgrade to ${game.id === 5 ? 'Complete' : 'Pro'}`)
                      : game.id === 4
                        ? (lang === 'hi'
                            ? `लॉक (${winsByGame[3] > 0 ? highestTileRound : 0}/5 स्तर)`
                            : `Locked (Lv ${winsByGame[3] > 0 ? highestTileRound : 0}/5)`)
                        : (lang === 'hi' ? 'लॉक किया गया' : 'Locked')}
                </span>
                <span style={{ fontSize: 'calc(16px * var(--font-scale))', fontWeight: '800', color: isUnlocked ? game.color : !planAllowed ? '#B45309' : '#64748B' }}>
                  {isUnlocked
                    ? (lang === 'hi' ? 'खेलें ➡️' : 'Play ➡️')
                    : '🔒'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
