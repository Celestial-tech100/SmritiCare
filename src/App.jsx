import React, { useState } from 'react';

const CARD_SYMBOLS = ['🪔', '🥭', '🪷', '🛕', '🦚', '🐘', '🪕', '🛺'];

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('dashboard');
  const [medsTaken, setMedsTaken] = useState(false);

  // Game State
  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [solved, setSolved] = useState([]);
  const [currentRound, setCurrentRound] = useState(1);

  const startRound = (roundNumber) => {
    const numPairs = Math.min(roundNumber + 1, CARD_SYMBOLS.length);
    const symbolsForRound = CARD_SYMBOLS.slice(0, numPairs);
    
    const shuffled = [...symbolsForRound, ...symbolsForRound]
      .sort(() => Math.random() - 0.5)
      .map((symbol, id) => ({ id, symbol }));

    setCards(shuffled);
    setFlipped([]);
    setSolved([]);
    setCurrentRound(roundNumber);
    setCurrentScreen('game');
  };

  const startGame = () => {
    startRound(1);
  };

  const handleCardClick = (index) => {
    if (flipped.length === 2 || flipped.includes(index) || solved.includes(index)) return;
    
    const newFlipped = [...flipped, index];
    setFlipped(newFlipped);

    if (newFlipped.length === 2) {
      const isMatch = cards[newFlipped[0]].symbol === cards[newFlipped[1]].symbol;
      
      setTimeout(() => {
        if (isMatch) {
          setSolved([...solved, newFlipped[0], newFlipped[1]]);
        }
        setFlipped([]);
      }, 1000); 
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100vh' }}>
      
      {/* Top App Bar */}
      <header style={{ 
        backgroundColor: 'var(--primary-purple)', 
        color: 'white', 
        padding: '24px 16px', 
        textAlign: 'center', 
        position: 'relative',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        zIndex: 10
      }}>
        {currentScreen === 'game' && (
          <button 
            onClick={() => setCurrentScreen('dashboard')}
            style={{ 
              position: 'absolute', 
              left: '24px', 
              top: '50%', 
              transform: 'translateY(-50%)', 
              background: 'none', 
              border: 'none', 
              color: 'var(--accent-gold)', 
              fontSize: '18px', 
              fontWeight: 'bold', 
              cursor: 'pointer' 
            }}
          >
            ◀ End Game
          </button>
        )}
        <h1 style={{ margin: 0, fontSize: 'clamp(26px, 4vw, 36px)', letterSpacing: '1px' }}>SmritiCare</h1>
        <p style={{ margin: '8px 0 0 0', fontSize: 'clamp(18px, 2.5vw, 22px)', opacity: 0.9 }}>
          {currentScreen === 'dashboard' ? 'Welcome back, Ji' : `Brain Training - Round ${currentRound}`}
        </p>
      </header>

      {/* Main Action Area */}
      <main style={{ 
        padding: '5%', 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column', 
        justifyContent: 'center' 
      }}>
        
        {currentScreen === 'dashboard' ? (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', 
            gap: '40px',
            width: '100%',
            maxWidth: '1000px',
            margin: '0 auto'
          }}>
            
            <div 
              onClick={() => setMedsTaken(!medsTaken)}
              style={{
                backgroundColor: medsTaken ? 'var(--success-green)' : 'white',
                color: medsTaken ? 'white' : 'var(--text-dark)',
                padding: '40px 30px',
                borderRadius: '24px',
                cursor: 'pointer',
                textAlign: 'center',
                border: medsTaken ? 'none' : '2px solid #E0E0E0',
                boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                transition: 'all 0.3s ease',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '16px',
                minHeight: '240px'
              }}
            >
              <div style={{ fontSize: 'clamp(50px, 6vw, 70px)', lineHeight: 1 }}>
                {medsTaken ? '✅' : '💊'}
              </div>
              <h2 style={{ margin: 0, fontSize: 'clamp(26px, 3.5vw, 34px)' }}>
                {medsTaken ? 'Medicines Taken' : 'Morning Medicines'}
              </h2>
              <p style={{ margin: 0, fontSize: 'clamp(18px, 2vw, 22px)', opacity: 0.8 }}>
                {medsTaken ? 'Great job staying healthy today!' : 'Tap here after taking your pills'}
              </p>
            </div>

            <button 
              onClick={startGame}
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--text-dark)',
                padding: '40px 30px',
                borderRadius: '24px',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                transition: 'all 0.3s ease',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '16px',
                minHeight: '240px'
              }}
            >
              <div style={{ fontSize: 'clamp(50px, 6vw, 70px)', lineHeight: 1 }}>
                🧩
              </div>
              <h2 style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 36px)', fontWeight: 'bold' }}>
                Play Memory Game
              </h2>
              <p style={{ margin: 0, fontSize: 'clamp(18px, 2vw, 22px)', opacity: 0.9 }}>
                Daily brain training exercise
              </p>
            </button>
            
          </div>
        ) : (
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            maxWidth: '1000px',
            margin: '0 auto'
          }}>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', 
              gap: '24px',
              width: '100%'
            }}>
              {cards.map((card, index) => {
                const isFlipped = flipped.includes(index) || solved.includes(index);
                return (
                  <div 
                    key={index}
                    onClick={() => handleCardClick(index)}
                    style={{
                      backgroundColor: isFlipped ? 'white' : 'var(--primary-purple)',
                      border: '3px solid var(--primary-purple)',
                      aspectRatio: '1 / 1', 
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 'clamp(40px, 6vw, 70px)',
                      borderRadius: '20px',
                      cursor: 'pointer',
                      boxShadow: '0 6px 12px rgba(0,0,0,0.15)',
                      transition: 'background-color 0.3s ease, transform 0.1s ease',
                      transform: isFlipped ? 'scale(0.98)' : 'scale(1)'
                    }}
                  >
                    {isFlipped ? card.symbol : '❓'}
                  </div>
                );
              })}
            </div>
            
            {/* Victory Screen with Animation */}
            {solved.length === cards.length && (
              <div style={{ 
                marginTop: '40px', 
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '24px'
              }}>
                <div 
                  className="victory-animation"
                  style={{ 
                    color: 'var(--success-green)', 
                    fontSize: 'clamp(32px, 6vw, 48px)', 
                    fontWeight: 'bold',
                    textTransform: 'uppercase',
                    letterSpacing: '2px'
                  }}
                >
                  🎉 Shabaash! 🎉
                  <div style={{ fontSize: 'clamp(20px, 3vw, 28px)', color: 'var(--text-dark)', marginTop: '8px', textTransform: 'none', letterSpacing: 'normal' }}>
                    Round {currentRound} Complete!
                  </div>
                </div>
                
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '16px' }}>
                  <button 
                    onClick={() => setCurrentScreen('dashboard')}
                    style={{
                      backgroundColor: 'white',
                      color: 'var(--text-dark)',
                      padding: '16px 32px',
                      borderRadius: '12px',
                      border: '2px solid #D0D0D0',
                      fontSize: '20px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.05)'
                    }}
                  >
                    🛑 End Game
                  </button>

                  <button 
                    onClick={() => startRound(currentRound + 1)}
                    style={{
                      backgroundColor: 'var(--accent-gold)',
                      color: 'var(--text-dark)',
                      padding: '16px 32px',
                      borderRadius: '12px',
                      border: 'none',
                      fontSize: '20px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      boxShadow: '0 4px 15px rgba(255, 193, 7, 0.4)'
                    }}
                  >
                    Play Next Round ➡️
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}