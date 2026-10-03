import React, { useState } from 'react';

// Culturally relevant symbols for the North India region
const CARD_SYMBOLS = ['🪔', '🥭', '🪷', '🛕','🏑','🦚','🥻','🛺','🌾','🕉️','🫓','🍛','👳‍♂️','🍵','🪕'];

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('dashboard');
  const [medsTaken, setMedsTaken] = useState(false);

  // Game state management
  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [solved, setSolved] = useState([]);
  const [currentRound, setCurrentRound] = useState(1);

// Function to initialize a specific round
  const startRound = (roundNumber) => {
    // Number of pairs increases with the round (Round 1 = 2 pairs, Round 2 = 3 pairs, etc.)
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

  // handler of dashboard button 
  const startGame = () => {
    startRound(1); // Always start fresh from Round 1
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
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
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
              fontSize: '20px', 
              fontWeight: 'bold', 
              cursor: 'pointer' 
            }}
          >
            ◀ Back
          </button>
        )}
        <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 32px)' }}>SmritiCare</h1>
        <p style={{ margin: '6px 0 0 0', fontSize: 'clamp(16px, 2vw, 20px)', opacity: 0.9 }}>
          {currentScreen === 'dashboard' ? 'Welcome back, Ji' : 'Brain Training'}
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
          /* Landscape responsive grid for Dashboard */
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
            gap: '32px',
            width: '100%',
            maxWidth: '1200px',
            margin: '0 auto'
          }}>
            <div 
              onClick={() => setMedsTaken(!medsTaken)}
              style={{
                backgroundColor: medsTaken ? 'var(--success-green)' : '#E8E8E8',
                color: medsTaken ? 'white' : 'var(--text-dark)',
                padding: '40px',
                borderRadius: '24px',
                cursor: 'pointer',
                textAlign: 'center',
                border: '3px solid',
                borderColor: medsTaken ? 'var(--success-green)' : '#D0D0D0',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '200px'
              }}
            >
              <h2 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 32px)' }}>
                {medsTaken ? '✔ Morning Medicines Taken' : 'Tap here if you took your morning medicines'}
              </h2>
            </div>

            <button 
              onClick={startGame}
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--text-dark)',
                padding: '40px',
                borderRadius: '24px',
                border: 'none',
                fontSize: 'clamp(28px, 4vw, 36px)',
                fontWeight: 'bold',
                cursor: 'pointer',
                boxShadow: '0 6px 15px rgba(0, 0, 0, 0.1)',
                minHeight: '200px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              Play Memory Game 🧩
            </button>
          </div>
        ) : (
          /* Landscape responsive grid for Game Cards */
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            maxWidth: '1000px',
            margin: '0 auto'
          }}>
            {/* Dynamic Game Grid */}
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
            
            {/* Next Round Button Trigger */}
            {solved.length === cards.length && (
              <div style={{ 
                marginTop: '40px', 
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '16px'
              }}>
                <div style={{ color: 'var(--success-green)', fontSize: 'clamp(24px, 4vw, 32px)', fontWeight: 'bold' }}>
                  🎉 Shabaash! Round {currentRound} Complete!
                </div>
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
                    boxShadow: '0 4px 10px rgba(0, 0, 0, 0.1)'
                  }}
                >
                  Play Next Round ➡️
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
    );}