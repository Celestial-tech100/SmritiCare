// Reusable SmritiCare Tenure & Overall Improvement Card
// Displays how many days the patient has spent with SmritiCare and cumulative improvement since day 1

export default function TenureImprovementCard({ stats, lang, patientName, compact = false }) {
  if (!stats) return null;
  const {
    joinedDate,
    daysWithSmritiCare,
    baselineHealth,
    currentHealth,
    improvementDelta,
    overallAdherencePercent,
    totalTakenDoses,
    totalScheduledDoses,
    totalGameWins,
    totalTrackedDays,
    familyPhotosCount
  } = stats;

  const isPositive = improvementDelta >= 0;
  const improvementSign = isPositive ? `+${improvementDelta}` : `${improvementDelta}`;
  const formattedJoin = (() => {
    try {
      const d = new Date(`${joinedDate}T00:00:00`);
      return Number.isNaN(d.getTime())
        ? joinedDate
        : d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return joinedDate;
    }
  })();

  return (
    <div style={{
      background: 'linear-gradient(135deg, #3A1E7E 0%, #512DA8 65%, #7450C8 100%)',
      color: 'white',
      borderRadius: compact ? '20px' : '24px',
      padding: compact ? '18px 22px' : '26px 32px',
      boxShadow: 'var(--shadow-md)',
      border: '2px solid rgba(251, 192, 45, 0.65)',
      display: 'flex',
      flexDirection: 'column',
      gap: compact ? '12px' : '16px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <span style={{
            display: 'inline-block',
            backgroundColor: 'rgba(232, 156, 25, 0.22)',
            border: '1px solid #E89C19',
            color: '#FDE68A',
            fontSize: 'calc(12px * var(--font-scale))',
            fontWeight: '800',
            padding: '4px 12px',
            borderRadius: '999px',
            marginBottom: '6px'
          }}>
            🪔 {lang === 'hi' ? 'स्मृतिकेयर क्लिनिक सफ़र एवं सुधार' : 'SmritiCare Clinic Tenure & Improvement'}
          </span>
          <h3 style={{ margin: 0, fontSize: compact ? '19px' : '23px', fontWeight: '800', color: 'white' }}>
            {patientName
              ? (lang === 'hi' ? `${patientName} की कुल प्रगति` : `${patientName}'s Overall Journey`)
              : (lang === 'hi' ? 'पहली तारीख से अब तक की कुल प्रगति' : 'Overall Journey Since Day 1')}
          </h3>
          <div style={{ fontSize: 'calc(13px * var(--font-scale))', color: '#DDD6FE', marginTop: '2px' }}>
            {lang === 'hi'
              ? `जुड़ने की तिथि: ${formattedJoin} • कुल रिकॉर्ड दिन: ${totalTrackedDays}`
              : `Joined: ${formattedJoin} • Tracked Days: ${totalTrackedDays}`}
          </div>
        </div>

        <div style={{
          backgroundColor: 'rgba(255,255,255,0.12)',
          border: '1.5px solid rgba(255,255,255,0.28)',
          borderRadius: '16px',
          padding: compact ? '10px 16px' : '12px 22px',
          textAlign: 'center',
          minWidth: '140px'
        }}>
          <div style={{ fontSize: compact ? '26px' : '34px', fontWeight: '900', color: '#FCD34D', lineHeight: 1 }}>
            {daysWithSmritiCare} {daysWithSmritiCare === 1 ? (lang === 'hi' ? 'दिन' : 'Day') : (lang === 'hi' ? 'दिन' : 'Days')}
          </div>
          <div style={{ fontSize: 'calc(11px * var(--font-scale))', color: '#EDE9FE', fontWeight: '700', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
            {lang === 'hi' ? 'स्मृतिकेयर के साथ' : 'With SmritiCare'}
          </div>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: '12px'
      }}>
        <div style={metricTileStyle}>
          <div style={metricLabelStyle}>{lang === 'hi' ? 'कुल सुधार' : 'Net Improvement'}</div>
          <div style={{ fontSize: compact ? '20px' : '24px', fontWeight: '900', color: isPositive ? '#86EFAC' : '#FCA5A5' }}>
            {improvementSign}% pts
          </div>
          <div style={metricSubStyle}>
            {baselineHealth}% → {currentHealth}%
          </div>
        </div>

        <div style={metricTileStyle}>
          <div style={metricLabelStyle}>{lang === 'hi' ? 'कुल दवा नियमितता' : 'Overall Meds'}</div>
          <div style={{ fontSize: compact ? '20px' : '24px', fontWeight: '900', color: '#FDE68A' }}>
            {overallAdherencePercent}%
          </div>
          <div style={metricSubStyle}>
            {totalTakenDoses}/{totalScheduledDoses} {lang === 'hi' ? 'खुराकें' : 'doses'}
          </div>
        </div>

        <div style={metricTileStyle}>
          <div style={metricLabelStyle}>{lang === 'hi' ? 'कुल खेल जीत' : 'Total Game Wins'}</div>
          <div style={{ fontSize: compact ? '20px' : '24px', fontWeight: '900', color: '#BAE6FD' }}>
            🏆 {totalGameWins}
          </div>
          <div style={metricSubStyle}>
            {lang === 'hi' ? `स्तर ${stats.unlockedLevel}/5 खुला` : `Tier ${stats.unlockedLevel}/5 unlocked`}
          </div>
        </div>

        <div style={metricTileStyle}>
          <div style={metricLabelStyle}>{lang === 'hi' ? 'परिवार की तस्वीरें' : 'Family Photos'}</div>
          <div style={{ fontSize: compact ? '20px' : '24px', fontWeight: '900', color: '#FBCFE8' }}>
            📸 {familyPhotosCount}
          </div>
          <div style={metricSubStyle}>
            {lang === 'hi' ? 'तस्वीर वॉल्ट में' : 'In Tasveer Vault'}
          </div>
        </div>
      </div>
    </div>
  );
}

const metricTileStyle = {
  backgroundColor: 'rgba(255, 255, 255, 0.1)',
  borderRadius: '14px',
  padding: '12px 14px',
  border: '1px solid rgba(255, 255, 255, 0.16)'
};

const metricLabelStyle = {
  fontSize: 'calc(11px * var(--font-scale))',
  color: '#DDD6FE',
  fontWeight: '700',
  textTransform: 'uppercase',
  letterSpacing: '0.3px',
  marginBottom: '4px'
};

const metricSubStyle = {
  fontSize: 'calc(12px * var(--font-scale))',
  color: '#E9D5FF',
  marginTop: '2px'
};
