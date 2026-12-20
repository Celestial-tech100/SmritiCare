import { useState } from 'react';
import { sound } from '../../utils/audio';
import { speech } from '../../utils/speech';

const INITIAL_STEPS = [
  { id: 1, correctOrder: 1, hi: '🌅 सुबह सोकर उठना', en: '🌅 Wake Up in Morning', icon: '🌅' },
  { id: 2, correctOrder: 2, hi: '🪥 दातुन / ब्रश करना', en: '🪥 Brush Teeth', icon: '🪥' },
  { id: 3, correctOrder: 3, hi: '☕ सुबह की ताज़ा चाय', en: '☕ Morning Cup of Tea', icon: '☕' },
  { id: 4, correctOrder: 4, hi: '💊 सुबह की दवाइयां', en: '💊 Take Morning Medicine', icon: '💊' },
];

export default function DinCharya({ t, lang, onEndGame, onWinGame }) {
  // Start with shuffled steps
  const [steps, setSteps] = useState(() => {
    return [INITIAL_STEPS[2], INITIAL_STEPS[0], INITIAL_STEPS[3], INITIAL_STEPS[1]];
  });
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [message, setMessage] = useState('');

  const handleStepClick = (index) => {
    sound.playCardFlip();
    if (selectedIdx === null) {
      setSelectedIdx(index);
    } else {
      // Swap items
      const updated = [...steps];
      const temp = updated[selectedIdx];
      updated[selectedIdx] = updated[index];
      updated[index] = temp;
      setSteps(updated);
      setSelectedIdx(null);
      setMessage('');
    }
  };

  const handleVerify = () => {
    const isOrdered = steps.every((step, idx) => step.correctOrder === idx + 1);

    if (isOrdered) {
      sound.playVictory();
      setIsSuccess(true);
      setMessage(t.sequenceCorrect);
      speech.speak(t.sequenceCorrect, lang);
      if (onWinGame) {
        onWinGame({ summary: 'Morning Sequence Order (1–4) Verified' });
      }
    } else {
      sound.playGentleMiss();
      setIsSuccess(false);
      setMessage(t.sequenceTryAgain);
      speech.speak(t.sequenceTryAgain, lang);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', width: '100%', padding: '10px' }}>
      {/* Top Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'white',
        padding: '16px 24px',
        borderRadius: '20px',
        boxShadow: 'var(--shadow-sm)',
        marginBottom: '24px'
      }}>
        <button
          onClick={() => {
            sound.playCardFlip();
            onEndGame();
          }}
          className="elder-btn"
          style={{
            backgroundColor: '#F5F5F5',
            color: 'var(--text-dark)',
            border: '2px solid #E0E0E0',
            padding: '10px 18px',
            fontSize: 'calc(16px * var(--font-scale))'
          }}
        >
          ◀ {t.endGame}
        </button>

        <span style={{ fontSize: 'calc(18px * var(--font-scale))', fontWeight: 'bold', color: 'var(--primary-purple)' }}>
          🌅 {lang === 'hi' ? '1. दिनचर्या क्रम (शुरुआती)' : '1. Sequence Order (Beginner)'}
        </span>
      </div>

      {/* Main Interactive Container */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '28px',
        padding: '36px',
        boxShadow: 'var(--shadow-md)',
        border: '3px solid var(--accent-gold)',
        textAlign: 'center'
      }}>
        <h2 style={{
          fontSize: 'calc(clamp(24px, 3.5vw, 30px) * var(--font-scale))',
          color: 'var(--primary-purple)',
          margin: '0 0 10px'
        }}>
          {t.sequenceTitle}
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 'calc(18px * var(--font-scale))', margin: '0 0 28px' }}>
          {lang === 'hi' 
            ? 'किसी भी दो कार्ड को छूकर उनकी जगह आपस में बदलें और सही सुबह का क्रम बनाएं (1 से 4):' 
            : 'Tap any two cards to swap their positions into correct morning sequence (1 to 4):'}
        </p>

        {/* Steps List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '28px' }}>
          {steps.map((step, idx) => {
            const isSelected = selectedIdx === idx;
            return (
              <div
                key={step.id}
                onClick={() => handleStepClick(idx)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '20px',
                  padding: '20px 24px',
                  borderRadius: '18px',
                  backgroundColor: isSelected ? 'var(--accent-gold-soft)' : '#FAFAFA',
                  border: isSelected 
                    ? '3px solid var(--accent-gold)' 
                    : isSuccess 
                      ? '3px solid var(--success-green)' 
                      : '2px solid #E0E0E0',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  transform: isSelected ? 'scale(1.02)' : 'none'
                }}
              >
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  backgroundColor: isSuccess ? 'var(--success-green)' : 'var(--primary-purple)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 'calc(20px * var(--font-scale))',
                  fontWeight: 'bold',
                  flexShrink: 0
                }}>
                  {idx + 1}
                </div>

                <div style={{
                  fontSize: 'calc(clamp(18px, 2.5vw, 24px) * var(--font-scale))',
                  fontWeight: '600',
                  color: 'var(--text-dark)',
                  flex: 1,
                  textAlign: 'left'
                }}>
                  {lang === 'hi' ? step.hi : step.en}
                </div>

                {isSelected && (
                  <span style={{ fontSize: 'calc(14px * var(--font-scale))', fontWeight: 'bold', color: 'var(--accent-gold)' }}>
                    {lang === 'hi' ? 'बदलने के लिए दूसरा चुनें' : 'Tap another to swap'}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Feedback Message */}
        {message && (
          <div style={{
            padding: '16px',
            borderRadius: '14px',
            backgroundColor: isSuccess ? 'var(--success-green-light)' : 'var(--alert-red-soft)',
            color: isSuccess ? 'var(--success-green)' : 'var(--alert-red)',
            fontSize: 'calc(20px * var(--font-scale))',
            fontWeight: 'bold',
            marginBottom: '24px'
          }}>
            {message}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
          {!isSuccess ? (
            <button
              onClick={handleVerify}
              className="elder-btn"
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--text-dark)',
                fontSize: 'calc(20px * var(--font-scale))',
                padding: '16px 36px'
              }}
            >
              ✓ {t.checkOrder}
            </button>
          ) : (
            <button
              onClick={() => {
                sound.playCardFlip();
                onEndGame();
              }}
              className="elder-btn"
              style={{
                backgroundColor: 'var(--primary-purple)',
                color: 'white',
                fontSize: 'calc(20px * var(--font-scale))',
                padding: '16px 36px'
              }}
            >
              🎉 {t.endGame}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
