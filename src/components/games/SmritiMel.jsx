import { useState, useEffect } from 'react';
import { sound } from '../../utils/audio';
import { speech } from '../../utils/speech';

const CULTURAL_CARDS = [
  { symbol: '🪔', hi: 'दीया', en: 'Diya' },
  { symbol: '🥭', hi: 'आम', en: 'Mango' },
  { symbol: '🪷', hi: 'कमल', en: 'Lotus' },
  { symbol: '🛕', hi: 'मंदिर', en: 'Temple' },
  { symbol: '🦚', hi: 'मोर', en: 'Peacock' },
  { symbol: '🐘', hi: 'हाथी', en: 'Elephant' },
  { symbol: '🪕', hi: 'वीणा', en: 'Veena' },
  { symbol: '☕', hi: 'चाय', en: 'Chai' },
  { symbol: '🪁', hi: 'पतंग', en: 'Kite' },
  { symbol: '🛺', hi: 'ऑटो', en: 'Auto' },
];

function createRoundDeck(roundNum, lang) {
  const numPairs = Math.min(roundNum + 2, CULTURAL_CARDS.length);
  const selected = CULTURAL_CARDS.slice(0, numPairs);

  return [...selected, ...selected]
    .sort(() => Math.random() - 0.5)
    .map((item, idx) => ({
      id: idx,
      symbol: item.symbol,
      name: lang === 'hi' ? item.hi : item.en
    }));
}

