import { useState } from 'react';

// Reusable Weekly Progress Trend Graph (Dual-Series SVG Chart)
// Purple line: Cognitive Health Score (%) • Green/Gold bars: Daily Medicine Adherence (%)
export default function ProgressTrendChart({ stats, lang = 'en', compact = false }) {
  const [range, setRange] = useState('7'); // '7' | '14' | 'all'

  if (!stats) return null;
  const allPoints = Array.isArray(stats.trendPoints) ? stats.trendPoints : [];
  const points = range === '7'
    ? allPoints.slice(-7)
    : range === '14'
      ? allPoints.slice(-14)
      : allPoints;

  // Layout geometry for clean SVG scaling
  const viewW = 680;
  const viewH = compact ? 190 : 230;
  const padL = 44;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const chartW = viewW - padL - padR;
  const chartH = viewH - padT - padB;

  const count = Math.max(1, points.length);
  const slotW = chartW / count;
  const barW = Math.min(44, Math.max(16, slotW * 0.48));

  const getX = (idx) => {
    if (points.length === 1) return padL + chartW / 2;
    return padL + idx * slotW + slotW / 2;
  };
  const getY = (val) => {
    const clamped = Math.max(0, Math.min(100, val || 0));
    return padT + chartH - (clamped / 100) * chartH;
  };

  const lineCoords = points.map((p, idx) => ({
    x: getX(idx),
    y: getY(p.cognitiveHealth),
    val: p.cognitiveHealth
  }));

  const polylinePath = lineCoords.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
  const areaPath = lineCoords.length >= 2
    ? `${polylinePath} L ${lineCoords[lineCoords.length - 1].x} ${padT + chartH} L ${lineCoords[0].x} ${padT + chartH} Z`
    : '';

  const rangeImprovement = points.length >= 2
    ? points[points.length - 1].cognitiveHealth - points[0].cognitiveHealth
    : stats.improvementDelta;

  const rangeAdherence = points.length > 0
    ? Math.round(points.reduce((sum, p) => sum + (p.adherencePercent || 0), 0) / points.length)
    : stats.overallAdherencePercent;

  const rangeAvgWater = points.length > 0
    ? Math.round((points.reduce((sum, p) => sum + (p.waterGlasses || 0), 0) / points.length) * 10) / 10
    : stats.avgWaterGlasses;

  return (
    <div style={{
      backgroundColor: 'white',
      borderRadius: compact ? '20px' : '24px',
      padding: compact ? '18px 20px' : '24px 28px',
      boxShadow: 'var(--shadow-sm)',
      border: '1.5px solid #E9D5FF',
      display: 'flex',
      flexDirection: 'column',
      gap: '14px'
    }}>
      {/* Header + Range Toggle */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <span className="tag-badge" style={{ backgroundColor: '#EDE9FE', color: 'var(--primary-purple)', fontSize: 'calc(11px * var(--font-scale))', marginBottom: '4px' }}>
            {lang === 'hi'
              ? `नैदानिक दृश्य • दिन 1 से दिन ${stats.daysWithSmritiCare}`
              : `Clinical View • Day 1 to Day ${stats.daysWithSmritiCare}`}
          </span>
          <h3 style={{ margin: '2px 0 0', fontSize: compact ? '17px' : '20px', color: 'var(--primary-purple)', fontWeight: '800' }}>
            📈 {lang === 'hi' ? 'साप्ताहिक प्रगति रुझान ग्राफ' : 'Weekly Progress Trend'}
          </h3>
        </div>

        <div style={{
          display: 'inline-flex',
          backgroundColor: '#F3EEFC',
          borderRadius: '999px',
          padding: '4px',
          border: '1px solid #DDD6FE'
        }}>
          {[
            { key: '7', label: lang === 'hi' ? '7 दिन' : '7 Days' },
            { key: '14', label: lang === 'hi' ? '14 दिन' : '14 Days' },
            { key: 'all', label: lang === 'hi' ? 'सभी' : 'All' }
          ].map((opt) => {
            const active = range === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRange(opt.key)}
                style={{
                  padding: '5px 14px',
                  borderRadius: '999px',
                  border: 'none',
                  backgroundColor: active ? 'var(--primary-purple)' : 'transparent',
                  color: active ? 'white' : 'var(--primary-purple)',
                  fontWeight: '700',
                  fontSize: 'calc(12px * var(--font-scale))',
                  cursor: 'pointer'
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dual-Series SVG Chart */}
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${viewW} ${viewH}`} style={{ width: '100%', minWidth: '420px', height: 'auto', display: 'block' }}>
          <defs>
            <linearGradient id="scHealthGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#512DA8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#512DA8" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines & Y-Axis Labels */}
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={viewW - padR}
                  y2={y}
                  stroke={tick === 0 ? '#CBD5E1' : '#EFEAF8'}
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                  strokeWidth="1.2"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fontWeight="700"
                  fill="#64748B"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Daily Medicine Adherence Bars (Green for 100%, Gold for partial) */}
          {points.map((p, idx) => {
            const cx = getX(idx);
            const barH = Math.max(4, (Math.max(0, Math.min(100, p.adherencePercent || 0)) / 100) * chartH);
            const barY = padT + chartH - barH;
            const isFull = (p.adherencePercent || 0) >= 100;
            const fillColor = isFull ? '#2E7D32' : '#FBC02D';
            return (
              <g key={p.date}>
                <rect
                  x={cx - barW / 2}
                  y={barY}
                  width={barW}
                  height={barH}
                  rx="7"
                  fill={fillColor}
                  opacity="0.82"
                >
                  <title>{`${p.date}: Meds ${p.adherencePercent}% • Health ${p.cognitiveHealth}%`}</title>
                </rect>
                {/* X-Axis Date Label */}
                <text
                  x={cx}
                  y={viewH - 12}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={p.shortLabel === 'Today' ? '800' : '600'}
                  fill={p.shortLabel === 'Today' ? '#4A2882' : '#64748B'}
                >
                  {p.shortLabel}
                </text>
              </g>
            );
          })}

          {/* Cognitive Health Area & Line */}
          {areaPath && <path d={areaPath} fill="url(#scHealthGrad)" />}
          {lineCoords.length >= 2 && (
            <path
              d={polylinePath}
              fill="none"
              stroke="#512DA8"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Data Point Dots + Score Labels */}
          {lineCoords.map((pt, idx) => (
            <g key={points[idx].date}>
              <circle cx={pt.x} cy={pt.y} r="6" fill="white" stroke="#512DA8" strokeWidth="3" />
              <text
                x={pt.x}
                y={Math.max(12, pt.y - 10)}
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                fill="#512DA8"
              >
                {pt.val}%
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '18px', flexWrap: 'wrap', fontSize: 'calc(12px * var(--font-scale))', fontWeight: '700', color: '#475569' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '16px', height: '4px', backgroundColor: '#4A2882', borderRadius: '4px', display: 'inline-block' }} />
          {lang === 'hi' ? 'संज्ञानात्मक स्वास्थ्य स्कोर' : 'Cognitive Health Score'}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '12px', height: '12px', backgroundColor: '#2E7D32', borderRadius: '3px', display: 'inline-block' }} />
          {lang === 'hi' ? 'दवा नियमितता (100%)' : 'Meds Adherence (100%)'}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '12px', height: '12px', backgroundColor: '#E89C19', borderRadius: '3px', display: 'inline-block' }} />
          {lang === 'hi' ? 'आंशिक खुराक' : 'Partial Dose Day'}
        </span>
      </div>

      {/* Bottom 3 KPI Pills */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
        <div style={{ ...pillStyle, backgroundColor: '#F3EEFC', borderColor: '#DDD6FE', color: '#4A2882' }}>
          <strong>{rangeImprovement >= 0 ? `+${rangeImprovement}` : rangeImprovement}% pts</strong> {lang === 'hi' ? 'सुधार' : 'Improvement'}
        </div>
        <div style={{ ...pillStyle, backgroundColor: '#E8F5E9', borderColor: '#A5D6A7', color: '#1B5E20' }}>
          <strong>{rangeAdherence}%</strong> {lang === 'hi' ? 'दवा नियमितता' : 'Meds Adherence'}
        </div>
        <div style={{ ...pillStyle, backgroundColor: '#FFF9E6', borderColor: '#FCD34D', color: '#92400E' }}>
          <strong>{rangeAvgWater} / 8</strong> {lang === 'hi' ? 'औसत पानी' : 'Avg Hydration'}
        </div>
      </div>
    </div>
  );
}

const pillStyle = {
  padding: '10px 14px',
  borderRadius: '14px',
  border: '1.5px solid',
  fontSize: 'calc(13px * var(--font-scale))',
  textAlign: 'center',
  fontWeight: '600'
};
