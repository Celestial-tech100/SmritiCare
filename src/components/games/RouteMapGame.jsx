import { useState } from 'react';
import { sound } from '../../utils/audio';
import { speech } from '../../utils/speech';

const LANDMARKS = [
  { icon: '🏡', hi: 'घर', en: 'Home' },
  { icon: '🛕', hi: 'मंदिर', en: 'Mandir' },
  { icon: '🌳', hi: 'बगीचा', en: 'Park' },
  { icon: '🛒', hi: 'बाज़ार', en: 'Bazaar' },
  { icon: '🏥', hi: 'दवाखाना', en: 'Clinic' },
  { icon: '🏫', hi: 'पाठशाला', en: 'School' },
  { icon: '⛲', hi: 'चौक', en: 'Chauk' },
  { icon: '📮', hi: 'डाकघर', en: 'Post Office' },
  { icon: '🥛', hi: 'डेयरी', en: 'Dairy' },
  { icon: '🪷', hi: 'तालाब', en: 'Talab' },
  { icon: '☕', hi: 'चाय स्टॉल', en: 'Chai Stall' },
  { icon: '🚉', hi: 'स्टेशन', en: 'Station' },
  { icon: '🌾', hi: 'खेत', en: 'Field' },
  { icon: '📚', hi: 'पुस्तकालय', en: 'Library' },
  { icon: '🏦', hi: 'बैंक', en: 'Bank' },
  { icon: '🌼', hi: 'फूल मंडी', en: 'Flower Market' },
  { icon: '🥭', hi: 'आम बाग़', en: 'Mango Grove' },
  { icon: '🪔', hi: 'दीप चौक', en: 'Deep Chauk' },
  { icon: '🎡', hi: 'मेला मैदान', en: 'Mela Ground' },
  { icon: '🚌', hi: 'बस अड्डा', en: 'Bus Stand' },
  { icon: '🥗', hi: 'सब्ज़ी मंडी', en: 'Sabzi Mandi' },
  { icon: '🦚', hi: 'मोर वन', en: 'Peacock Park' },
  { icon: '🌉', hi: 'पुल', en: 'Bridge' },
  { icon: '🎪', hi: 'सत्संग हॉल', en: 'Satsang Hall' },
  { icon: '🍲', hi: 'भोजनालय', en: 'Bhojanalaya' },
  { icon: '🏺', hi: 'कुम्हार गली', en: 'Pottery Lane' },
  { icon: '🚰', hi: 'प्याऊ', en: 'Water Kiosk' },
  { icon: '🧵', hi: 'बुनकर बाज़ार', en: 'Weavers Mart' },
  { icon: '🔔', hi: 'घंटाघर', en: 'Clock Tower' },
  { icon: '🚲', hi: 'साइकिल स्टैंड', en: 'Cycle Stand' },
  { icon: '🪁', hi: 'पतंग मैदान', en: 'Kite Ground' },
  { icon: '🌴', hi: 'खजूर बाग़', en: 'Palm Garden' }
];

function keyOf(r, c) {
  return `${r},${c}`;
}

function getStepDirection(from, to, lang) {
  const dr = to.r - from.r;
  const dc = to.c - from.c;
  if (dc === 1) return { arrow: '➡️', text: lang === 'hi' ? 'दाएं जाएं' : 'Go Right' };
  if (dc === -1) return { arrow: '⬅️', text: lang === 'hi' ? 'बाएं जाएं' : 'Go Left' };
  if (dr === 1) return { arrow: '⬇️', text: lang === 'hi' ? 'नीचे जाएं' : 'Go Down' };
  return { arrow: '⬆️', text: lang === 'hi' ? 'ऊपर जाएं' : 'Go Up' };
}