export default function SmritiMel({
  t,
  lang,
  onEndGame,
  highestRound,
  setHighestRound,
  onRecordGameStats,
  onWinGame
}) {
  const [round, setRound] = useState(1);
  const [cards, setCards] = useState(() => createRoundDeck(1, lang));
  const [flipped, setFlipped] = useState([]);
  const [solved, setSolved] = useState([]);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [isActive] = useState(true);

  const setupRound = (roundNum) => {
    setCards(createRoundDeck(roundNum, lang));
    setFlipped([]);
    setSolved([]);
    setMoves(0);
    setSeconds(0);
    setRound(roundNum);

    if (roundNum > highestRound) {
      setHighestRound(roundNum);
    }
  };

  // Timer effect
  useEffect(() => {
    let interval = null;
    if (isActive && solved.length < cards.length && cards.length > 0) {
      interval = setInterval(() => {
        setSeconds((sec) => sec + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isActive, solved.length, cards.length]);

  const handleCardClick = (index) => {
    // Disallow clicking already flipped or matched cards or when 2 are open
    if (flipped.length === 2 || flipped.includes(index) || solved.includes(index)) return;

    sound.playCardFlip();
    const newFlipped = [...flipped, index];
    setFlipped(newFlipped);

    if (newFlipped.length === 2) {
      setMoves((m) => m + 1);
      const firstIdx = newFlipped[0];
      const secondIdx = newFlipped[1];
      const isMatch = cards[firstIdx].symbol === cards[secondIdx].symbol;

      if (isMatch) {
        setTimeout(() => {
          sound.playMatchSuccess();
          const newSolved = [...solved, firstIdx, secondIdx];
          setSolved(newSolved);
          setFlipped([]);

          // Check if round won
          if (newSolved.length === cards.length) {
            sound.playVictory();
            speech.speak(t.victoryVoice, lang);
            if (onRecordGameStats) {
              onRecordGameStats({
                round,
                moves: moves + 1,
                seconds: seconds + 1,
                date: new Date().toLocaleTimeString()
              });
            }
            if (onWinGame) {
              onWinGame({
                tileRound: round,
                summary: `Tile Match Round ${round} (${moves + 1} moves, ${seconds + 1}s)`
              });
            }
          } else {
            speech.speak(`${cards[firstIdx].name}! ${t.cardMatchVoice}`, lang);
          }
        }, 500);
      } else {
        setTimeout(() => {
          sound.playGentleMiss();
          setFlipped([]);
        }, 1100);
      }
    }
  };

  const isComplete = cards.length > 0 && solved.length === cards.length;

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', width: '100%', padding: '10px' }}>
      {/* Game Info Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'white',
        padding: '16px 24px',
        borderRadius: '20px',
        boxShadow: 'var(--shadow-sm)',
        marginBottom: '24px',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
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
          <span style={{ fontSize: 'calc(20px * var(--font-scale))', fontWeight: '800', color: 'var(--primary-purple)' }}>
            {t.round} {round} {round < 5 ? (lang === 'hi' ? '(खेल 4 हेतु स्तर 5 लक्ष्य)' : '(Reach Level 5 for Game 4)') : '★'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: 'calc(18px * var(--font-scale))', fontWeight: '600' }}>
            <span>👣 {t.moves}:</span>
            <span style={{ color: 'var(--primary-purple)', fontWeight: 'bold' }}>{moves}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: 'calc(18px * var(--font-scale))', fontWeight: '600' }}>
            <span>⏱️ {t.timeElapsed}:</span>
            <span style={{ color: 'var(--accent-gold)', fontWeight: 'bold' }}>{seconds}s</span>
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
        gap: '18px',
        width: '100%'
      }}>
        {cards.map((card, idx) => {
          const isFlipped = flipped.includes(idx) || solved.includes(idx);
          const isSolved = solved.includes(idx);

          return (
            <div
              key={idx}
              className="card-container-3d"
              onClick={() => handleCardClick(idx)}
              style={{
                aspectRatio: '1 / 1',
                cursor: isSolved ? 'default' : 'pointer'
              }}
            >
              <div className={`card-inner-3d ${isFlipped ? 'flipped' : ''}`}>
                {/* Back of Card (Face Down) */}
                <div className="card-front-3d">
                  <span style={{ fontSize: 'calc(32px * var(--font-scale))', opacity: 0.8 }}>🪔</span>
                </div>

                {/* Front of Card (Revealed Symbol) */}
                <div 
                  className="card-back-3d"
                  style={{
                    backgroundColor: isSolved ? 'var(--success-green-light)' : 'white',
                    borderColor: isSolved ? 'var(--success-green)' : 'var(--accent-gold)'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <span style={{ fontSize: 'calc(clamp(36px, 5vw, 54px) * var(--font-scale))', lineHeight: 1 }}>{card.symbol}</span>
                    <span style={{ fontSize: 'calc(12px * var(--font-scale))', fontWeight: 'bold', color: 'var(--text-dark)' }}>
                      {card.name}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Victory Celebration Overlay */}
      {isComplete && (
        <div 
          className="victory-banner"
          style={{
            marginTop: '36px',
            backgroundColor: 'white',
            borderRadius: '24px',
            padding: '36px',
            textAlign: 'center',
            boxShadow: 'var(--shadow-lg)',
            border: '3px solid var(--accent-gold)'
          }}
        >
          <div style={{ fontSize: 'calc(50px * var(--font-scale))', marginBottom: '8px' }}>🎉 🪷 🪔</div>
          <h2 style={{
            color: 'var(--success-green)',
            margin: '0 0 8px',
            fontSize: 'calc(clamp(28px, 4vw, 38px) * var(--font-scale))',
            fontWeight: '800'
          }}>
            {t.victoryShabaash}
          </h2>
          <p style={{
            fontSize: 'calc(clamp(18px, 2.5vw, 22px) * var(--font-scale))',
            color: 'var(--text-dark)',
            margin: '0 0 24px'
          }}>
            {t.roundComplete} ({moves} {t.moves.toLowerCase()}, {seconds}s)
          </p>

          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                sound.playCardFlip();
                onEndGame();
              }}
              className="elder-btn"
              style={{
                backgroundColor: '#F5F5F5',
                color: 'var(--text-dark)',
                border: '2px solid #D0D0D0'
              }}
            >
              🛑 {t.endGame}
            </button>
            <button
              onClick={() => {
                sound.playCardFlip();
                setupRound(round + 1);
              }}
              className="elder-btn"
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--text-dark)',
                boxShadow: '0 4px 15px rgba(232, 156, 25, 0.4)'
              }}
            >
              {t.nextRound}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
