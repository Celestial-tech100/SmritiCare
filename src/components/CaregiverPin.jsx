import { useState } from 'react';
import { sha256Hex } from '../utils/crypto';
import { sound } from '../utils/audio';

const FALLBACK_PIN_SHA256 = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4';

export default function CaregiverPin({ t, onCorrectPin, onCancel }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const handleKeyPress = (num) => {
    sound.playCardFlip();
    if (pin.length < 4) {
      const nextPin = pin + num;
      setPin(nextPin);
      setError(false);
      if (nextPin.length === 4) {
        validatePin(nextPin);
      }
    }
  };

  const handleDelete = () => {
    sound.playCardFlip();
    setPin(pin.slice(0, -1));
    setError(false);
  };

  const validatePin = async (inputPin) => {
    const envPin = (import.meta.env.VITE_CAREGIVER_PIN || '').trim();
    const isValid = envPin
      ? inputPin === envPin
      : (await sha256Hex(inputPin)) === FALLBACK_PIN_SHA256;

    if (isValid) {
      sound.playMatchSuccess();
      onCorrectPin();
    } else {
      sound.playGentleMiss();
      setError(true);
      setPin('');
    }
  };

  return (
    <div style={{
      maxWidth: '420px',
      margin: '0 auto',
      width: '100%',
      backgroundColor: 'white',
      borderRadius: '28px',
      padding: '36px 28px',
      textAlign: 'center',
      boxShadow: 'var(--shadow-md)',
      border: '3px solid var(--primary-purple)'
    }}>
      <div style={{
        width: '72px',
        height: '72px',
        borderRadius: '50%',
        backgroundColor: 'var(--accent-gold-soft)',
        color: 'var(--primary-purple)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 'calc(34px * var(--font-scale))',
        margin: '0 auto 16px'
      }}>
        🔒
      </div>

      <h2 style={{ color: 'var(--primary-purple)', margin: '0 0 8px', fontSize: 'calc(26px * var(--font-scale))' }}>
        {t.securityAccess}
      </h2>
      <p style={{ color: error ? 'var(--alert-red)' : 'var(--text-muted)', fontSize: 'calc(15px * var(--font-scale))', fontWeight: error ? 'bold' : 'normal', margin: '0 0 24px' }}>
        {error ? t.incorrectPin : t.enterPin}
      </p>

      {/* PIN Dots Display */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        gap: '16px',
        marginBottom: '28px'
      }}>
        {[0, 1, 2, 3].map((idx) => {
          const filled = idx < pin.length;
          return (
            <div
              key={idx}
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                border: '3px solid var(--primary-purple)',
                backgroundColor: filled ? 'var(--primary-purple)' : 'transparent',
                transition: 'all 0.2s',
                transform: filled ? 'scale(1.15)' : 'scale(1)'
              }}
            />
          );
        })}
      </div>

      {/* Number Pad for Senior & Touch Accessibility */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '12px',
        marginBottom: '24px'
      }}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            onClick={() => handleKeyPress(n)}
            style={{
              height: '60px',
              borderRadius: '16px',
              backgroundColor: '#FAFAFA',
              border: '2px solid #E0E0E0',
              fontSize: 'calc(24px * var(--font-scale))',
              fontWeight: 'bold',
              color: 'var(--primary-purple)',
              cursor: 'pointer'
            }}
          >
            {n}
          </button>
        ))}

        <button
          onClick={handleDelete}
          style={{
            height: '60px',
            borderRadius: '16px',
            backgroundColor: '#FAFAFA',
            border: '2px solid #E0E0E0',
            fontSize: 'calc(18px * var(--font-scale))',
            fontWeight: 'bold',
            color: '#666',
            cursor: 'pointer'
          }}
        >
          ⌫
        </button>

        <button
          onClick={() => handleKeyPress(0)}
          style={{
            height: '60px',
            borderRadius: '16px',
            backgroundColor: '#FAFAFA',
            border: '2px solid #E0E0E0',
            fontSize: 'calc(24px * var(--font-scale))',
            fontWeight: 'bold',
            color: 'var(--primary-purple)',
            cursor: 'pointer'
          }}
        >
          0
        </button>

        <button
          onClick={() => validatePin(pin)}
          style={{
            height: '60px',
            borderRadius: '16px',
            backgroundColor: 'var(--accent-gold)',
            border: 'none',
            fontSize: 'calc(16px * var(--font-scale))',
            fontWeight: 'bold',
            color: 'var(--text-dark)',
            cursor: 'pointer'
          }}
        >
          ✓
        </button>
      </div>

      <button
        onClick={onCancel}
        className="elder-btn"
        style={{
          backgroundColor: '#F5F5F5',
          color: 'var(--text-dark)',
          border: '2px solid #D0D0D0',
          width: '100%',
          fontSize: 'calc(16px * var(--font-scale))'
        }}
      >
        {t.cancel}
      </button>
    </div>
  );
}
