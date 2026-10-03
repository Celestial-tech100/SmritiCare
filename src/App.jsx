import React, { useState } from 'react';

const CARD_SYMBOLS = ['🪔', '🥭', '🪷', '🛕', '🦚', '🐘', '🪕', '🛺'];

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('dashboard'); // 'dashboard', 'game', 'caregiver', 'pin'
  
  // Patient Trackers
  const [medsTaken, setMedsTaken] = useState(false);
  const [highestRound, setHighestRound] = useState(1);

  // Caregiver PIN State
  const [pinEntry, setPinEntry] = useState('');
  const [pinError, setPinError] = useState(false);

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
    if (roundNumber > highestRound) setHighestRound(roundNumber);
    setCurrentScreen('game');
  };

  const startGame = () => startRound(1);

  const handleCardClick = (index) => {
    if (flipped.length === 2 || flipped.includes(index) || solved.includes(index)) return;
    
    const newFlipped = [...flipped, index];
    setFlipped(newFlipped);

    if (newFlipped.length === 2) {
      const isMatch = cards[newFlipped[0]].symbol === cards[newFlipped[1]].symbol;
      
      setTimeout(() => {
        if (isMatch) setSolved([...solved, newFlipped[0], newFlipped[1]]);
        setFlipped([]);
      }, 1000); 
    }
  };

  const handlePinSubmit = () => {
    if (pinEntry === '1234') {
      setCurrentScreen('caregiver');
      setPinEntry('');
      setPinError(false);
    } else {
      setPinError(true);
      setPinEntry('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100vh' }}>
      
      {/* Top App Bar */}
      <header style={{ 
        backgroundColor: 'var(--primary-purple)', color: 'white', padding: '24px 16px', 
        textAlign: 'center', position: 'relative', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 10
      }}>
        {currentScreen === 'game' && (
          <button 
            onClick={() => setCurrentScreen('dashboard')}
            style={{ position: 'absolute', left: '24px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--accent-gold)', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer' }}
          >
            ◀ End Game
          </button>
        )}
        
        {/* Caregiver Portal Button */}
        {currentScreen === 'dashboard' && (
          <button 
            onClick={() => {
              setPinEntry('');
              setPinError(false);
              setCurrentScreen('pin');
            }}
            style={{ position: 'absolute', right: '24px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'rgba(255,255,255,0.7)', fontSize: '24px', cursor: 'pointer' }}
            title="Caregiver Portal"
          >
            ⚙️
          </button>
        )}

        <h1 style={{ margin: 0, fontSize: 'clamp(26px, 4vw, 36px)', letterSpacing: '1px' }}>SmritiCare</h1>
        <p style={{ margin: '8px 0 0 0', fontSize: 'clamp(18px, 2.5vw, 22px)', opacity: 0.9 }}>
          {currentScreen === 'dashboard' ? 'Welcome back, Ji' : currentScreen === 'caregiver' ? 'Caregiver Dashboard' : currentScreen === 'pin' ? 'Security Access' : `Brain Training - Round ${currentRound}`}
        </p>
      </header>

      {/* Main Action Area */}
      <main style={{ padding: '5%', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        
        {currentScreen === 'pin' ? (
          /* CUSTOM PIN SCREEN */
          <div style={{ textAlign: 'center', margin: '0 auto', padding: '40px', backgroundColor: 'white', borderRadius: '24px', maxWidth: '400px', width: '100%', boxShadow: '0 8px 24px rgba(0,0,0,0.1)' }}>
            <h2 style={{ marginBottom: '10px', color: 'var(--primary-purple)' }}>Caregiver Access</h2>
            <p style={{ color: pinError ? '#F44336' : '#666', marginBottom: '30px', fontWeight: pinError ? 'bold' : 'normal' }}>
              {pinError ? 'Incorrect PIN. Try again.' : 'Enter 4-digit PIN (Hint: 1234)'}
            </p>
            <input 
              type="password"
              value={pinEntry}
              onChange={(e) => setPinEntry(e.target.value)}
              maxLength={4}
              style={{ fontSize: '40px', letterSpacing: '15px', padding: '10px', width: '180px', textAlign: 'center', borderRadius: '12px', border: '2px solid var(--primary-purple)', marginBottom: '30px', outline: 'none' }}
            />
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
              <button onClick={() => setCurrentScreen('dashboard')} style={{ padding: '12px 24px', borderRadius: '12px', border: '2px solid #D0D0D0', backgroundColor: 'white', cursor: 'pointer', fontSize: '18px', fontWeight: 'bold', color: 'var(--text-dark)' }}>
                Cancel
              </button>
              <button onClick={handlePinSubmit} style={{ padding: '12px 32px', borderRadius: '12px', border: 'none', backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontWeight: 'bold', cursor: 'pointer', fontSize: '18px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }}>
                Submit
              </button>
            </div>
          </div>
        ) : currentScreen === 'caregiver' ? (
          /* CAREGIVER DASHBOARD */
          <div style={{ maxWidth: '800px', margin: '0 auto', width: '100%' }}>
            <h2 style={{ textAlign: 'center', marginBottom: '30px', color: 'var(--primary-purple)' }}>Daily Patient Summary</h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
              <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.05)', textAlign: 'center', borderTop: `6px solid ${medsTaken ? 'var(--success-green)' : '#F44336'}` }}>
                <h3 style={{ margin: '0 0 10px 0', color: '#666' }}>Morning Medicines</h3>
                <div style={{ fontSize: '32px', fontWeight: 'bold', color: medsTaken ? 'var(--success-green)' : '#F44336' }}>
                  {medsTaken ? '✅ Taken' : '❌ Pending'}
                </div>
              </div>

              <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.05)', textAlign: 'center', borderTop: '6px solid var(--accent-gold)' }}>
                <h3 style={{ margin: '0 0 10px 0', color: '#666' }}>Cognitive Training</h3>
                <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'var(--text-dark)' }}>
                  Reached Round {highestRound}
                </div>
              </div>
            </div>

            <div style={{ marginTop: '40px', textAlign: 'center' }}>
              <button onClick={() => setCurrentScreen('dashboard')} style={{ backgroundColor: 'var(--primary-purple)', color: 'white', padding: '15px 30px', borderRadius: '12px', border: 'none', fontSize: '18px', cursor: 'pointer', fontWeight: 'bold', boxShadow: '0 4px 10px rgba(0,0,0,0.15)' }}>
                ◀ Return to Patient View
              </button>
            </div>
          </div>
        ) : currentScreen === 'dashboard' ? (
          /* PATIENT DASHBOARD */
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '40px', width: '100%', maxWidth: '1000px', margin: '0 auto' }}>
            <div onClick={() => setMedsTaken(!medsTaken)} style={{ backgroundColor: medsTaken ? 'var(--success-green)' : 'white', color: medsTaken ? 'white' : 'var(--text-dark)', padding: '40px 30px', borderRadius: '24px', cursor: 'pointer', textAlign: 'center', border: medsTaken ? 'none' : '2px solid #E0E0E0', boxShadow: '0 8px 24px rgba(0,0,0,0.08)', transition: 'all 0.3s ease', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px', minHeight: '240px' }}>
              <div style={{ fontSize: 'clamp(50px, 6vw, 70px)', lineHeight: 1 }}>{medsTaken ? '✅' : '💊'}</div>
              <h2 style={{ margin: 0, fontSize: 'clamp(26px, 3.5vw, 34px)' }}>{medsTaken ? 'Medicines Taken' : 'Morning Medicines'}</h2>
              <p style={{ margin: 0, fontSize: 'clamp(18px, 2vw, 22px)', opacity: 0.8 }}>{medsTaken ? 'Great job staying healthy today!' : 'Tap here after taking your pills'}</p>
            </div>

            <button onClick={startGame} style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', padding: '40px 30px', borderRadius: '24px', border: 'none', cursor: 'pointer', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', transition: 'all 0.3s ease', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px', minHeight: '240px' }}>
              <div style={{ fontSize: 'clamp(50px, 6vw, 70px)', lineHeight: 1 }}>🧩</div>
              <h2 style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 36px)', fontWeight: 'bold' }}>Play Memory Game</h2>
              <p style={{ margin: 0, fontSize: 'clamp(18px, 2vw, 22px)', opacity: 0.9 }}>Daily brain training exercise</p>
            </button>
          </div>
        ) : (
          /* GAME SCREEN */
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', maxWidth: '1000px', margin: '0 auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '24px', width: '100%' }}>
              {cards.map((card, index) => {
                const isFlipped = flipped.includes(index) || solved.includes(index);
                return (
                  <div key={index} onClick={() => handleCardClick(index)} style={{ backgroundColor: isFlipped ? 'white' : 'var(--primary-purple)', border: '3px solid var(--primary-purple)', aspectRatio: '1 / 1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'clamp(40px, 6vw, 70px)', borderRadius: '20px', cursor: 'pointer', boxShadow: '0 6px 12px rgba(0,0,0,0.15)', transition: 'background-color 0.3s ease, transform 0.1s ease', transform: isFlipped ? 'scale(0.98)' : 'scale(1)' }}>
                    {isFlipped ? card.symbol : '❓'}
                  </div>
                );
              })}
            </div>
            
            {solved.length === cards.length && (
              <div style={{ marginTop: '40px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}>
                <div className="victory-animation" style={{ color: 'var(--success-green)', fontSize: 'clamp(32px, 6vw, 48px)', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '2px' }}>
                  🎉 Shabaash! 🎉
                  <div style={{ fontSize: 'clamp(20px, 3vw, 28px)', color: 'var(--text-dark)', marginTop: '8px', textTransform: 'none', letterSpacing: 'normal' }}>Round {currentRound} Complete!</div>
                </div>
                
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '16px' }}>
                  <button onClick={() => setCurrentScreen('dashboard')} style={{ backgroundColor: 'white', color: 'var(--text-dark)', padding: '16px 32px', borderRadius: '12px', border: '2px solid #D0D0D0', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>🛑 End Game</button>
                  <button onClick={() => startRound(currentRound + 1)} style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', padding: '16px 32px', borderRadius: '12px', border: 'none', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 15px rgba(255, 193, 7, 0.4)' }}>Play Next Round ➡️</button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}