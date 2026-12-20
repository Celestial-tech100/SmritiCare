import { useMemo, useState } from 'react';
import { sound } from '../../utils/audio';
import { speech } from '../../utils/speech';

const DEFAULT_REMINISCENCE_STORIES = [
  {
    id: 'default-1',
    isCustomPhoto: false,
    titleHi: 'दीवाली की शाम',
    titleEn: 'Diwali Evening',
    image: '🪔✨👨‍👩‍👧‍👦',
    questionHi: 'तस्वीर में आपके साथ कौन हैं?',
    questionEn: 'Who is with you in this picture?',
    hintHi: 'ये आपके बड़े बेटे हैं जो दिल्ली में रहते हैं।',
    hintEn: 'He is your elder son who lives in Delhi.',
    correctAnswer: 'राहुल (बेटा)',
    correctAnswerEn: 'Rahul (Son)',
    optionsHi: ['राहुल (बेटा)', 'सुरेश (पड़ोसी)', 'अमित (सहकर्मी)'],
    optionsEn: ['Rahul (Son)', 'Suresh (Neighbor)', 'Amit (Colleague)'],
    storyHi: 'यह तस्वीर 2022 में दीवाली की पूजा के समय ली गई थी जब राहुल घर आया था।',
    storyEn: 'This was taken during Diwali puja in 2022 when Rahul came home.'
  },
  {
    id: 'default-2',
    isCustomPhoto: false,
    titleHi: 'पवित्र गंगा घाट',
    titleEn: 'Holy Ganga Ghat',
    image: '🛕🌊⛵',
    questionHi: 'यह पावन तीर्थ स्थल कौन सा है?',
    questionEn: 'Which holy pilgrimage city is this?',
    hintHi: 'जहाँ शाम को भव्य गंगा आरती होती है।',
    hintEn: 'Where the grand evening Ganga Aarti takes place.',
    correctAnswer: 'वाराणसी (काशी)',
    correctAnswerEn: 'Varanasi (Kashi)',
    optionsHi: ['वाराणसी (काशी)', 'गोवा', 'जयपुर'],
    optionsEn: ['Varanasi (Kashi)', 'Goa', 'Jaipur'],
    storyHi: 'आप और अम्मा जी यहाँ 2019 में दर्शन करने गए थे। बहुत शांतिपूर्ण अनुभव था।',
    storyEn: 'You and Amma Ji visited here in 2019. It was such a peaceful journey.'
  },
  {
    id: 'default-3',
    isCustomPhoto: false,
    titleHi: 'छोटी गुड़िया का जन्मदिन',
    titleEn: "Granddaughter's Birthday",
    image: '🎂👧🎈',
    questionHi: 'यह प्यारी बच्ची कौन है?',
    questionEn: 'Who is this lovely little girl?',
    hintHi: 'आपकी सबसे छोटी पोती, जिसे आपकी कहानियां बहुत पसंद हैं।',
    hintEn: 'Your youngest granddaughter who loves hearing your bedtime stories.',
    correctAnswer: 'प्रिया (पोती)',
    correctAnswerEn: 'Priya (Granddaughter)',
    optionsHi: ['प्रिया (पोती)', 'अनीता (चाची)', 'सुनीता (दीदी)'],
    optionsEn: ['Priya (Granddaughter)', 'Anita (Aunt)', 'Sunita (Sister)'],
    storyHi: 'प्रिया के 5वें जन्मदिन पर आपने उसे सुंदर गुड़िया उपहार में दी थी।',
    storyEn: "On Priya's 5th birthday, you gifted her a beautiful doll."
  }
];

const FALLBACK_DISTRACTORS_EN = ['Suresh (Neighbor)', 'Amit (Colleague)', 'Meera (Aunt)', 'Ravi (Doctor)'];
const FALLBACK_DISTRACTORS_HI = ['सुरेश (पड़ोसी)', 'अमित (सहकर्मी)', 'मीरा (चाची)', 'रवि (डॉक्टर)'];

