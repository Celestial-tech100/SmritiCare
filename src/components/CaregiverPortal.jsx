import React, { useState } from 'react';
import { sound } from '../utils/audio';

export default function CaregiverPortal({
  t,
  lang,
  meds,
  waterGlasses,
  selectedMood,
  highestRound,
  gameStatsHistory,
  onReturnToPatient
}) {
  const [showDoctorReport, setShowDoctorReport] = useState(false);

  // 7-day Mock Historical Data for Clinical Visualization
  const weeklyCognitiveScores = [
    { day: 'Mon', round: 2, avgSec: 22 },
    { day: 'Tue', round: 3, avgSec: 19 },
    { day: 'Wed', round: 2, avgSec: 24 },
    { day: 'Thu', round: 4, avgSec: 16 },
    { day: 'Fri', round: 3, avgSec: 18 },
    { day: 'Sat', round: 4, avgSec: 15 },
    { day: 'Today', round: Math.max(highestRound, 3), avgSec: 14 }
  ];

  const weeklyMedsHistory = [
    { day: 'Mon', morning: true, afternoon: true, night: true },
    { day: 'Tue', morning: true, afternoon: true, night: true },
    { day: 'Wed', morning: true, afternoon: false, night: true },
    { day: 'Thu', morning: true, afternoon: true, night: true },
    { day: 'Fri', morning: true, afternoon: true, night: true },
    { day: 'Sat', morning: true, afternoon: true, night: false },
    { day: 'Today', morning: meds.morning, afternoon: meds.afternoon, night: meds.night }
  ];

  const totalDoses = weeklyMedsHistory.length * 3;
  const takenDoses = weeklyMedsHistory.reduce((acc, curr) => {
    return acc + (curr.morning ? 1 : 0) + (curr.afternoon ? 1 : 0) + (curr.night ? 1 : 0);
  }, 0);
  const adherencePercent = Math.round((takenDoses / totalDoses) * 100);

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Portal Header */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '24px',
        padding: '28px 36px',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        borderLeft: '8px solid var(--primary-purple)'
      }}>
        <div>
          <span className="tag-badge" style={{ backgroundColor: 'var(--primary-purple)', color: 'white', marginBottom: '8px' }}>
            🔒 {t.caregiverPortal}
          </span>
          <h2 style={{ margin: '6px 0 0', fontSize: 'clamp(24px, 3.5vw, 32px)', color: 'var(--primary-purple)' }}>
            {t.cgOverview}
          </h2>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: '16px' }}>
            {lang === 'hi' ? 'रोगी: श्री रमाकांत जी (आयु: 76 वर्ष) • प्राथमिक देखभालकर्ता: राहुल' : 'Patient: Shri Ramakant Ji (Age: 76) • Primary Caregiver: Rahul'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setShowDoctorReport(true)}
            className="elder-btn"
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: 'var(--text-dark)',
              fontSize: '15px',
              padding: '12px 20px',
              boxShadow: '0 4px 12px rgba(232, 156, 25, 0.3)'
            }}
          >
            📋 {t.cgDoctorReportBtn}
          </button>
          <button
            onClick={onReturnToPatient}
            className="elder-btn"
            style={{
              backgroundColor: 'var(--primary-purple)',
              color: 'white',
              fontSize: '15px',
              padding: '12px 20px'
            }}
          >
            ◀ {t.patientView}
          </button>
        </div>
      </div>

      {/* KPI 4-Card Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
        
        {/* KPI 1: Medication Adherence */}
        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '20px', boxShadow: 'var(--shadow-sm)', borderTop: '5px solid var(--success-green)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-muted)' }}>{t.cgMedsAdherence}</span>
            <span style={{ fontSize: '24px' }}>💊</span>
          </div>
          <div style={{ fontSize: '36px', fontWeight: '800', color: 'var(--success-green)' }}>
            {adherencePercent}%
          </div>
          <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            {takenDoses} of {totalDoses} {lang === 'hi' ? 'खुराकें समय पर ली गईं' : 'doses taken on time'}
          </p>
        </div>

        {/* KPI 2: Cognitive Agility Index */}
        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '20px', boxShadow: 'var(--shadow-sm)', borderTop: '5px solid var(--accent-gold)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-muted)' }}>{t.cgCognitiveScore}</span>
            <span style={{ fontSize: '24px' }}>🧠</span>
          </div>
          <div style={{ fontSize: '36px', fontWeight: '800', color: 'var(--primary-purple)' }}>
            {highestRound >= 4 ? 'Level 4 (High)' : `Level ${highestRound} (Stable)`}
          </div>
          <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            {lang === 'hi' ? 'औसत गति: 14 सेकंड प्रति जोड़ी' : 'Avg speed: 14s per round pair'}
          </p>
        </div>

        {/* KPI 3: Sundowning Twilight Alert */}
        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '20px', boxShadow: 'var(--shadow-sm)', borderTop: '5px solid #00897B' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-muted)' }}>{t.cgSundowningAlert}</span>
            <span style={{ fontSize: '24px' }}>🌅</span>
          </div>
          <div style={{ fontSize: '32px', fontWeight: '800', color: selectedMood === 'anxious' ? 'var(--alert-red)' : '#00897B' }}>
            {selectedMood === 'anxious' ? (lang === 'hi' ? 'मध्यम जोखिम' : 'Moderate Agitation') : t.cgLowRisk}
          </div>
          <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            {lang === 'hi' ? 'शाम की बेचैनी नियंत्रित है' : 'Twilight anxiety index normal'}
          </p>
        </div>

        {/* KPI 4: Geofence Safe Zone */}
        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '20px', boxShadow: 'var(--shadow-sm)', borderTop: '5px solid #3949AB' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-muted)' }}>{t.cgSafeZone}</span>
            <span style={{ fontSize: '24px' }}>📍</span>
          </div>
          <div style={{ fontSize: '30px', fontWeight: '800', color: '#3949AB' }}>
            {lang === 'hi' ? 'घर पर सुरक्षित' : 'Safe at Home'}
          </div>
          <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            {t.cgSafeZoneStatus}
          </p>
        </div>
      </div>

      {/* Main Charts Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
        
        {/* SVG Chart 1: 7-Day Cognitive Performance Curve */}
        <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '28px', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ margin: 0, fontSize: '20px', color: 'var(--primary-purple)' }}>
              📈 {t.cgWeeklyTrend}
            </h3>
            <span className="tag-badge" style={{ backgroundColor: 'var(--accent-gold-soft)', color: 'var(--accent-gold)' }}>
              {lang === 'hi' ? 'दौर प्रगति' : 'Round Level'}
            </span>
          </div>

          {/* Pure SVG Line Chart */}
          <div style={{ width: '100%', height: '220px' }}>
            <svg viewBox="0 0 400 180" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
              <defs>
                <linearGradient id="curveGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4A2882" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#4A2882" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line x1="40" y1="30" x2="380" y2="30" stroke="#F0F0F0" strokeWidth="1" />
              <line x1="40" y1="75" x2="380" y2="75" stroke="#F0F0F0" strokeWidth="1" />
              <line x1="40" y1="120" x2="380" y2="120" stroke="#F0F0F0" strokeWidth="1" />

              {/* Y Axis labels */}
              <text x="15" y="35" fontSize="11" fill="#888">R-4</text>
              <text x="15" y="80" fontSize="11" fill="#888">R-3</text>
              <text x="15" y="125" fontSize="11" fill="#888">R-2</text>

              {/* SVG Area Fill */}
              <path
                d="M 60 120 L 110 75 L 160 120 L 210 30 L 260 75 L 310 30 L 360 30 L 360 150 L 60 150 Z"
                fill="url(#curveGradient)"
              />

              {/* Line Curve */}
              <polyline
                points="60,120 110,75 160,120 210,30 260,75 310,30 360,30"
                fill="none"
                stroke="#4A2882"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data points */}
              {[
                { x: 60, y: 120, day: 'Mon', val: 'R2' },
                { x: 110, y: 75, day: 'Tue', val: 'R3' },
                { x: 160, y: 120, day: 'Wed', val: 'R2' },
                { x: 210, y: 30, day: 'Thu', val: 'R4' },
                { x: 260, y: 75, day: 'Fri', val: 'R3' },
                { x: 310, y: 30, day: 'Sat', val: 'R4' },
                { x: 360, y: 30, day: 'Today', val: 'R4' },
              ].map((pt, idx) => (
                <g key={idx}>
                  <circle cx={pt.x} cy={pt.y} r="6" fill="#E89C19" stroke="white" strokeWidth="2" />
                  <text x={pt.x} y="165" fontSize="11" fill="#666" textAnchor="middle">{pt.day}</text>
                </g>
              ))}
            </svg>
          </div>
          <p style={{ margin: '14px 0 0', fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center' }}>
            {lang === 'hi' ? 'सकारात्मक रुझान: रोगी की सक्रियता में 28% का सुधार देखा गया है।' : 'Positive Trend: Patient cognitive stamina improved by 28% this week.'}
          </p>
        </div>

        {/* 7-Day Medication Adherence Table */}
        <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '28px', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ margin: 0, fontSize: '20px', color: 'var(--primary-purple)' }}>
              💊 {t.cgMedSchedule}
            </h3>
            <span className="tag-badge" style={{ backgroundColor: 'var(--success-green-light)', color: 'var(--success-green)' }}>
              {adherencePercent}% {lang === 'hi' ? 'सफल' : 'Completed'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr', fontWeight: 'bold', fontSize: '13px', color: '#888', paddingBottom: '6px' }}>
              <span>{lang === 'hi' ? 'दिन' : 'Day'}</span>
              <span>{lang === 'hi' ? 'सुबह' : 'Morn'}</span>
              <span>{lang === 'hi' ? 'दोपहर' : 'Aft'}</span>
              <span>{lang === 'hi' ? 'रात' : 'Night'}</span>
            </div>

            {weeklyMedsHistory.map((row, i) => (
              <div
                key={i}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.2fr 1fr 1fr 1fr',
                  alignItems: 'center',
                  padding: '8px 6px',
                  borderRadius: '10px',
                  backgroundColor: row.day === 'Today' ? 'var(--accent-gold-soft)' : i % 2 === 0 ? '#FAFAFA' : 'white',
                  fontSize: '14px'
                }}
              >
                <span style={{ fontWeight: row.day === 'Today' ? 'bold' : '500' }}>{row.day}</span>
                <span>{row.morning ? '✅' : '❌'}</span>
                <span>{row.afternoon ? '✅' : '❌'}</span>
                <span>{row.night ? '✅' : '❌'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Geofence Wandering Safety & Patient Notes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
        
        {/* Geofence Radar Box */}
        <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '28px', boxShadow: 'var(--shadow-sm)' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '20px', color: 'var(--primary-purple)' }}>
            📡 {t.cgSafeZone} (Anti-Wandering)
          </h3>
          <div style={{
            height: '180px',
            backgroundColor: '#F0F4F8',
            borderRadius: '16px',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            border: '2px dashed #90CAF9'
          }}>
            {/* Animated sonar ring */}
            <div style={{
              width: '130px',
              height: '130px',
              borderRadius: '50%',
              backgroundColor: 'rgba(33, 150, 243, 0.15)',
              border: '2px solid #2196F3',
              position: 'absolute'
            }}></div>
            <div style={{
              width: '70px',
              height: '70px',
              borderRadius: '50%',
              backgroundColor: 'rgba(46, 125, 50, 0.2)',
              border: '2px solid var(--success-green)',
              position: 'absolute'
            }}></div>
            {/* Center Home */}
            <div style={{ zIndex: 2, textAlign: 'center' }}>
              <span style={{ fontSize: '30px' }}>🏡</span>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--primary-purple)' }}>
                {lang === 'hi' ? 'घर (सुरक्षित घेरा)' : 'Home (Safe 500m)'}
              </div>
            </div>
          </div>
          <p style={{ margin: '14px 0 0', fontSize: '14px', color: 'var(--success-green)', fontWeight: 'bold', textAlign: 'center' }}>
            ✓ {t.cgSafeZoneStatus}
          </p>
        </div>

        {/* Clinical Observations */}
        <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '28px', boxShadow: 'var(--shadow-sm)' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '20px', color: 'var(--primary-purple)' }}>
            📝 {t.cgPatientNotes}
          </h3>
          <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-dark)', fontSize: '15px', lineHeight: '1.8' }}>
            <li>{lang === 'hi' ? 'रोगी ने स्मृति मेल के दौर 4 में उत्कृष्ट प्रदर्शन दिखाया।' : 'Patient showed steady focus in Memory Match Round 4.'}</li>
            <li>{lang === 'hi' ? 'दोपहर की दवाई समय पर ली गई, कोई भूलने की घटना नहीं।' : 'Afternoon dose completed smoothly with voice reminder.'}</li>
            <li>{lang === 'hi' ? 'जल-पान: 8 में से ' + waterGlasses + ' गिलास पानी दर्ज हुआ।' : 'Hydration: ' + waterGlasses + ' of 8 glasses logged today.'}</li>
            <li>{lang === 'hi' ? 'शाम के समय हल्की थकान दर्ज हुई; विश्राम की सलाह दी गई।' : 'Mild evening fatigue noted; calming bhajan session recommended.'}</li>
          </ul>
        </div>
      </div>

      {/* Printable Doctor Report Modal */}
      {showDoctorReport && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '24px',
            maxWidth: '700px',
            width: '100%',
            padding: '40px',
            maxHeight: '90vh',
            overflowY: 'auto',
            border: '3px solid var(--primary-purple)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #EEE', paddingBottom: '16px', marginBottom: '20px' }}>
              <div>
                <h2 style={{ margin: 0, color: 'var(--primary-purple)' }}>{t.cgExportTitle}</h2>
                <span style={{ fontSize: '13px', color: '#666' }}>Generated for Neurological Clinical Review • SIH 2026</span>
              </div>
              <button
                onClick={() => setShowDoctorReport(false)}
                style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ fontSize: '15px', lineHeight: '1.7', color: '#333' }}>
              <p><strong>Patient Name:</strong> Shri Ramakant Sharma (Age: 76, Gender: M)</p>
              <p><strong>Primary Diagnosis:</strong> Mild Cognitive Impairment (MCI) / Early Dementia</p>
              <p><strong>Monitoring Period:</strong> Last 7 Days (SmritiCare AI Telemetry)</p>
              <hr style={{ border: 'none', borderTop: '1px solid #EEE', margin: '16px 0' }} />
              
              <h4>1. Cognitive Agility & Stamina</h4>
              <p>Peak Puzzle Round: Level {highestRound} (Visual-Spatial Tile Association). Reaction time has shown stable latency with no acute cognitive dropoffs.</p>

              <h4>2. Medication Compliance</h4>
              <p>Adherence Rate: <strong>{adherencePercent}%</strong>. Morning doses have a 100% adherence record; 1 missed afternoon dose flagged on Wednesday.</p>

              <h4>3. Sundowning & Behavioral Stability</h4>
              <p>Patient mood logs indicate peaceful baseline with low agitation during twilight hours. Hydration maintained at ~{waterGlasses} glasses/day.</p>

              <hr style={{ border: 'none', borderTop: '1px solid #EEE', margin: '20px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '30px' }}>
                <div>
                  <p style={{ margin: 0, fontSize: '12px', color: '#888' }}>Date: {new Date().toLocaleDateString()}</p>
                  <p style={{ margin: 0, fontSize: '12px', color: '#888' }}>Platform: SmritiCare Health Engine</p>
                </div>
                <div style={{ textAlign: 'center', borderTop: '1px solid #333', width: '180px', paddingTop: '6px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 'bold' }}>Consulting Neurologist</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
              <button
                onClick={() => window.print()}
                className="elder-btn"
                style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-dark)', fontSize: '15px', padding: '10px 20px' }}
              >
                🖨️ Print / Save PDF
              </button>
              <button
                onClick={() => setShowDoctorReport(false)}
                className="elder-btn"
                style={{ backgroundColor: '#EEE', color: '#333', fontSize: '15px', padding: '10px 20px' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
