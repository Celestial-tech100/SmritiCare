import { useState } from 'react';
import { sound } from '../../utils/audio';
import { speech } from '../../utils/speech';

const DEFAULT_REMINISCENCE_STORIES = [
  {
    id: 1,
    titleHi: "दीवाली की शाम",
    titleEn: "Diwali Evening",
    image: "🪔✨👨‍👩‍👧‍👦",
    questionHi: "तस्वीर में आपके साथ कौन हैं?",
    questionEn: "Who is with you in this picture?",
    hintHi: "ये आपके बड़े बेटे हैं जो दिल्ली में रहते हैं।",
    hintEn: "He is your elder son who lives in Delhi.",
    correctAnswer: "राहुल (बेटा)",
    correctAnswerEn: "Rahul (Son)",
    optionsHi: ["राहुल (बेटा)", "सुरेश (पड़ोसी)", "अमित (सहकर्मी)"],
    optionsEn: ["Rahul (Son)", "Suresh (Neighbor)", "Amit (Colleague)"],
    storyHi: "यह तस्वीर 2022 में दीवाली की पूजा के समय ली गई थी जब राहुल घर आया था।",
    storyEn: "This was taken during Diwali puja in 2022 when Rahul came home."
  },
  {
    id: 2,
    titleHi: "पवित्र गंगा घाट",
    titleEn: "Holy Ganga Ghat",
    image: "🛕🌊⛵",
    questionHi: "यह पावन तीर्थ स्थल कौन सा है?",
    questionEn: "Which holy pilgrimage city is this?",
    hintHi: "जहाँ शाम को भव्य गंगा आरती होती है।",
    hintEn: "Where the grand evening Ganga Aarti takes place.",
    correctAnswer: "वाराणसी (काशी)",
    correctAnswerEn: "Varanasi (Kashi)",
    optionsHi: ["वाराणसी (काशी)", "गोवा", "जयपुर"],
    optionsEn: ["Varanasi (Kashi)", "Goa", "Jaipur"],
    storyHi: "आप और अम्मा जी यहाँ 2019 में दर्शन करने गए थे। बहुत शांतिपूर्ण अनुभव था।",
    storyEn: "You and Amma Ji visited here in 2019. It was such a peaceful journey."
  },
  {
    id: 3,
    titleHi: "छोटी गुड़िया का जन्मदिन",
    titleEn: "Granddaughter's Birthday",
    image: "🎂👧🎈",
    questionHi: "यह प्यारी बच्ची कौन है?",
    questionEn: "Who is this lovely little girl?",
    hintHi: "आपकी सबसे छोटी पोती, जिसे आपकी कहानियां बहुत पसंद हैं।",
    hintEn: "Your youngest granddaughter who loves hearing your bedtime stories.",
    correctAnswer: "प्रिया (पोती)",
    correctAnswerEn: "Priya (Granddaughter)",
    optionsHi: ["प्रिया (पोती)", "अनीता (चाची)", "सुनीता (दीदी)"],
    optionsEn: ["Priya (Granddaughter)", "Anita (Aunt)", "Sunita (Sister)"],
    storyHi: "प्रिया के 5वें जन्मदिन पर आपने उसे सुंदर गुड़िया उपहार में दी थी।",
    storyEn: "On Priya's 5th birthday, you gifted her a beautiful doll."
  }
];

