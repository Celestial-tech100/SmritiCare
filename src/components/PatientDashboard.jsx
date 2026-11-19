import React from 'react';
import { sound } from '../utils/audio';
import { speech } from '../utils/speech';

export default function PatientDashboard({
  t,
  lang,
  meds,
  setMeds,
  waterGlasses,
  setWaterGlasses,
  selectedMood,
  setSelectedMood,
  highestRound,
  onStartGame
}) {
  // Time of day greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 12) return t.greetingMorning;
    if (hour >= 12 && hour < 17) return t.greetingAfternoon;
    if (hour >= 17 && hour < 21) return t.greetingEvening;
    return t.greetingNight;
  };

  const toggleMed = (slot) => {
    sound.playPillCheck();
    const updated = { ...meds, [slot]: !meds[slot] };
    setMeds(updated);

    const slotName = slot === 'morning' ? t.morningMeds : slot === 'afternoon' ? t.afternoonMeds : t.nightMeds;
    const statusMsg = updated[slot] ? `${slotName} ली गई। बहुत अच्छा!` : `${slotName} बाकी है।`;
    speech.speak(statusMsg, lang);
  };

  const addWater = () => {
    if (waterGlasses < 8) {
      sound.playWaterDrop();
      const nextCount = waterGlasses + 1;
      setWaterGlasses(nextCount);
      speech.speak(`${nextCount} ${t.glassesDrank}. ${t.waterEncourage}`, lang);
    }
  };

  const handleMoodSelect = (moodKey, moodLabel) => {
    sound.playCardFlip();
    setSelectedMood(moodKey);
    speech.speak(`${moodLabel}. ${t.moodSaved}`, lang);
  };

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* Welcome Banner */}
      <div style={{
        background: 'linear-gradient(135deg, white 0%, var(--accent-gold-soft) 100%)',
        padding: '28px 36px',
        borderRadius: '24px',
        border: '2px solid var(--accent-gold)',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <h2 style={{
            margin: '0 0 6px',
            fontSize: 'clamp(28px, 4.5vw, 38px)',
            color: 'var(--primary-purple)',
            fontWeight: '800'
          }}>
            {getGreeting()}
          </h2>
          <p style={{ margin: 0, fontSize: 'clamp(18px, 2.2vw, 22px)', color: 'var(--text-muted)' }}>
            {new Date().toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-US', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })}
          </p>
        </div>

        <div style={{
          backgroundColor: 'white',
          padding: '12px 20px',
          borderRadius: '16px',
          border: '2px solid var(--primary-purple-light)',
          textAlign: 'center'
        }}>
          <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--primary-purple)', display: 'block' }}>
            {lang === 'hi' ? 'दिमागी दौर' : 'Brain Training'}
          </span>
          <span style={{ fontSize: '26px', fontWeight: '800', color: 'var(--accent-gold)' }}>
            ★ {lang === 'hi' ? `दौर ${highestRound}` : `Round ${highestRound}`}
          </span>
        </div>
      </div>

      {/* Daily Routine Trackers (Meds, Water, Mood) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
        
        {/* Medicine Pill Box */}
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
              <h3 style={{ margin: 0, fontSize: '22px', color: 'var(--primary-purple)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>💊</span> {t.medicinesTitle}
              </h3>
              <span className="tag-badge" style={{ backgroundColor: 'var(--accent-gold-soft)', color: 'var(--accent-gold)' }}>
                {lang === 'hi' ? 'दैनिक खुराक' : 'Daily Doses'}
              </span>
            </div>

            <p style={{ fontSize: '15px', color: 'var(--text-muted)', margin: '0 0 16px' }}>
              {t.tapToToggleMed}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[
                { key: 'morning', label: t.morningMeds, time: '8:00 AM' },
                { key: 'afternoon', label: t.afternoonMeds, time: '1:30 PM' },
                { key: 'night', label: t.nightMeds, time: '8:30 PM' }
              ].map((dose) => {
                const isTaken = meds[dose.key];
                return (
                  <div
                    key={dose.key}
                    onClick={() => toggleMed(dose.key)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 18px',
                      borderRadius: '16px',
                      backgroundColor: isTaken ? 'var(--success-green-light)' : '#FAFAFA',
                      border: isTaken ? '2px solid var(--success-green)' : '2px solid #E4E4E4',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 'bold', fontSize: '18px', color: 'var(--text-dark)' }}>
                        {dose.label}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                        🕒 {dose.time}
                      </div>
                    </div>

                    <div style={{
                      backgroundColor: isTaken ? 'var(--success-green)' : '#DCDCDC',
                      color: 'white',
                      padding: '6px 16px',
                      borderRadius: '12px',
                      fontWeight: 'bold',
                      fontSize: '15px'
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
              <h3 style={{ margin: 0, fontSize: '22px', color: 'var(--primary-purple)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>💧</span> {t.waterTitle}
              </h3>
              <span className="tag-badge" style={{ backgroundColor: '#E1F5FE', color: '#0288D1' }}>
                {waterGlasses} / 8 {t.glassesDrank}
              </span>
            </div>

            <p style={{ fontSize: '15px', color: 'var(--text-muted)', margin: '0 0 16px' }}>
              {t.waterEncourage}
            </p>

            {/* Droplet visualization */}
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
                    fontSize: '28px',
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
            onClick={addWater}
            className="elder-btn"
            style={{
              backgroundColor: '#0288D1',
              color: 'white',
              width: '100%',
              fontSize: '18px'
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
              <h3 style={{ margin: 0, fontSize: '22px', color: 'var(--primary-purple)', display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                    onClick={() => handleMoodSelect(mood.key, mood.label)}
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
                    <span style={{ fontSize: '32px' }}>{mood.icon}</span>
                    <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-dark)' }}>
                      {mood.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center' }}>
            {t.moodSaved}
          </p>
        </div>
      </div>

      {/* Cognitive Hub Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <h2 style={{
            fontSize: 'clamp(26px, 4vw, 34px)',
            color: 'var(--primary-purple)',
            margin: 0,
            fontWeight: '800'
          }}>
            🧠 {t.cognitiveHubTitle}
          </h2>
          <span style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontWeight: 'bold', padding: '6px 14px', borderRadius: '20px', fontSize: '14px' }}>
            3 {lang === 'hi' ? 'सक्रिय अभ्यास' : 'Active Modules'}
          </span>
        </div>
        <p style={{ fontSize: '18px', color: 'var(--text-muted)', margin: 0 }}>
          {t.cognitiveHubSubtitle}
        </p>
      </div>

      {/* Cognitive Games Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '28px' }}>
        
        {/* Card 1: Smriti Mel (Tile Match) */}
        <div
          onClick={() => {
            sound.playCardFlip();
            onStartGame('smritimel');
          }}
          style={{
            backgroundColor: 'white',
            borderRadius: '26px',
            padding: '36px 30px',
            border: '3px solid var(--primary-purple)',
            boxShadow: 'var(--shadow-md)',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            transition: 'all 0.25s',
            minHeight: '260px'
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <span style={{ fontSize: '48px' }}>🧩</span>
              <span className="tag-badge" style={{ backgroundColor: 'var(--primary-purple)', color: 'white' }}>
                {t.game1Badge}
              </span>
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: '26px', color: 'var(--primary-purple)', fontWeight: '800' }}>
              {t.game1Title}
            </h3>
            <p style={{ margin: 0, fontSize: '18px', color: 'var(--text-muted)' }}>
              {t.game1Desc}
            </p>
          </div>

          <div style={{
            marginTop: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #EEE',
            paddingTop: '16px'
          }}>
            <span style={{ fontSize: '16px', fontWeight: 'bold', color: 'var(--accent-gold)' }}>
              ★ {lang === 'hi' ? `उच्चतम: दौर ${highestRound}` : `Best: Round ${highestRound}`}
            </span>
            <span style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--primary-purple)' }}>
              {lang === 'hi' ? 'खेलें ➡️' : 'Play ➡️'}
            </span>
          </div>
        </div>

        {/* Card 2: Tasveer Pehchano (Family Vault) */}
        <div
          onClick={() => {
            sound.playCardFlip();
            onStartGame('tasveer');
          }}
          style={{
            backgroundColor: 'white',
            borderRadius: '26px',
            padding: '36px 30px',
            border: '3px solid var(--accent-gold)',
            boxShadow: 'var(--shadow-md)',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            transition: 'all 0.25s',
            minHeight: '260px'
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <span style={{ fontSize: '48px' }}>📸</span>
              <span className="tag-badge" style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)' }}>
                {t.game2Badge}
              </span>
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: '26px', color: 'var(--text-dark)', fontWeight: '800' }}>
              {t.game2Title}
            </h3>
            <p style={{ margin: 0, fontSize: '18px', color: 'var(--text-muted)' }}>
              {t.game2Desc}
            </p>
          </div>

          <div style={{
            marginTop: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #EEE',
            paddingTop: '16px'
          }}>
            <span style={{ fontSize: '16px', fontWeight: 'bold', color: 'var(--success-green)' }}>
              ❤️ {lang === 'hi' ? 'पारिवारिक यादें' : 'Family Memories'}
            </span>
            <span style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--primary-purple)' }}>
              {lang === 'hi' ? 'देखें ➡️' : 'Explore ➡️'}
            </span>
          </div>
        </div>

        {/* Card 3: Din-Charya (Step Sequencer) */}
        <div
          onClick={() => {
            sound.playCardFlip();
            onStartGame('dincharya');
          }}
          style={{
            backgroundColor: 'white',
            borderRadius: '26px',
            padding: '36px 30px',
            border: '3px solid var(--success-green)',
            boxShadow: 'var(--shadow-md)',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            transition: 'all 0.25s',
            minHeight: '260px'
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <span style={{ fontSize: '48px' }}>🌅</span>
              <span className="tag-badge" style={{ backgroundColor: 'var(--success-green)', color: 'white' }}>
                {t.game3Badge}
              </span>
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: '26px', color: 'var(--text-dark)', fontWeight: '800' }}>
              {t.game3Title}
            </h3>
            <p style={{ margin: 0, fontSize: '18px', color: 'var(--text-muted)' }}>
              {t.game3Desc}
            </p>
          </div>

          <div style={{
            marginTop: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #EEE',
            paddingTop: '16px'
          }}>
            <span style={{ fontSize: '16px', fontWeight: 'bold', color: 'var(--primary-purple)' }}>
              🧩 {lang === 'hi' ? 'क्रम अभ्यास' : 'Sequence Logic'}
            </span>
            <span style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--primary-purple)' }}>
              {lang === 'hi' ? 'सजाएं ➡️' : 'Arrange ➡️'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
