import { useState } from 'react';
import {
  BEHAVIOR_TRIGGER_PRESETS,
  MEAL_OPTIONS,
  SLEEP_OPTIONS,
  TIME_OF_DAY_OPTIONS,
  addBehaviorLog,
  deleteBehaviorLog
} from '../utils/patientProgress';
import { sound } from '../utils/audio';

const SEVERITY_META = {
  calm: { labelEn: 'Calm', labelHi: 'शांत', color: '#166534', bg: '#DCFCE7' },
  mild: { labelEn: 'Mild', labelHi: 'हल्का', color: '#92400E', bg: '#FEF3C7' },
  moderate: { labelEn: 'Moderate', labelHi: 'मध्यम', color: '#C2410C', bg: '#FFEDD5' },
  urgent: { labelEn: 'Urgent', labelHi: 'गंभीर', color: '#991B1B', bg: '#FEE2E2' }
};

export default function BehaviorLogCard({
  patientId,
  patientName = '',
  behaviorLogs = [],
  lang = 'en',
  editable = false,
  loggedBy = 'Caregiver',
  onChanged
}) {
  const [timeOfDay, setTimeOfDay] = useState('evening_sundowning');
  const [sleepQuality, setSleepQuality] = useState('fair');
  const [mealQuality, setMealQuality] = useState('good');
  const [severity, setSeverity] = useState('mild');
  const [trigger, setTrigger] = useState('');
  const [behavior, setBehavior] = useState('');
  const [whatHelped, setWhatHelped] = useState('');
  const [showForm, setShowForm] = useState(editable);
  const [filterSundowning, setFilterSundowning] = useState(false);

  const logs = Array.isArray(behaviorLogs) ? behaviorLogs : [];
  const sundowningCount = logs.filter((l) => l.isSundowning || l.timeOfDay === 'evening_sundowning').length;
  const visibleLogs = filterSundowning
    ? logs.filter((l) => l.isSundowning || l.timeOfDay === 'evening_sundowning')
    : logs;

  const latestSleep = logs[0]?.sleepQuality || null;
  const latestMeal = logs[0]?.mealQuality || null;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!behavior.trim() && !trigger.trim() && !whatHelped.trim()) return;
    addBehaviorLog(patientId, {
      timeOfDay,
      isSundowning: timeOfDay === 'evening_sundowning',
      sleepQuality,
      mealQuality,
      severity,
      trigger: trigger.trim(),
      behavior: behavior.trim(),
      whatHelped: whatHelped.trim(),
      loggedBy
    });
    sound.playMatchSuccess();
    setTrigger('');
    setBehavior('');
    setWhatHelped('');
    if (onChanged) onChanged();
  };

  const handleDelete = (logId) => {
    deleteBehaviorLog(patientId, logId);
    if (onChanged) onChanged();
  };

  const pillBtn = (active, activeColor = '#4A2882', activeBg = '#F3E8FF') => ({
    padding: '7px 12px',
    borderRadius: '999px',
    border: active ? `2px solid ${activeColor}` : '1.5px solid #CBD5E1',
    backgroundColor: active ? activeBg : '#FFFFFF',
    color: active ? activeColor : '#475569',
    fontWeight: active ? '800' : '600',
    fontSize: 'calc(12.5px * var(--font-scale))',
    cursor: 'pointer'
  });

  return (
    <div style={{
      backgroundColor: 'white',
      borderRadius: '24px',
      padding: '26px',
      boxShadow: 'var(--shadow-sm)',
      border: '2px solid #FDE68A'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
        <div>
          <h3 style={{ margin: '0 0 4px', fontSize: 'calc(20px * var(--font-scale))', color: '#4A2882', display: 'flex', alignItems: 'center', gap: '8px' }}>
            🌇 {lang === 'hi' ? 'सनडाउनिंग व व्यवहार लॉग (नींद • भोजन)' : 'Sundowning & Behavior Log'}
          </h3>
          <p style={{ margin: 0, fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)' }}>
            {lang === 'hi'
              ? `${patientName ? `${patientName} के लिए ` : ''}कारण → व्यवहार → क्या मददगार रहा, साथ में नींद व भोजन की स्थिति दर्ज करें।`
              : `Track Trigger → Behavior → What Helped${patientName ? ` for ${patientName}` : ''}, plus sleep & meal quality.`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setFilterSundowning((v) => !v)}
            style={pillBtn(filterSundowning, '#B45309', '#FEF3C7')}
          >
            🌇 {lang === 'hi' ? `केवल सनडाउनिंग (${sundowningCount})` : `Sundowning Only (${sundowningCount})`}
          </button>
          {editable && (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              style={{
                padding: '8px 14px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: '#4A2882',
                color: 'white',
                fontWeight: '700',
                fontSize: 'calc(13px * var(--font-scale))',
                cursor: 'pointer'
              }}
            >
              {showForm ? (lang === 'hi' ? '− फ़ॉर्म छुपाएं' : '− Hide Form') : (lang === 'hi' ? '+ नया लॉग जोड़ें' : '+ Add Entry')}
            </button>
          )}
        </div>
      </div>

      {/* Quick Summary Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', marginBottom: '18px' }}>
        <div style={{ backgroundColor: '#FAF5FF', borderRadius: '14px', padding: '12px 14px', border: '1px solid #E9D5FF' }}>
          <div style={{ fontSize: 'calc(11.5px * var(--font-scale))', color: '#6B21A8', fontWeight: '700' }}>
            {lang === 'hi' ? 'कुल प्रविष्टियाँ' : 'TOTAL LOGS'}
          </div>
          <div style={{ fontSize: 'calc(22px * var(--font-scale))', fontWeight: '800', color: '#4A2882' }}>{logs.length}</div>
        </div>
        <div style={{ backgroundColor: '#FFFBEB', borderRadius: '14px', padding: '12px 14px', border: '1px solid #FDE68A' }}>
          <div style={{ fontSize: 'calc(11.5px * var(--font-scale))', color: '#92400E', fontWeight: '700' }}>
            {lang === 'hi' ? 'सनडाउनिंग मामले' : 'SUNDOWNING'}
          </div>
          <div style={{ fontSize: 'calc(22px * var(--font-scale))', fontWeight: '800', color: '#B45309' }}>{sundowningCount}</div>
        </div>
        <div style={{ backgroundColor: '#F0F9FF', borderRadius: '14px', padding: '12px 14px', border: '1px solid #BAE6FD' }}>
          <div style={{ fontSize: 'calc(11.5px * var(--font-scale))', color: '#0369A1', fontWeight: '700' }}>
            {lang === 'hi' ? 'ताज़ा नींद' : 'LATEST SLEEP'}
          </div>
          <div style={{ fontSize: 'calc(15px * var(--font-scale))', fontWeight: '800', color: '#0C4A6E', marginTop: '4px' }}>
            {latestSleep
              ? (() => {
                  const s = SLEEP_OPTIONS.find((x) => x.key === latestSleep);
                  return s ? `${s.icon} ${lang === 'hi' ? s.labelHi : s.labelEn}` : '—';
                })()
              : '—'}
          </div>
        </div>
        <div style={{ backgroundColor: '#F0FDF4', borderRadius: '14px', padding: '12px 14px', border: '1px solid #BBF7D0' }}>
          <div style={{ fontSize: 'calc(11.5px * var(--font-scale))', color: '#166534', fontWeight: '700' }}>
            {lang === 'hi' ? 'ताज़ा भोजन' : 'LATEST MEAL'}
          </div>
          <div style={{ fontSize: 'calc(15px * var(--font-scale))', fontWeight: '800', color: '#14532D', marginTop: '4px' }}>
            {latestMeal
              ? (() => {
                  const m = MEAL_OPTIONS.find((x) => x.key === latestMeal);
                  return m ? `${m.icon} ${lang === 'hi' ? m.labelHi : m.labelEn}` : '—';
                })()
              : '—'}
          </div>
        </div>
      </div>

      {/* Editable Entry Form (Caregiver) */}
      {editable && showForm && (
        <form
          onSubmit={handleAdd}
          style={{
            backgroundColor: '#FFFBEB',
            borderRadius: '18px',
            padding: '18px',
            border: '1.5px dashed #F59E0B',
            marginBottom: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px'
          }}
        >
          {/* Time of day + Severity */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 'calc(12.5px * var(--font-scale))', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                {lang === 'hi' ? 'समय' : 'Time of Day'}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {TIME_OF_DAY_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setTimeOfDay(opt.key)}
                    style={pillBtn(timeOfDay === opt.key, opt.key === 'evening_sundowning' ? '#B45309' : '#4A2882', opt.key === 'evening_sundowning' ? '#FEF3C7' : '#F3E8FF')}
                  >
                    {opt.icon} {lang === 'hi' ? opt.labelHi : opt.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 'calc(12.5px * var(--font-scale))', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                {lang === 'hi' ? 'तीव्रता' : 'Severity'}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {Object.entries(SEVERITY_META).map(([key, meta]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSeverity(key)}
                    style={pillBtn(severity === key, meta.color, meta.bg)}
                  >
                    {lang === 'hi' ? meta.labelHi : meta.labelEn}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sleep & Meal Quality */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 'calc(12.5px * var(--font-scale))', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                {lang === 'hi' ? 'नींद की गुणवत्ता' : 'Sleep Quality'}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {SLEEP_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSleepQuality(opt.key)}
                    style={pillBtn(sleepQuality === opt.key, opt.color, opt.bg)}
                  >
                    {opt.icon} {lang === 'hi' ? opt.labelHi : opt.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 'calc(12.5px * var(--font-scale))', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                {lang === 'hi' ? 'भोजन की स्थिति' : 'Meal Quality'}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {MEAL_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setMealQuality(opt.key)}
                    style={pillBtn(mealQuality === opt.key, opt.color, opt.bg)}
                  >
                    {opt.icon} {lang === 'hi' ? opt.labelHi : opt.labelEn}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Trigger presets + input */}
          <div>
            <div style={{ fontSize: 'calc(12.5px * var(--font-scale))', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
              {lang === 'hi' ? '1. कारण / ट्रिगर (Trigger)' : '1. Trigger (What happened before?)'}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
              {BEHAVIOR_TRIGGER_PRESETS.map((p) => {
                const label = lang === 'hi' ? p.labelHi : p.labelEn;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setTrigger((prev) => (prev ? `${prev}, ${label}` : label))}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '999px',
                      border: '1px solid #CBD5E1',
                      backgroundColor: 'white',
                      color: '#334155',
                      fontSize: 'calc(11.5px * var(--font-scale))',
                      cursor: 'pointer'
                    }}
                  >
                    + {label}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
              placeholder={lang === 'hi' ? 'जैसे: शाम का अंधेरा, तेज़ टीवी आवाज़...' : 'e.g., Dim evening lights, loud TV, missed nap...'}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #CBD5E1', fontSize: 'calc(13.5px * var(--font-scale))', boxSizing: 'border-box' }}
            />
          </div>

          {/* Behavior + What Helped */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: 'calc(12.5px * var(--font-scale))', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                {lang === 'hi' ? '2. व्यवहार (Behavior)' : '2. Behavior Observed'}
              </label>
              <input
                type="text"
                value={behavior}
                onChange={(e) => setBehavior(e.target.value)}
                placeholder={lang === 'hi' ? 'जैसे: बेचैनी, घर जाने की ज़िद...' : 'e.g., Restlessness, pacing, agitation...'}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #CBD5E1', fontSize: 'calc(13.5px * var(--font-scale))', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 'calc(12.5px * var(--font-scale))', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                {lang === 'hi' ? '3. क्या मददगार रहा (What Helped)' : '3. What Helped'}
              </label>
              <input
                type="text"
                value={whatHelped}
                onChange={(e) => setWhatHelped(e.target.value)}
                placeholder={lang === 'hi' ? 'जैसे: शांत भजन, गर्म चाय, रोशनी जलाई...' : 'e.g., Soft bhajan music, warm tea, turned lights on...'}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #CBD5E1', fontSize: 'calc(13.5px * var(--font-scale))', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              style={{
                padding: '10px 20px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: '#16A34A',
                color: 'white',
                fontWeight: '800',
                fontSize: 'calc(14px * var(--font-scale))',
                cursor: 'pointer'
              }}
            >
              💾 {lang === 'hi' ? 'व्यवहार लॉग सेव करें' : 'Save Behavior Log'}
            </button>
          </div>
        </form>
      )}

      {/* Logged Entries List */}
      {visibleLogs.length === 0 ? (
        <div style={{ padding: '18px', borderRadius: '14px', backgroundColor: '#F8FAFC', color: '#64748B', textAlign: 'center', fontSize: 'calc(13.5px * var(--font-scale))' }}>
          {lang === 'hi'
            ? 'अभी तक कोई सनडाउनिंग या व्यवहार लॉग दर्ज नहीं हुआ है।'
            : 'No sundowning or behavior entries logged yet.'}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '360px', overflowY: 'auto' }}>
          {visibleLogs.slice(0, 20).map((entry) => {
            const tMeta = TIME_OF_DAY_OPTIONS.find((x) => x.key === entry.timeOfDay) || TIME_OF_DAY_OPTIONS[2];
            const sMeta = SLEEP_OPTIONS.find((x) => x.key === entry.sleepQuality);
            const mMeta = MEAL_OPTIONS.find((x) => x.key === entry.mealQuality);
            const sev = SEVERITY_META[entry.severity] || SEVERITY_META.mild;
            return (
              <div
                key={entry.id}
                style={{
                  borderRadius: '14px',
                  padding: '14px 16px',
                  backgroundColor: entry.isSundowning ? '#FFFBEB' : '#F8FAFC',
                  border: entry.isSundowning ? '1.5px solid #FDE68A' : '1px solid #E2E8F0'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <span style={{ fontWeight: '800', fontSize: 'calc(13px * var(--font-scale))', color: '#1E293B' }}>
                      {tMeta.icon} {entry.date} • {entry.time}
                    </span>
                    <span style={{ backgroundColor: sev.bg, color: sev.color, padding: '2px 8px', borderRadius: '999px', fontSize: 'calc(11.5px * var(--font-scale))', fontWeight: '800' }}>
                      {lang === 'hi' ? sev.labelHi : sev.labelEn}
                    </span>
                    {sMeta && (
                      <span style={{ backgroundColor: sMeta.bg, color: sMeta.color, padding: '2px 8px', borderRadius: '999px', fontSize: 'calc(11px * var(--font-scale))', fontWeight: '700' }}>
                        {sMeta.icon} {lang === 'hi' ? sMeta.labelHi : sMeta.labelEn}
                      </span>
                    )}
                    {mMeta && (
                      <span style={{ backgroundColor: mMeta.bg, color: mMeta.color, padding: '2px 8px', borderRadius: '999px', fontSize: 'calc(11px * var(--font-scale))', fontWeight: '700' }}>
                        {mMeta.icon} {lang === 'hi' ? mMeta.labelHi : mMeta.labelEn}
                      </span>
                    )}
                  </div>
                  {editable && (
                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                      title={lang === 'hi' ? 'हटाएं' : 'Delete'}
                      style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', fontSize: 'calc(15px * var(--font-scale))' }}
                    >
                      🗑️
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px', fontSize: 'calc(13px * var(--font-scale))', color: '#334155' }}>
                  <div><strong>{lang === 'hi' ? 'कारण:' : 'Trigger:'}</strong> {entry.trigger || '—'}</div>
                  <div><strong>{lang === 'hi' ? 'व्यवहार:' : 'Behavior:'}</strong> {entry.behavior || '—'}</div>
                  <div><strong>{lang === 'hi' ? 'क्या मददगार रहा:' : 'What Helped:'}</strong> {entry.whatHelped || '—'}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