export default function TasveerPehchano({ t, lang, onEndGame, onWinGame }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [answeredCorrectly, setAnsweredCorrectly] = useState(false);
  const [showStory, setShowStory] = useState(false);
  const [winRecorded, setWinRecorded] = useState(false);

  const currentItem = DEFAULT_REMINISCENCE_STORIES[currentIndex];

  const handleSelect = (option) => {
    sound.playCardFlip();
    setSelectedOption(option);

    const isMatch = (lang === 'hi' && option === currentItem.correctAnswer) ||
                    (lang === 'en' && option === currentItem.correctAnswerEn);

    if (isMatch) {
      sound.playMatchSuccess();
      setAnsweredCorrectly(true);
      setShowStory(true);
      speech.speak(t.quizCorrect, lang);
      if (currentIndex === DEFAULT_REMINISCENCE_STORIES.length - 1 && !winRecorded) {
        setWinRecorded(true);
        if (onWinGame) {
          onWinGame({ summary: `Family Vault (${DEFAULT_REMINISCENCE_STORIES.length}/3 Memories Recalled)` });
        }
      }
    } else {
      sound.playGentleMiss();
      speech.speak(lang === 'hi' ? currentItem.hintHi : currentItem.hintEn, lang);
    }
  };

  const handleNext = () => {
    sound.playCardFlip();
    if (currentIndex < DEFAULT_REMINISCENCE_STORIES.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedOption(null);
      setAnsweredCorrectly(false);
      setShowStory(false);
    } else {
      sound.playVictory();
      speech.speak(t.quizComplete, lang);
      setShowStory(true);
      setAnsweredCorrectly(true);
    }
  };

  const options = lang === 'hi' ? currentItem.optionsHi : currentItem.optionsEn;
  const isFinished = currentIndex === DEFAULT_REMINISCENCE_STORIES.length - 1 && answeredCorrectly;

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
            fontSize: '16px'
          }}
        >
          ◀ {t.endGame}
        </button>

        <span style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--primary-purple)' }}>
          {lang === 'hi' ? `यादें: ${currentIndex + 1} / ${DEFAULT_REMINISCENCE_STORIES.length}` : `Memory: ${currentIndex + 1} of ${DEFAULT_REMINISCENCE_STORIES.length}`}
        </span>
      </div>

      {/* Main Memory Photo Card */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '28px',
        padding: '36px',
        boxShadow: 'var(--shadow-md)',
        border: '3px solid var(--accent-gold)',
        textAlign: 'center'
      }}>
        {/* Frame / Illustration */}
        <div style={{
          height: '200px',
          backgroundColor: 'var(--accent-gold-soft)',
          borderRadius: '20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          border: '4px dashed var(--accent-gold)',
          marginBottom: '24px'
        }}>
          <span style={{ fontSize: '72px', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.15))' }}>
            {currentItem.image}
          </span>
          <span style={{ fontWeight: 'bold', fontSize: '18px', color: 'var(--primary-purple)', marginTop: '8px' }}>
            {lang === 'hi' ? currentItem.titleHi : currentItem.titleEn}
          </span>
        </div>

        {/* Question & Hint */}
        <h3 style={{
          fontSize: 'clamp(22px, 3.5vw, 28px)',
          color: 'var(--text-dark)',
          margin: '0 0 10px'
        }}>
          {lang === 'hi' ? currentItem.questionHi : currentItem.questionEn}
        </h3>

        <p style={{
          color: 'var(--text-muted)',
          fontSize: '18px',
          margin: '0 0 24px',
          fontStyle: 'italic'
        }}>
          💡 {t.quizHintLabel} {lang === 'hi' ? currentItem.hintHi : currentItem.hintEn}
        </p>

        {/* Option Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '28px' }}>
          {options.map((opt, i) => {
            const isChosen = selectedOption === opt;
            const isCorrect = (lang === 'hi' && opt === currentItem.correctAnswer) ||
                              (lang === 'en' && opt === currentItem.correctAnswerEn);

            let bg = 'white';
            let border = '2px solid #DCDCDC';
            let color = 'var(--text-dark)';

            if (isChosen) {
              if (isCorrect) {
                bg = 'var(--success-green)';
                border = '2px solid var(--success-green)';
                color = 'white';
              } else {
                bg = 'var(--accent-gold-soft)';
                border = '2px solid var(--accent-gold)';
              }
            }

            return (
              <button
                key={i}
                onClick={() => handleSelect(opt)}
                className="elder-btn"
                style={{
                  backgroundColor: bg,
                  border: border,
                  color: color,
                  padding: '20px',
                  borderRadius: '16px',
                  fontSize: '20px'
                }}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {/* Warm Story Reminiscence Box */}
        {showStory && (
          <div style={{
            backgroundColor: 'var(--success-green-light)',
            border: '2px solid var(--success-green)',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '24px',
            animation: 'bounceCelebration 0.4s ease-out'
          }}>
            <p style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: 'bold', color: 'var(--success-green)' }}>
              {t.quizCorrect}
            </p>
            <p style={{ margin: 0, fontSize: '18px', color: 'var(--text-dark)' }}>
              🌸 {lang === 'hi' ? currentItem.storyHi : currentItem.storyEn}
            </p>
          </div>
        )}

        {/* Action Button */}
        {answeredCorrectly && !isFinished && (
          <button
            onClick={handleNext}
            className="elder-btn"
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: 'var(--text-dark)',
              fontSize: '20px',
              padding: '16px 36px'
            }}
          >
            {t.quizNext}
          </button>
        )}

        {isFinished && (
          <div style={{ marginTop: '16px' }}>
            <p style={{ fontSize: '22px', fontWeight: 'bold', color: 'var(--success-green)' }}>
              {t.quizComplete}
            </p>
            <button
              onClick={() => {
                sound.playCardFlip();
                onEndGame();
              }}
              className="elder-btn"
              style={{
                backgroundColor: 'var(--primary-purple)',
                color: 'white',
                fontSize: '20px',
                marginTop: '12px'
              }}
            >
              ◀ {t.endGame}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