function buildStoryList(customPhotos = []) {
  const validPhotos = (Array.isArray(customPhotos) ? customPhotos : []).filter((p) => Boolean(p?.imageData));
  if (validPhotos.length === 0) {
    return DEFAULT_REMINISCENCE_STORIES;
  }

  const customStories = validPhotos.map((photo, idx) => {
    const labelEn = `${photo.personName} (${photo.relation})`;
    const labelHi = `${photo.personName} (${photo.relationHi || photo.relation})`;

    const otherNamesEn = validPhotos
      .filter((p) => p.id !== photo.id)
      .map((p) => `${p.personName} (${p.relation})`);
    const otherNamesHi = validPhotos
      .filter((p) => p.id !== photo.id)
      .map((p) => `${p.personName} (${p.relationHi || p.relation})`);

    const supplied = Array.isArray(photo.distractors) ? photo.distractors.filter(Boolean) : [];
    const poolEn = Array.from(new Set([...supplied, ...otherNamesEn, ...FALLBACK_DISTRACTORS_EN]))
      .filter((item) => item !== labelEn)
      .slice(0, 2);
    const poolHi = Array.from(new Set([...supplied, ...otherNamesHi, ...FALLBACK_DISTRACTORS_HI]))
      .filter((item) => item !== labelHi)
      .slice(0, 2);

    const shift = idx % 3;
    const rawEn = [labelEn, ...poolEn];
    const rawHi = [labelHi, ...poolHi];
    const optionsEn = rawEn.map((_, i) => rawEn[(i + shift) % rawEn.length]);
    const optionsHi = rawHi.map((_, i) => rawHi[(i + shift) % rawHi.length]);

    return {
      id: photo.id || `custom-${idx}`,
      isCustomPhoto: true,
      imageData: photo.imageData,
      titleEn: photo.title || labelEn,
      titleHi: photo.title || labelHi,
      questionEn: photo.question || 'Who is in this family photo?',
      questionHi: photo.question || 'इस पारिवारिक तस्वीर में कौन हैं?',
      hintEn: photo.hint || `This is your beloved ${photo.relation}.`,
      hintHi: photo.hint || `ये आपके प्रिय ${photo.relationHi || photo.relation} हैं।`,
      correctAnswerEn: labelEn,
      correctAnswer: labelHi,
      optionsEn,
      optionsHi,
      storyEn: photo.story || `A cherished family memory with ${labelEn}.`,
      storyHi: photo.story || `${labelHi} के साथ एक प्यारी पारिवारिक याद।`
    };
  });

  if (customStories.length >= 3) {
    return customStories;
  }
  return [...customStories, ...DEFAULT_REMINISCENCE_STORIES.slice(0, 3 - customStories.length)];
}