// Generates a random rectangular grid map with 2 distinct routes from Start to Destination.
// Map size scales up: Lv 1-2 -> 3x3, Lv 3 -> 4x4, Lv 4+ (after level 3) -> 5x6.
function generateRandomMapStage(level) {
  const rows = level <= 2 ? 3 : level === 3 ? 4 : 5;
  const cols = level <= 2 ? 3 : level === 3 ? 4 : 6;

  // Randomly pick one of the 4 corner pairs
  const corners = [
    { start: { r: 0, c: 0 }, dest: { r: rows - 1, c: cols - 1 } },
    { start: { r: 0, c: cols - 1 }, dest: { r: rows - 1, c: 0 } },
    { start: { r: rows - 1, c: 0 }, dest: { r: 0, c: cols - 1 } },
    { start: { r: rows - 1, c: cols - 1 }, dest: { r: 0, c: 0 } }
  ];
  const chosenPair = corners[Math.floor(Math.random() * corners.length)];
  const { start, dest } = chosenPair;

  const dr = dest.r > start.r ? 1 : -1;
  const dc = dest.c > start.c ? 1 : -1;

  // Build Route 1: moves horizontally first for a random bend, then vertically, then finishes horizontally
  const bendCol = Math.max(1, Math.min(cols - 1, 1 + Math.floor(Math.random() * (cols - 1))));
  const route1 = [{ ...start }];
  let cur = { ...start };
  for (let i = 0; i < bendCol; i++) {
    cur = { r: cur.r, c: cur.c + dc };
    route1.push({ ...cur });
  }
  while (cur.r !== dest.r) {
    cur = { r: cur.r + dr, c: cur.c };
    route1.push({ ...cur });
  }
  while (cur.c !== dest.c) {
    cur = { r: cur.r, c: cur.c + dc };
    route1.push({ ...cur });
  }

  // Build Route 2: moves vertically first for a random bend, avoiding Route 1's intermediate bend
  const bendRow = Math.max(1, Math.min(rows - 1, 1 + Math.floor(Math.random() * (rows - 1))));
  const route2 = [{ ...start }];
  cur = { ...start };
  for (let i = 0; i < bendRow; i++) {
    cur = { r: cur.r + dr, c: cur.c };
    route2.push({ ...cur });
  }
  while (cur.c !== dest.c) {
    cur = { r: cur.r, c: cur.c + dc };
    route2.push({ ...cur });
  }
  while (cur.r !== dest.r) {
    cur = { r: cur.r + dr, c: cur.c };
    route2.push({ ...cur });
  }

  // Assign random landmarks to every grid node
  const shuffledLandmarks = [...LANDMARKS].sort(() => Math.random() - 0.5);
  const nodes = {};
  let lmIdx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let lm;
      if (r === start.r && c === start.c) {
        lm = { icon: '🏡', hi: 'प्रारंभ (घर)', en: 'Start (Home)' };
      } else if (r === dest.r && c === dest.c) {
        lm = { icon: '🛕', hi: 'मंज़िल (मंदिर)', en: 'Goal (Mandir)' };
      } else {
        lm = shuffledLandmarks[lmIdx % shuffledLandmarks.length];
        if (lm.icon === '🏡' || lm.icon === '🛕') {
          lmIdx++;
          lm = shuffledLandmarks[lmIdx % shuffledLandmarks.length];
        }
        lmIdx++;
      }
      nodes[keyOf(r, c)] = lm;
    }
  }

  return { level, rows, cols, start, dest, route1, route2, nodes };
}

