import { useState } from 'react';
import { sound } from '../../utils/audio';
import { speech } from '../../utils/speech';

const SYMBOL_POOL = [
  { id: 'diya', symbol: '🪔', hi: 'दीया', en: 'Diya' },
  { id: 'mango', symbol: '🥭', hi: 'आम', en: 'Mango' },
  { id: 'lotus', symbol: '🪷', hi: 'कमल', en: 'Lotus' },
  { id: 'temple', symbol: '🛕', hi: 'मंदिर', en: 'Temple' },
  { id: 'peacock', symbol: '🦚', hi: 'मोर', en: 'Peacock' },
  { id: 'elephant', symbol: '🐘', hi: 'हाथी', en: 'Elephant' },
  { id: 'chai', symbol: '☕', hi: 'चाय', en: 'Chai' },
  { id: 'kite', symbol: '🪁', hi: 'पतंग', en: 'Kite' },
  { id: 'veena', symbol: '🪕', hi: 'वीणा', en: 'Veena' },
  { id: 'auto', symbol: '🛺', hi: 'ऑटो', en: 'Auto' }
];

function buildRoundData(roundNum) {
  const shuffled = [...SYMBOL_POOL].sort(() => Math.random() - 0.5).slice(0, 6);
  const pages = [
    { pageNum: 1, left: shuffled[0], right: shuffled[1] },
    { pageNum: 2, left: shuffled[2], right: shuffled[3] },
    { pageNum: 3, left: shuffled[4], right: shuffled[5] }
  ];
  // Round 1 always asks Page 1 ("1st page me konsi do picture thi")
  const targetPageIndex = roundNum === 1 ? 0 : Math.floor(Math.random() * 3);
  const options = [...shuffled].sort(() => Math.random() - 0.5);
  return { pages, targetPageIndex, options };
}