export default function TasveerPehchano({ t, lang, familyPhotos = [], onEndGame, onWinGame }) {
  const stories = useMemo(() => buildStoryList(familyPhotos), [familyPhotos]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [answeredCorrectly, setAnsweredCorrectly] = useState(false);
  const [showStory, setShowStory] = useState(false);
  const [winRecorded, setWinRecorded] = useState(false);

  const safeIndex = Math.min(currentIndex, stories.length - 1);
  const currentItem = stories[safeIndex];
  const customPhotoCount = useMemo(
    () => (Array.isArray(familyPhotos) ? familyPhotos.filter((p) => Boolean(p?.imageData)).length : 0),
    [familyPhotos]
  );

  const handleSelect = (option) => {
    sound.playCardFlip();
    setSelectedOption(option);

    const isMatch =
      (lang === 'hi' && option === currentItem.correctAnswer) ||
      (lang === 'en' && option === currentItem.correctAnswerEn);

    if (isMatch) {
      sound.playMatchSuccess();
      setAnsweredCorrectly(true);
      setShowStory(true);
      speech.speak(t.quizCorrect, lang);
      if (safeIndex === stories.length - 1 && !winRecorded) {
        setWinRecorded(true);
        if (onWinGame) {
          onWinGame({
            summary: `Family Vault (${stories.length}/${stories.length} Memories Recalled${customPhotoCount > 0 ? `, ${customPhotoCount} Family Photos` : ''})`
          });
        }
      }
    } else {
      sound.playGentleMiss();
      speech.speak(lang === 'hi' ? currentItem.hintHi : currentItem.hintEn, lang);
    }
  };

  const handleNext = () => {
    sound.playCardFlip();
    if (safeIndex < stories.length - 1) {
      setCurrentIndex(safeIndex + 1);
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
  const isFinished = safeIndex === stories.length - 1 && answeredCorrectly;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', width: '100%', padding: '10px' }}>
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
        gap: '10px'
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

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {currentItem.isCustomPhoto && (
            <span className="tag-badge" style={{ backgroundColor: '#EDE9FE', color: 'var(--primary-purple)' }}>
              📸 {lang === 'hi' ? 'आपके परिवार की तस्वीर' : 'Family Photo'}
            </span>
          )}
          <span style={{ fontSize: 'calc(18px * var(--font-scale))', fontWeight: 'bold', color: 'var(--primary-purple)' }}>
            {lang === 'hi'
              ? `यादें: ${safeIndex + 1} / ${stories.length}`
              : `Memory: ${safeIndex + 1} of ${stories.length}`}
          </span>
        </div>
      </div>

      <div style={{
        backgroundColor: 'white',
        borderRadius: '28px',
        padding: '32px',
        boxShadow: 'var(--shadow-md)',
        border: '3px solid var(--accent-gold)',
        textAlign: 'center'
      }}>
        {/* Unlabeled Photo Frame — never spoils the answer below the picture */}
        <div style={{
          minHeight: '230px',
          backgroundColor: 'var(--accent-gold-soft)',
          borderRadius: '20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          border: currentItem.isCustomPhoto ? '4px solid var(--primary-purple)' : '4px dashed var(--accent-gold)',
          marginBottom: '24px',
          padding: currentItem.isCustomPhoto ? '14px' : '20px',
          overflow: 'hidden'
        }}>
          {currentItem.isCustomPhoto ? (
            <img
              src={currentItem.imageData}
              alt={lang === 'hi' ? 'पारिवारिक तस्वीर' : 'Family memory photo'}
              style={{
                maxHeight: '260px',
                maxWidth: '100%',
                borderRadius: '14px',
                objectFit: 'cover',
                boxShadow: '0 8px 20px rgba(74, 40, 130, 0.22)'
              }}
            />
          ) : (
            <span style={{ fontSize: 'calc(72px * var(--font-scale))', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.15))' }}>
              {currentItem.image}
            </span>
          )}
        </div>

        <h3 style={{ fontSize: 'calc(clamp(22px, 3.5vw, 28px) * var(--font-scale))', color: 'var(--text-dark)', margin: '0 0 10px' }}>
          {lang === 'hi' ? currentItem.questionHi : currentItem.questionEn}
        </h3>

        <p style={{ color: 'var(--text-muted)', fontSize: 'calc(18px * var(--font-scale))', margin: '0 0 24px', fontStyle: 'italic' }}>
          💡 {t.quizHintLabel} {lang === 'hi' ? currentItem.hintHi : currentItem.hintEn}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '28px' }}>
          {options.map((opt, i) => {
            const isChosen = selectedOption === opt;
            const isCorrect =
              (lang === 'hi' && opt === currentItem.correctAnswer) ||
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
                style={{ backgroundColor: bg, border, color, padding: '20px', borderRadius: '16px', fontSize: 'calc(20px * var(--font-scale))' }}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {showStory && (
          <div style={{
            backgroundColor: 'var(--success-green-light)',
            border: '2px solid var(--success-green)',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '24px',
            animation: 'bounceCelebration 0.4s ease-out'
          }}>
            <p style={{ margin: '0 0 8px', fontSize: 'calc(20px * var(--font-scale))', fontWeight: 'bold', color: 'var(--success-green)' }}>
              {t.quizCorrect}
            </p>
            <p style={{ margin: 0, fontSize: 'calc(18px * var(--font-scale))', color: 'var(--text-dark)' }}>
              🌸 {lang === 'hi' ? currentItem.storyHi : currentItem.storyEn}
            </p>
          </div>
        )}

        {answeredCorrectly && !isFinished && (
          <button
            onClick={handleNext}
            className="elder-btn"
            style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontSize: 'calc(20px * var(--font-scale))', padding: '16px 36px' }}
          >
            {t.quizNext}
          </button>
        )}

        {isFinished && (
          <div style={{ marginTop: '16px' }}>
            <p style={{ fontSize: 'calc(22px * var(--font-scale))', fontWeight: 'bold', color: 'var(--success-green)' }}>
              {t.quizComplete}
            </p>
            <button
              onClick={() => {
                sound.playCardFlip();
                onEndGame();
              }}
              className="elder-btn"
              style={{ backgroundColor: 'var(--primary-purple)', color: 'white', fontSize: 'calc(20px * var(--font-scale))', marginTop: '12px' }}
            >
              ◀ {t.endGame}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
