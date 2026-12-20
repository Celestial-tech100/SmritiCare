import { useEffect, useRef, useState } from 'react';
import { BHAJAN_TRACKS, bhajanAudio } from '../utils/bhajanAudio';

const SLEEP_TIMER_OPTIONS = [
  { minutes: 0, labelEn: 'No timer', labelHi: 'लगातार' },
  { minutes: 10, labelEn: '10 min', labelHi: '10 मिनट' },
  { minutes: 20, labelEn: '20 min', labelHi: '20 मिनट' },
  { minutes: 30, labelEn: '30 min', labelHi: '30 मिनट' }
];

export default function SoothingMusicCard({ lang = 'en' }) {
  const [playingId, setPlayingId] = useState(null);
  const [volume, setVolume] = useState(0.65);
  const [timerMinutes, setTimerMinutes] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const sleepRef = useRef(null);
  const tickRef = useRef(null);

  const clearTimers = () => {
    if (sleepRef.current) clearTimeout(sleepRef.current);
    if (tickRef.current) clearInterval(tickRef.current);
    sleepRef.current = null;
    tickRef.current = null;
  };

  const stopPlayback = () => {
    bhajanAudio.stop();
    clearTimers();
    setPlayingId(null);
    setSecondsLeft(0);
  };

  useEffect(() => {
    return () => {
      bhajanAudio.stop();
      clearTimers();
    };
  }, []);

  const scheduleSleepTimer = (minutes) => {
    clearTimers();
    if (!minutes || minutes <= 0) {
      setSecondsLeft(0);
      return;
    }
    setSecondsLeft(minutes * 60);
    sleepRef.current = setTimeout(() => {
      stopPlayback();
    }, minutes * 60 * 1000);
    tickRef.current = setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
  };

  const handleToggleTrack = (track) => {
    if (playingId === track.id) {
      stopPlayback();
      return;
    }
    const ok = bhajanAudio.start(track.id, volume);
    if (ok) {
      setPlayingId(track.id);
      if (timerMinutes > 0) scheduleSleepTimer(timerMinutes);
    }
  };

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    bhajanAudio.setVolume(val);
  };

  const handleTimerSelect = (minutes) => {
    setTimerMinutes(minutes);
    if (playingId) {
      scheduleSleepTimer(minutes);
    }
  };

  const formatCountdown = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div style={{
      backgroundColor: 'white',
      borderRadius: '24px',
      padding: '26px',
      boxShadow: 'var(--shadow-sm)',
      border: '2px solid #DDD6FE'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
        <div>
          <h3 style={{ margin: '0 0 4px', fontSize: 'calc(22px * var(--font-scale))', color: '#4A2882', display: 'flex', alignItems: 'center', gap: '8px' }}>
            🎵 {lang === 'hi' ? 'शांत संगीत व भजन' : 'Soothing Music & Bhajans'}
          </h3>
          <p style={{ margin: 0, fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-muted)' }}>
            {lang === 'hi'
              ? 'मन को शांत करने व आराम के लिए 3 मधुर ध्वनियों में से कोई भी चुनें।'
              : 'Tap any of the 3 calming devotional melodies for relaxation, prayer, or evening comfort.'}
          </p>
        </div>

        {playingId && (
          <button
            type="button"
            onClick={stopPlayback}
            style={{
              padding: '10px 18px',
              borderRadius: '14px',
              border: 'none',
              backgroundColor: '#DC2626',
              color: 'white',
              fontWeight: '800',
              fontSize: 'calc(14px * var(--font-scale))',
              cursor: 'pointer'
            }}
          >
            ⏹ {lang === 'hi' ? 'बंद करें' : 'Stop'} {secondsLeft > 0 ? `(${formatCountdown(secondsLeft)})` : ''}
          </button>
        )}
      </div>

      {/* 3 Track Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '18px' }}>
        {BHAJAN_TRACKS.map((track) => {
          const isPlaying = playingId === track.id;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => handleToggleTrack(track)}
              style={{
                textAlign: 'left',
                padding: '18px',
                borderRadius: '18px',
                backgroundColor: isPlaying ? track.bg : '#F8FAFC',
                border: isPlaying ? `3px solid ${track.accent}` : `2px solid ${track.border}`,
                boxShadow: isPlaying ? `0 8px 20px ${track.border}66` : 'none',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                <span style={{ fontSize: 'calc(30px * var(--font-scale))', lineHeight: 1 }}>{track.icon}</span>
                <span style={{
                  padding: '5px 12px',
                  borderRadius: '999px',
                  backgroundColor: isPlaying ? track.accent : 'white',
                  color: isPlaying ? 'white' : track.accent,
                  border: `1.5px solid ${track.accent}`,
                  fontSize: 'calc(12.5px * var(--font-scale))',
                  fontWeight: '800'
                }}>
                  {isPlaying
                    ? (lang === 'hi' ? '⏸ चल रहा है' : '⏸ Playing')
                    : (lang === 'hi' ? '▶ चलाएं' : '▶ Play')}
                </span>
              </div>
              <div style={{ fontSize: 'calc(16px * var(--font-scale))', fontWeight: '800', color: '#1E293B' }}>
                {lang === 'hi' ? track.titleHi : track.titleEn}
              </div>
              <div style={{ fontSize: 'calc(12.5px * var(--font-scale))', color: '#475569', lineHeight: 1.4 }}>
                {lang === 'hi' ? track.descHi : track.descEn}
              </div>
            </button>
          );
        })}
      </div>

      {/* Volume & Sleep Timer Bar */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '14px',
        padding: '12px 16px',
        borderRadius: '14px',
        backgroundColor: '#FAF5FF',
        border: '1px solid #E9D5FF'
      }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: 'calc(13.5px * var(--font-scale))', fontWeight: '700', color: '#4A2882' }}>
          🔊 {lang === 'hi' ? 'आवाज़:' : 'Volume:'}
          <input
            type="range"
            min="0.05"
            max="1"
            step="0.05"
            value={volume}
            onChange={handleVolumeChange}
            style={{ accentColor: '#4A2882', cursor: 'pointer', width: '130px' }}
          />
          <span style={{ minWidth: '38px', fontSize: 'calc(12.5px * var(--font-scale))' }}>{Math.round(volume * 100)}%</span>
        </label>

        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
          <span style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', color: '#4A2882', marginRight: '4px' }}>
            ⏲️ {lang === 'hi' ? 'टाइमर:' : 'Sleep Timer:'}
          </span>
          {SLEEP_TIMER_OPTIONS.map((opt) => (
            <button
              key={opt.minutes}
              type="button"
              onClick={() => handleTimerSelect(opt.minutes)}
              style={{
                padding: '5px 10px',
                borderRadius: '999px',
                border: timerMinutes === opt.minutes ? '2px solid #4A2882' : '1px solid #CBD5E1',
                backgroundColor: timerMinutes === opt.minutes ? '#4A2882' : 'white',
                color: timerMinutes === opt.minutes ? 'white' : '#475569',
                fontWeight: '700',
                fontSize: 'calc(12px * var(--font-scale))',
                cursor: 'pointer'
              }}
            >
              {lang === 'hi' ? opt.labelHi : opt.labelEn}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