export default function LeftRightRecall({ t, lang, onEndGame, onWinGame }) {
  const [round, setRound] = useState(1);
  const [roundData, setRoundData] = useState(() => buildRoundData(1));
  const [phase, setPhase] = useState('study'); // 'study' | 'test' | 'won'
  const [studyPageIdx, setStudyPageIdx] = useState(0);
  const [chosenLeft, setChosenLeft] = useState(null);
  const [chosenRight, setChosenRight] = useState(null);
  const [activeSlot, setActiveSlot] = useState('left'); // 'left' | 'right'
  const [feedback, setFeedback] = useState('');
  const [attempts, setAttempts] = useState(0);

  const currentStudyPage = roundData.pages[studyPageIdx];
  const targetPage = roundData.pages[roundData.targetPageIndex];

  const speakStudyPage = (pageObj) => {
    const leftName = lang === 'hi' ? pageObj.left.hi : pageObj.left.en;
    const rightName = lang === 'hi' ? pageObj.right.hi : pageObj.right.en;
    const msg = lang === 'hi'
      ? `पन्ना ${pageObj.pageNum}: बाईं तरफ ${leftName}, दाईं तरफ ${rightName}`
      : `Page ${pageObj.pageNum}: Left is ${leftName}, Right is ${rightName}`;
    speech.speak(msg, lang);
  };

  const handleNextStudyPage = () => {
    sound.playCardFlip();
    if (studyPageIdx < 2) {
      const nextIdx = studyPageIdx + 1;
      setStudyPageIdx(nextIdx);
      speakStudyPage(roundData.pages[nextIdx]);
    } else {
      setPhase('test');
      const askMsg = lang === 'hi'
        ? `बताइए पन्ने नंबर ${targetPage.pageNum} पर बाईं और दाईं तरफ कौन सी दो तस्वीरें थीं?`
        : `Which two pictures were on Page ${targetPage.pageNum} — Left and Right?`;
      speech.speak(askMsg, lang);
    }
  };

  const handlePickOption = (item) => {
    sound.playCardFlip();
    setFeedback('');
    if (activeSlot === 'left') {
      setChosenLeft(item);
      if (!chosenRight) setActiveSlot('right');
    } else {
      setChosenRight(item);
      if (!chosenLeft) setActiveSlot('left');
    }
  };

  const handleVerify = () => {
    if (!chosenLeft || !chosenRight) return;
    setAttempts((a) => a + 1);

    const exactMatch = chosenLeft.id === targetPage.left.id && chosenRight.id === targetPage.right.id;
    const swappedMatch = chosenLeft.id === targetPage.right.id && chosenRight.id === targetPage.left.id;

    if (exactMatch) {
      sound.playVictory();
      setPhase('won');
      const winMsg = lang === 'hi'
        ? `शाबाश! पन्ना ${targetPage.pageNum} की दोनों बाईं और दाईं तस्वीरें बिल्कुल सही हैं!`
        : `Shabaash! Both Left and Right pictures from Page ${targetPage.pageNum} are spot on!`;
      setFeedback(winMsg);
      speech.speak(winMsg, lang);
      if (onWinGame) {
        onWinGame({ summary: `Page ${targetPage.pageNum} Left-Right Recall (${attempts + 1} try)` });
      }
    } else if (swappedMatch) {
      sound.playGentleMiss();
      const swapHint = lang === 'hi'
        ? 'दोनों तस्वीरें सही चुनी हैं! बस बायां (Left) और दायां (Right) आपस में बदल कर देखें।'
        : 'Both pictures are from that page! Just swap Left and Right.';
      setFeedback(swapHint);
      speech.speak(swapHint, lang);
    } else {
      sound.playGentleMiss();
      const missHint = lang === 'hi'
        ? `आराम से याद करें — पन्ने ${targetPage.pageNum} पर दो अलग चित्र थे। दोबारा कोशिश करें!`
        : `Think calmly — Page ${targetPage.pageNum} had a different Left & Right pair. Try again!`;
      setFeedback(missHint);
      speech.speak(missHint, lang);
    }
  };

  const startNextRound = () => {
    sound.playCardFlip();
    const nextRound = round + 1;
    const nextData = buildRoundData(nextRound);
    setRound(nextRound);
    setRoundData(nextData);
    setPhase('study');
    setStudyPageIdx(0);
    setChosenLeft(null);
    setChosenRight(null);
    setActiveSlot('left');
    setFeedback('');
    setAttempts(0);
  };

  return (
    <div style={{ maxWidth: '880px', margin: '0 auto', width: '100%', padding: '10px' }}>
      {/* Top Bar */}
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

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="tag-badge" style={{ backgroundColor: '#FEF3C7', color: '#B45309' }}>
            {lang === 'hi' ? 'विशेषज्ञ (Expert)' : 'Expert'}
          </span>
          <span style={{ fontSize: 'calc(18px * var(--font-scale))', fontWeight: '800', color: 'var(--primary-purple)' }}>
            {lang === 'hi' ? `बायां–दायां स्मृति • दौर ${round}` : `Left–Right Thinking • Round ${round}`}
          </span>
        </div>
      </div>

      {/* Main Card */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '28px',
        padding: '32px',
        boxShadow: 'var(--shadow-md)',
        border: '3px solid var(--accent-gold)',
        textAlign: 'center'
      }}>
        {phase === 'study' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
              <span className="tag-badge" style={{ backgroundColor: 'var(--primary-purple)', color: 'white', fontSize: 'calc(14px * var(--font-scale))' }}>
                📖 {lang === 'hi' ? `पन्ना ${currentStudyPage.pageNum} / 3 (ध्यान से देखें)` : `Page ${currentStudyPage.pageNum} of 3 (Study Carefully)`}
              </span>
              <button
                type="button"
                onClick={() => speakStudyPage(currentStudyPage)}
                style={{
                  backgroundColor: 'var(--accent-gold-soft)',
                  border: '1.5px solid var(--accent-gold)',
                  borderRadius: '999px',
                  padding: '8px 14px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  fontSize: 'calc(14px * var(--font-scale))'
                }}
              >
                🔊 {lang === 'hi' ? 'सुनें' : 'Read Aloud'}
              </button>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '20px',
              marginBottom: '28px'
            }}>
              {/* Left Picture */}
              <div style={studyBoxStyle('var(--primary-purple)')}>
                <span className="tag-badge" style={{ backgroundColor: '#EDE9FE', color: 'var(--primary-purple)', marginBottom: '10px' }}>
                  ⬅️ {lang === 'hi' ? 'बायां (LEFT)' : 'LEFT SIDE'}
                </span>
                <div style={{ fontSize: 'calc(72px * var(--font-scale))', lineHeight: 1.1 }}>{currentStudyPage.left.symbol}</div>
                <div style={{ fontSize: 'calc(22px * var(--font-scale))', fontWeight: '800', marginTop: '10px', color: 'var(--text-dark)' }}>
                  {lang === 'hi' ? currentStudyPage.left.hi : currentStudyPage.left.en}
                </div>
              </div>

              {/* Right Picture */}
              <div style={studyBoxStyle('var(--accent-gold)')}>
                <span className="tag-badge" style={{ backgroundColor: 'var(--accent-gold-soft)', color: '#B45309', marginBottom: '10px' }}>
                  ➡️ {lang === 'hi' ? 'दायां (RIGHT)' : 'RIGHT SIDE'}
                </span>
                <div style={{ fontSize: 'calc(72px * var(--font-scale))', lineHeight: 1.1 }}>{currentStudyPage.right.symbol}</div>
                <div style={{ fontSize: 'calc(22px * var(--font-scale))', fontWeight: '800', marginTop: '10px', color: 'var(--text-dark)' }}>
                  {lang === 'hi' ? currentStudyPage.right.hi : currentStudyPage.right.en}
                </div>
              </div>
            </div>

            <button
              onClick={handleNextStudyPage}
              className="elder-btn"
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--text-dark)',
                fontSize: 'calc(20px * var(--font-scale))',
                padding: '16px 36px'
              }}
            >
              {studyPageIdx < 2
                ? (lang === 'hi' ? `अगला पन्ना (${studyPageIdx + 2}/3) ➡️` : `Next Page (${studyPageIdx + 2}/3) ➡️`)
                : (lang === 'hi' ? 'अब याद करके बताएं 🧠' : 'Start Memory Test 🧠')}
            </button>
          </>
        )}

        {(phase === 'test' || phase === 'won') && (
          <>
            <h2 style={{ margin: '0 0 8px', fontSize: 'calc(clamp(22px, 3.5vw, 28px) * var(--font-scale))', color: 'var(--primary-purple)' }}>
              {lang === 'hi'
                ? `पन्ने नंबर ${targetPage.pageNum} पर कौन सी दो तस्वीरें थीं?`
                : `Which two pictures were on Page ${targetPage.pageNum}?`}
            </h2>
            <p style={{ margin: '0 0 22px', color: 'var(--text-muted)', fontSize: 'calc(16px * var(--font-scale))' }}>
              {lang === 'hi'
                ? 'पहले बायां (Left) डिब्बा चुनें और नीचे से तस्वीर दबाएं, फिर दायां (Right) भरें।'
                : 'Select the Left slot and tap a picture below, then fill the Right slot.'}
            </p>

            {/* Left & Right Answer Slots */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '18px',
              marginBottom: '26px'
            }}>
              <div
                onClick={() => phase === 'test' && setActiveSlot('left')}
                style={{
                  padding: '20px',
                  borderRadius: '20px',
                  border: phase === 'won'
                    ? '3px solid var(--success-green)'
                    : activeSlot === 'left'
                      ? '3px solid var(--primary-purple)'
                      : '2px dashed #CBD5E1',
                  backgroundColor: phase === 'won' ? 'var(--success-green-light)' : activeSlot === 'left' ? '#F5F2FA' : '#FAFAFA',
                  cursor: phase === 'test' ? 'pointer' : 'default'
                }}
              >
                <div style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '800', color: 'var(--primary-purple)', marginBottom: '8px' }}>
                  ⬅️ {lang === 'hi' ? 'बायां (LEFT)' : 'LEFT PICTURE'}
                </div>
                {chosenLeft ? (
                  <>
                    <div style={{ fontSize: 'calc(54px * var(--font-scale))', lineHeight: 1 }}>{chosenLeft.symbol}</div>
                    <div style={{ fontWeight: '800', marginTop: '6px' }}>{lang === 'hi' ? chosenLeft.hi : chosenLeft.en}</div>
                  </>
                ) : (
                  <div style={{ fontSize: 'calc(16px * var(--font-scale))', color: '#94A3B8', padding: '18px 0' }}>
                    {lang === 'hi' ? 'यहाँ चुनें...' : 'Tap to pick...'}
                  </div>
                )}
              </div>

              <div
                onClick={() => phase === 'test' && setActiveSlot('right')}
                style={{
                  padding: '20px',
                  borderRadius: '20px',
                  border: phase === 'won'
                    ? '3px solid var(--success-green)'
                    : activeSlot === 'right'
                      ? '3px solid var(--accent-gold)'
                      : '2px dashed #CBD5E1',
                  backgroundColor: phase === 'won' ? 'var(--success-green-light)' : activeSlot === 'right' ? 'var(--accent-gold-soft)' : '#FAFAFA',
                  cursor: phase === 'test' ? 'pointer' : 'default'
                }}
              >
                <div style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '800', color: '#B45309', marginBottom: '8px' }}>
                  ➡️ {lang === 'hi' ? 'दायां (RIGHT)' : 'RIGHT PICTURE'}
                </div>
                {chosenRight ? (
                  <>
                    <div style={{ fontSize: 'calc(54px * var(--font-scale))', lineHeight: 1 }}>{chosenRight.symbol}</div>
                    <div style={{ fontWeight: '800', marginTop: '6px' }}>{lang === 'hi' ? chosenRight.hi : chosenRight.en}</div>
                  </>
                ) : (
                  <div style={{ fontSize: 'calc(16px * var(--font-scale))', color: '#94A3B8', padding: '18px 0' }}>
                    {lang === 'hi' ? 'यहाँ चुनें...' : 'Tap to pick...'}
                  </div>
                )}
              </div>
            </div>

            {/* 6 Picture Choices from the 3 Pages */}
            {phase === 'test' && (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                gap: '14px',
                marginBottom: '24px'
              }}>
                {roundData.options.map((opt) => {
                  const isUsed = chosenLeft?.id === opt.id || chosenRight?.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handlePickOption(opt)}
                      style={{
                        padding: '16px 10px',
                        borderRadius: '18px',
                        border: isUsed ? '2.5px solid var(--primary-purple)' : '2px solid #E2E8F0',
                        backgroundColor: isUsed ? '#F3E8FF' : 'white',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <span style={{ fontSize: 'calc(42px * var(--font-scale))', lineHeight: 1 }}>{opt.symbol}</span>
                      <span style={{ fontSize: 'calc(15px * var(--font-scale))', fontWeight: '700', color: 'var(--text-dark)' }}>
                        {lang === 'hi' ? opt.hi : opt.en}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Feedback */}
            {feedback && (
              <div style={{
                padding: '16px',
                borderRadius: '16px',
                marginBottom: '22px',
                backgroundColor: phase === 'won' ? 'var(--success-green-light)' : 'var(--accent-gold-soft)',
                color: phase === 'won' ? 'var(--success-green)' : '#92400E',
                fontWeight: '800',
                fontSize: 'calc(18px * var(--font-scale))'
              }}>
                {feedback}
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {phase === 'test' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playCardFlip();
                      setPhase('study');
                      setStudyPageIdx(0);
                      setFeedback('');
                    }}
                    className="elder-btn"
                    style={{ backgroundColor: '#F1F5F9', color: 'var(--text-dark)', fontSize: 'calc(16px * var(--font-scale))' }}
                  >
                    👀 {lang === 'hi' ? 'पन्ने दोबारा देखें' : 'Review Pages'}
                  </button>
                  <button
                    type="button"
                    disabled={!chosenLeft || !chosenRight}
                    onClick={handleVerify}
                    className="elder-btn"
                    style={{
                      backgroundColor: chosenLeft && chosenRight ? 'var(--accent-gold)' : '#E2E8F0',
                      color: 'var(--text-dark)',
                      fontSize: 'calc(18px * var(--font-scale))',
                      cursor: chosenLeft && chosenRight ? 'pointer' : 'not-allowed'
                    }}
                  >
                    ✓ {t.checkOrder}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onEndGame}
                    className="elder-btn"
                    style={{ backgroundColor: '#F1F5F9', color: 'var(--text-dark)' }}
                  >
                    ◀ {t.endGame}
                  </button>
                  <button
                    type="button"
                    onClick={startNextRound}
                    className="elder-btn"
                    style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)' }}
                  >
                    {t.nextRound}
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const studyBoxStyle = (borderColor) => ({
  backgroundColor: '#FAFAFA',
  borderRadius: '22px',
  padding: '28px 20px',
  border: `3px solid ${borderColor}`,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center'
});