export default function RouteMapGame({ t, lang, onEndGame, onWinGame }) {
  const [level, setLevel] = useState(1);
  const [stage, setStage] = useState(() => generateRandomMapStage(1));
  const [phase, setPhase] = useState('learn'); // 'learn' | 'test1' | 'test2' | 'won'
  const [previewRoute, setPreviewRoute] = useState(1); // 1 | 2 during learn
  const [walkerIdx, setWalkerIdx] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [mistakes, setMistakes] = useState(0);

  const activeRoute = phase === 'test2' ? stage.route2 : phase === 'test1' ? stage.route1 : previewRoute === 1 ? stage.route1 : stage.route2;
  const walkerPos = phase === 'learn' ? stage.start : activeRoute[walkerIdx] || stage.start;

  const buildDirectionsText = (route) => {
    const steps = [];
    for (let i = 0; i < route.length - 1; i++) {
      const from = route[i];
      const to = route[i + 1];
      const dir = getStepDirection(from, to, lang);
      const targetLandmark = stage.nodes[keyOf(to.r, to.c)];
      const lmName = lang === 'hi' ? targetLandmark.hi : targetLandmark.en;
      steps.push(`${i + 1}. ${dir.arrow} ${dir.text} → ${targetLandmark.icon} ${lmName}`);
    }
    return steps;
  };

  const speakRoute = (routeNum) => {
    const route = routeNum === 1 ? stage.route1 : stage.route2;
    const steps = buildDirectionsText(route);
    const intro = lang === 'hi' ? `रास्ता ${routeNum}: ` : `Route ${routeNum}: `;
    speech.speak(intro + steps.join('. '), lang);
  };

  const startTestPhase = () => {
    sound.playCardFlip();
    setPhase('test1');
    setWalkerIdx(0);
    setMistakes(0);
    const msg = lang === 'hi'
      ? 'परीक्षा भाग 1: अब बिना नक्शे के रास्ता 1 से प्रारंभ से मंज़िल तक जाएं!'
      : 'Test Part 1: Navigate Route 1 from Start to Goal without hints!';
    setFeedback(msg);
    speech.speak(msg, lang);
  };

  const handleStepAttempt = (targetR, targetC) => {
    if (phase !== 'test1' && phase !== 'test2') return;

    const currentPos = activeRoute[walkerIdx];
    const isAdjacent = Math.abs(targetR - currentPos.r) + Math.abs(targetC - currentPos.c) === 1;
    if (!isAdjacent) return;

    const expectedNext = activeRoute[walkerIdx + 1];
    if (expectedNext && expectedNext.r === targetR && expectedNext.c === targetC) {
      const nextIdx = walkerIdx + 1;
      setWalkerIdx(nextIdx);
      setFeedback('');

      if (nextIdx === activeRoute.length - 1) {
        if (phase === 'test1') {
          sound.playMatchSuccess();
          setPhase('test2');
          setWalkerIdx(0);
          const nextMsg = lang === 'hi'
            ? '✅ रास्ता 1 पूरा हुआ! अब प्रारंभ से रास्ता 2 पर चलकर मंज़िल तक पहुंचें!'
            : '✅ Route 1 Complete! Now walk Route 2 from Start to Goal!';
          setFeedback(nextMsg);
          speech.speak(nextMsg, lang);
        } else {
          sound.playVictory();
          setPhase('won');
          const winMsg = lang === 'hi'
            ? `🎉 शाबाश! स्तर ${level} के दोनों रास्ते (रास्ता 1 व 2) सफलतापूर्वक पूरे हुए!`
            : `🎉 Shabaash! Both Route 1 and Route 2 for Stage ${level} completed!`;
          setFeedback(winMsg);
          speech.speak(winMsg, lang);
          if (onWinGame) {
            onWinGame({
              routeLevel: level,
              summary: `Route Map Lv ${level} (${stage.rows}x${stage.cols}, ${mistakes} misses)`
            });
          }
        }
      } else {
        sound.playCardFlip();
      }
    } else {
      sound.playGentleMiss();
      setMistakes((m) => m + 1);
      const routeNum = phase === 'test1' ? 1 : 2;
      const errMsg = lang === 'hi'
        ? `यह मोड़ रास्ता ${routeNum} का नहीं है — कृपया सही दिशा याद करें।`
        : `That turn is not on Route ${routeNum} — try another direction!`;
      setFeedback(errMsg);
    }
  };

  const handleDirectionBtn = (dr, dc) => {
    if (phase !== 'test1' && phase !== 'test2') return;
    const cur = activeRoute[walkerIdx];
    const nr = cur.r + dr;
    const nc = cur.c + dc;
    if (nr >= 0 && nr < stage.rows && nc >= 0 && nc < stage.cols) {
      handleStepAttempt(nr, nc);
    }
  };

  const handleNextLevel = () => {
    sound.playCardFlip();
    const nextLv = level + 1;
    setLevel(nextLv);
    setStage(generateRandomMapStage(nextLv));
    setPhase('learn');
    setPreviewRoute(1);
    setWalkerIdx(0);
    setFeedback('');
    setMistakes(0);
  };

  const handleRegenerateMap = () => {
    sound.playCardFlip();
    setStage(generateRandomMapStage(level));
    setPhase('learn');
    setPreviewRoute(1);
    setWalkerIdx(0);
    setFeedback('');
    setMistakes(0);
  };

  // SVG coordinate helper
  const cellSpan = 100;
  const pad = 55;
  const svgWidth = (stage.cols - 1) * cellSpan + pad * 2;
  const svgHeight = (stage.rows - 1) * cellSpan + pad * 2;
  const toXY = (pt) => ({ x: pad + pt.c * cellSpan, y: pad + pt.r * cellSpan });

  const buildPolylinePoints = (pts) => pts.map((p) => {
    const { x, y } = toXY(p);
    return `${x},${y}`;
  }).join(' ');

  const directionsList = buildDirectionsText(activeRoute);

  return (
    <div style={{ maxWidth: '1040px', margin: '0 auto', width: '100%', padding: '10px' }}>
      {/* Top Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'white',
        padding: '16px 24px',
        borderRadius: '20px',
        boxShadow: 'var(--shadow-sm)',
        marginBottom: '22px',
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

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span className="tag-badge" style={{ backgroundColor: '#FEF3C7', color: '#92400E' }}>
            🗺️ {lang === 'hi' ? 'मास्टर (Master)' : 'Master'} • {stage.rows}×{stage.cols} Map
          </span>
          <span style={{ fontSize: 'calc(18px * var(--font-scale))', fontWeight: '800', color: 'var(--primary-purple)' }}>
            {lang === 'hi' ? `मानचित्र स्तर ${level}` : `Stage Level ${level}`}
          </span>
          <button
            type="button"
            onClick={handleRegenerateMap}
            style={{
              backgroundColor: '#F3F0F9',
              border: '1px solid #C4B5FD',
              color: 'var(--primary-purple)',
              borderRadius: '10px',
              padding: '6px 12px',
              fontWeight: '700',
              fontSize: 'calc(13px * var(--font-scale))',
              cursor: 'pointer'
            }}
          >
            🎲 {lang === 'hi' ? 'नया नक्शा' : 'New Random Map'}
          </button>
        </div>
      </div>

      {/* Main Layout: Map Left + Directions / Controls Right */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: '24px', alignItems: 'start' }}>

        {/* Interactive Neighborhood SVG Map */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '26px',
          padding: '24px',
          boxShadow: 'var(--shadow-md)',
          border: '3px solid var(--primary-purple)',
          textAlign: 'center'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
            <span className="tag-badge" style={{
              backgroundColor: phase === 'learn' ? '#EDE9FE' : phase === 'won' ? 'var(--success-green-light)' : 'var(--accent-gold-soft)',
              color: phase === 'learn' ? 'var(--primary-purple)' : phase === 'won' ? 'var(--success-green)' : '#B45309'
            }}>
              {phase === 'learn'
                ? (lang === 'hi' ? `👀 सीखें: रास्ता ${previewRoute}` : `👀 Learn Mode: Route ${previewRoute}`)
                : phase === 'test1'
                  ? (lang === 'hi' ? '🧪 परीक्षा 1: रास्ता 1 चलें' : '🧪 Test 1: Walk Route 1')
                  : phase === 'test2'
                    ? (lang === 'hi' ? '🧪 परीक्षा 2: रास्ता 2 चलें' : '🧪 Test 2: Walk Route 2')
                    : (lang === 'hi' ? '🎉 दोनों रास्ते पूर्ण!' : '🎉 Stage Mastered!')}
            </span>

            <span style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)', fontWeight: '700' }}>
              {lang === 'hi' ? 'स्तर 3 पर 4×4 व बाद में 5×6 नक्शा' : 'Scales 3×3 → 4×4 (Lv 3) → 5×6 (Lv 4+)'}
            </span>
          </div>

          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ width: '100%', maxWidth: stage.cols >= 6 ? '600px' : '480px', height: 'auto', backgroundColor: '#FBF9F4', borderRadius: '18px', border: '1.5px solid #E8E2D8' }}>
            {/* Horizontal Road Grid Lines */}
            {Array.from({ length: stage.rows }).map((_, rIdx) => {
              const yPos = pad + rIdx * cellSpan;
              const maxX = pad + (stage.cols - 1) * cellSpan;
              return (
                <line key={`h-${rIdx}`} x1={pad} y1={yPos} x2={maxX} y2={yPos} stroke="#E2E8F0" strokeWidth="10" strokeLinecap="round" />
              );
            })}

            {/* Vertical Road Grid Lines */}
            {Array.from({ length: stage.cols }).map((_, cIdx) => {
              const xPos = pad + cIdx * cellSpan;
              const maxY = pad + (stage.rows - 1) * cellSpan;
              return (
                <line key={`v-${cIdx}`} x1={xPos} y1={pad} x2={xPos} y2={maxY} stroke="#E2E8F0" strokeWidth="10" strokeLinecap="round" />
              );
            })}

            {/* Learn Phase Highlighted Route */}
            {phase === 'learn' && (
              <polyline
                points={buildPolylinePoints(activeRoute)}
                fill="none"
                stroke={previewRoute === 1 ? '#E89C19' : '#6B3FA0'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={previewRoute === 2 ? '12 8' : 'none'}
              />
            )}

            {/* Test Phase User-Traced Path So Far */}
            {(phase === 'test1' || phase === 'test2' || phase === 'won') && (
              <polyline
                points={buildPolylinePoints(phase === 'won' ? stage.route2 : activeRoute.slice(0, walkerIdx + 1))}
                fill="none"
                stroke="#2E7D32"
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Landmark Nodes */}
            {Array.from({ length: stage.rows }).map((_, r) =>
              Array.from({ length: stage.cols }).map((__, c) => {
                const { x, y } = toXY({ r, c });
                const lm = stage.nodes[keyOf(r, c)];
                const isStart = r === stage.start.r && c === stage.start.c;
                const isDest = r === stage.dest.r && c === stage.dest.c;
                const isWalker = walkerPos.r === r && walkerPos.c === c;
                const isAdjacentToWalker = (phase === 'test1' || phase === 'test2') &&
                  Math.abs(r - walkerPos.r) + Math.abs(c - walkerPos.c) === 1;

                const stepIdxInLearn = phase === 'learn'
                  ? activeRoute.findIndex((p) => p.r === r && p.c === c)
                  : -1;

                return (
                  <g
                    key={`${r}-${c}`}
                    onClick={() => handleStepAttempt(r, c)}
                    style={{ cursor: isAdjacentToWalker ? 'pointer' : 'default' }}
                  >
                    <circle
                      cx={x}
                      cy={y}
                      r={isWalker ? 24 : 20}
                      fill={isWalker ? '#FFF9E6' : isStart ? '#EDE9FE' : isDest ? '#E8F5E9' : 'white'}
                      stroke={isWalker ? '#E89C19' : isAdjacentToWalker ? '#6B3FA0' : isDest ? '#2E7D32' : '#CBD5E1'}
                      strokeWidth={isWalker || isAdjacentToWalker ? 3.5 : 2}
                    />
                    <text x={x} y={y + 6} fontSize="20" textAnchor="middle">
                      {isWalker && phase !== 'learn' ? '🧓' : lm.icon}
                    </text>
                    <text x={x} y={y + 33} fontSize="10" fontWeight="700" fill="#334155" textAnchor="middle">
                      {lang === 'hi' ? lm.hi : lm.en}
                    </text>
                    {phase === 'learn' && stepIdxInLearn > 0 && (
                      <g>
                        <circle cx={x + 16} cy={y - 16} r="9" fill={previewRoute === 1 ? '#E89C19' : '#6B3FA0'} />
                        <text x={x + 16} y={y - 12} fontSize="10" fontWeight="800" fill="white" textAnchor="middle">
                          {stepIdxInLearn}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })
            )}
          </svg>
        </div>

        {/* Right Controls & Directions Panel */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '26px',
          padding: '26px',
          boxShadow: 'var(--shadow-md)',
          border: '2px solid var(--border-soft)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px'
        }}>
          {phase === 'learn' && (
            <>
              <div>
                <h3 style={{ margin: '0 0 6px', fontSize: 'calc(21px * var(--font-scale))', color: 'var(--primary-purple)' }}>
                  {lang === 'hi' ? '2 रास्ते सीखें (Learn Both Routes)' : 'Learn Both Routes Before Test'}
                </h3>
                <p style={{ margin: 0, fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-muted)' }}>
                  {lang === 'hi'
                    ? 'पहले रास्ता 1 और रास्ता 2 के मोड़ ध्यान से देख लें, फिर परीक्षा शुरू करें।'
                    : 'Study Route 1 and Route 2 directions carefully on the map, then start the test.'}
                </p>
              </div>

              {/* Route 1 / Route 2 Switcher */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => {
                    sound.playCardFlip();
                    setPreviewRoute(1);
                    speakRoute(1);
                  }}
                  style={{
                    padding: '12px',
                    borderRadius: '14px',
                    border: previewRoute === 1 ? '3px solid #E89C19' : '2px solid #E2E8F0',
                    backgroundColor: previewRoute === 1 ? 'var(--accent-gold-soft)' : 'white',
                    fontWeight: '800',
                    cursor: 'pointer',
                    fontSize: 'calc(15px * var(--font-scale))'
                  }}
                >
                  🟡 {lang === 'hi' ? 'रास्ता 1 देखें' : 'View Route 1'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playCardFlip();
                    setPreviewRoute(2);
                    speakRoute(2);
                  }}
                  style={{
                    padding: '12px',
                    borderRadius: '14px',
                    border: previewRoute === 2 ? '3px solid #6B3FA0' : '2px solid #E2E8F0',
                    backgroundColor: previewRoute === 2 ? '#F3E8FF' : 'white',
                    fontWeight: '800',
                    cursor: 'pointer',
                    fontSize: 'calc(15px * var(--font-scale))'
                  }}
                >
                  🟣 {lang === 'hi' ? 'रास्ता 2 देखें' : 'View Route 2'}
                </button>
              </div>

              {/* Step-by-Step Directions */}
              <div style={{
                backgroundColor: '#F8FAFC',
                borderRadius: '16px',
                padding: '16px',
                border: '1px solid #E2E8F0'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <strong style={{ color: 'var(--primary-purple)' }}>
                    {lang === 'hi' ? `रास्ता ${previewRoute} के निर्देश:` : `Route ${previewRoute} Directions:`}
                  </strong>
                  <button
                    type="button"
                    onClick={() => speakRoute(previewRoute)}
                    style={{ background: 'none', border: '1px solid #CBD5E1', borderRadius: '8px', padding: '4px 10px', cursor: 'pointer', fontSize: 'calc(12px * var(--font-scale))', fontWeight: '700' }}
                  >
                    🔊 {lang === 'hi' ? 'सुनें' : 'Speak'}
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: 'calc(15px * var(--font-scale))', fontWeight: '600' }}>
                  {directionsList.map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={startTestPhase}
                className="elder-btn"
                style={{
                  backgroundColor: 'var(--accent-gold)',
                  color: 'var(--text-dark)',
                  width: '100%',
                  fontSize: 'calc(18px * var(--font-scale))'
                }}
              >
                🧪 {lang === 'hi' ? 'मानचित्र परीक्षा शुरू करें' : 'Start Route Test'}
              </button>
            </>
          )}

          {(phase === 'test1' || phase === 'test2') && (
            <>
              <div>
                <h3 style={{ margin: '0 0 6px', fontSize: 'calc(21px * var(--font-scale))', color: 'var(--primary-purple)' }}>
                  {phase === 'test1'
                    ? (lang === 'hi' ? 'चरण 1: रास्ता 1 से जाएं' : 'Part 1: Walk Route 1')
                    : (lang === 'hi' ? 'चरण 2: अब रास्ता 2 से जाएं' : 'Part 2: Now Walk Route 2')}
                </h3>
                <p style={{ margin: 0, fontSize: 'calc(14px * var(--font-scale))', color: 'var(--text-muted)' }}>
                  {lang === 'hi'
                    ? 'नक्शे पर अगले स्थान को दबाएं या नीचे दिए गए दिशा बटन उपयोग करें।'
                    : 'Tap the next landmark on the map or use the directional buttons below.'}
                </p>
              </div>

              {/* Large Directional Pad for Senior Accessibility */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 72px)',
                gap: '10px',
                justifyContent: 'center',
                padding: '12px',
                backgroundColor: '#F8FAFC',
                borderRadius: '18px'
              }}>
                <div />
                <button type="button" onClick={() => handleDirectionBtn(-1, 0)} style={dirBtnStyle}>⬆️</button>
                <div />
                <button type="button" onClick={() => handleDirectionBtn(0, -1)} style={dirBtnStyle}>⬅️</button>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'calc(24px * var(--font-scale))' }}>🧓</div>
                <button type="button" onClick={() => handleDirectionBtn(0, 1)} style={dirBtnStyle}>➡️</button>
                <div />
                <button type="button" onClick={() => handleDirectionBtn(1, 0)} style={dirBtnStyle}>⬇️</button>
                <div />
              </div>

              {feedback && (
                <div style={{
                  padding: '14px',
                  borderRadius: '14px',
                  backgroundColor: feedback.startsWith('✅') ? 'var(--success-green-light)' : 'var(--accent-gold-soft)',
                  color: feedback.startsWith('✅') ? 'var(--success-green)' : '#92400E',
                  fontWeight: '700',
                  fontSize: 'calc(15px * var(--font-scale))'
                }}>
                  {feedback}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  sound.playCardFlip();
                  setPhase('learn');
                  setWalkerIdx(0);
                  setFeedback('');
                }}
                className="elder-btn"
                style={{ backgroundColor: '#F1F5F9', color: 'var(--text-dark)', fontSize: 'calc(15px * var(--font-scale))' }}
              >
                👀 {lang === 'hi' ? 'रास्ते दोबारा सीखें' : 'Review Map Routes'}
              </button>
            </>
          )}

          {phase === 'won' && (
            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <div style={{ fontSize: 'calc(48px * var(--font-scale))', marginBottom: '8px' }}>🏆 🗺️ 🎉</div>
              <h3 style={{ margin: '0 0 8px', fontSize: 'calc(24px * var(--font-scale))', color: 'var(--success-green)' }}>
                {t.victoryShabaash}
              </h3>
              <p style={{ margin: '0 0 22px', fontSize: 'calc(16px * var(--font-scale))', color: 'var(--text-dark)' }}>
                {feedback}
              </p>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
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
                  onClick={handleNextLevel}
                  className="elder-btn"
                  style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)' }}
                >
                  {lang === 'hi' ? `अगला मानचित्र स्तर (${level + 1}) ➡️` : `Next Map Stage (${level + 1}) ➡️`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const dirBtnStyle = {
  height: '64px',
  borderRadius: '16px',
  backgroundColor: 'white',
  border: '2px solid var(--primary-purple)',
  fontSize: 'calc(26px * var(--font-scale))',
  cursor: 'pointer',
  boxShadow: '0 4px 10px rgba(0,0,0,0.08)'
};
