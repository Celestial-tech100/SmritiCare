import React, { useState } from 'react';

// Culturally relevant symbols for the North India region
const CARD_SYMBOLS = ['🪔', '🥭', '🪷', '🛕'];

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('dashboard');
  const [medsTaken, setMedsTaken] = useState(false);

  // Game State Variables
  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [solved, setSolved] = useState([]);

  // Function to initialize and shuffle the game board
  const startGame = () => {
    const shuffled = [...CARD_SYMBOLS, ...CARD_SYMBOLS]
      .sort(() => Math.random() - 0.5)
      .map((symbol, id) => ({ id, symbol }));
    setCards(shuffled);
    setFlipped([]);
    setSolved([]);
    setCurrentScreen('game');
  };

  // Function to handle flipping a card
  const handleCardClick = (index) => {
    // Prevent clicking if 2 cards are already flipped, or if clicking an already solved/flipped card
    if (flipped.length === 2 || flipped.includes(index) || solved.includes(index)) return;
    
    const newFlipped = [...flipped, index];
    setFlipped(newFlipped);

    // Check for match if two cards are flipped
    if (newFlipped.length === 2) {
      const isMatch = cards[newFlipped[0]].symbol === cards[newFlipped[1]].symbol;
      
      setTimeout(() => {
        if (isMatch) {
          setSolved([...solved, newFlipped[0], newFlipped[1]]);
        }
        setFlipped([]); // Flip back over if not a match
      }, 1000); // 1 second delay so the user can see the cards
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      
      {/* Top App Bar */}
      <header style={{ backgroundColor: 'var(--primary-purple)', color: 'white', padding: '24px 16px', textAlign: 'center', position: 'relative' }}>
        {/* Back Button (Only shows when playing the game) */}
        {currentScreen === 'game' && (
          <button 
            onClick={() => setCurrentScreen('dashboard')}
            style={{ position: 'absolute', left: '16px', top: '24px', background: 'none', border: 'none', color: 'var(--accent-gold)', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer' }}
          >
            ◀ Back
          </button>
        )}
        <h1 style={{ margin: 0, fontSize: '28px' }}>SmritiCare</h1>
        <p style={{ margin: '6px 0 0 0', fontSize: '18px', opacity: 0.9 }}>
          {currentScreen === 'dashboard' ? 'Welcome back, Ji' : 'Brain Training'}
        </p>
      </header>

      {/* Main Action Area */}
      <main style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Conditional Rendering: Show Dashboard OR Game based on state */}
        {currentScreen === 'dashboard' ? (
          <>
            <div 
              onClick={() => setMedsTaken(!medsTaken)}
              style={{
                backgroundColor: medsTaken ? 'var(--success-green)' : '#F0F0F0',
                color: medsTaken ? 'white' : 'var(--text-dark)',
                padding: '24px',
                borderRadius: '16px',
                cursor: 'pointer',
                textAlign: 'center',
                border: '2px solid',
                borderColor: medsTaken ? 'var(--success-green)' : '#D0D0D0',
                transition: 'all 0.2s ease'
              }}
            >
              <h2 style={{ margin: 0, fontSize: '22px' }}>
                {medsTaken ? '✔ Morning Medicines Taken' : 'Tap here if you took your morning medicines'}
              </h2>
            </div>

            <button 
              onClick={startGame} // Navigates to game
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--text-dark)',
                padding: '26px',
                borderRadius: '16px',
                border: 'none',
                fontSize: '24px',
                fontWeight: 'bold',
                cursor: 'pointer',
                boxShadow: '0 4px 10px rgba(0, 0, 0, 0.1)'
              }}
            >
              Play Memory Game 🧩
            </button>
          </>
        ) : (
          /* Game Grid Layout */
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
            {cards.map((card, index) => {
              const isFlipped = flipped.includes(index) || solved.includes(index);
              
              return (
                <div 
                  key={index}
                  onClick={() => handleCardClick(index)}
                  style={{
                    backgroundColor: isFlipped ? 'white' : 'var(--primary-purple)',
                    border: '2px solid var(--primary-purple)',
                    height: '120px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '48px',
                    borderRadius: '16px',
                    cursor: 'pointer',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                    transition: 'background-color 0.3s ease'
                  }}
                >
                  {isFlipped ? card.symbol : '❓'}
                </div>
              );
            })}
            
            {/* Win Condition Message */}
            {solved.length === cards.length && (
              <div style={{ gridColumn: 'span 2', textAlign: 'center', color: 'var(--success-green)', fontSize: '24px', fontWeight: 'bold', marginTop: '20px' }}>
                🎉 Shabaash! You found them all!
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}