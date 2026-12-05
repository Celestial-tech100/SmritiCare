import { useState } from 'react';
import { getUsers, ROLE_META, toggleUserStatus } from '../utils/auth';
import { sound } from '../utils/audio';

export default function AdminDashboard({
  t,
  lang,
  currentUser,
  onOpenCaregiverPreview,
  onOpenPatientPreview
}) {
  const [users, setUsers] = useState(() => getUsers());
  const [roleFilter, setRoleFilter] = useState('all');

  const patientsCount = users.filter((u) => u.role === 'patient').length;
  const caregiversCount = users.filter((u) => u.role === 'caregiver').length;
  const adminsCount = users.filter((u) => u.role === 'admin').length;

  const filteredUsers = roleFilter === 'all'
    ? users
    : users.filter((u) => u.role === roleFilter);

  const handleToggleStatus = (userId) => {
    if (currentUser && currentUser.id === userId) return;
    sound.playCardFlip();
    const updated = toggleUserStatus(userId);
    setUsers(updated);
  };

  return (
    <div style={{ maxWidth: '1180px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '28px' }}>

      {/* Admin Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #1A1038 0%, #341D6B 100%)',
        color: 'white',
        borderRadius: '24px',
        padding: '28px 34px',
        boxShadow: 'var(--shadow-md)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        border: '2px solid rgba(232, 156, 25, 0.4)'
      }}>
        <div>
          <span className="tag-badge" style={{ backgroundColor: '#E89C19', color: '#170E2E', marginBottom: '8px' }}>
            🛡️ {currentUser?.id || 'SC-ADM-001'} • ADMIN
          </span>
          <h2 style={{ margin: '6px 0 4px', fontSize: 'clamp(24px, 3.5vw, 32px)', fontWeight: '800' }}>
            {t.adminTitle}
          </h2>
          <p style={{ margin: 0, color: '#CBD5E1', fontSize: '15px' }}>
            {t.adminSubtitle}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => {
              sound.playCardFlip();
              onOpenCaregiverPreview();
            }}
            className="elder-btn"
            style={{
              backgroundColor: 'rgba(255,255,255,0.14)',
              color: 'white',
              border: '1px solid rgba(255,255,255,0.3)',
              fontSize: '14px',
              padding: '10px 18px',
              minHeight: '44px'
            }}
          >
            📊 {t.caregiverPortal}
          </button>
          <button
            onClick={() => {
              sound.playCardFlip();
              onOpenPatientPreview();
            }}
            className="elder-btn"
            style={{
              backgroundColor: '#E89C19',
              color: '#170E2E',
              fontSize: '14px',
              padding: '10px 18px',
              minHeight: '44px'
            }}
          >
            🧓 {lang === 'hi' ? 'रोगी दृश्य' : 'Patient View'}
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px' }}>
        <div style={kpiCardStyle('var(--primary-purple)')}>
          <div style={kpiHeaderStyle}>
            <span>{t.adminTotalUsers}</span>
            <span style={{ fontSize: '22px' }}>🪪</span>
          </div>
          <div style={{ fontSize: '34px', fontWeight: '800', color: 'var(--primary-purple)' }}>
            {users.length}
          </div>
          <div style={kpiSubStyle}>
            {lang === 'hi' ? 'रोगी, देखभालकर्ता व प्रशासक' : 'Patients, Caregivers & Admins'}
          </div>
        </div>

        <div style={kpiCardStyle('#E89C19')}>
          <div style={kpiHeaderStyle}>
            <span>{t.adminActivePatients}</span>
            <span style={{ fontSize: '22px' }}>🧓</span>
          </div>
          <div style={{ fontSize: '34px', fontWeight: '800', color: '#B45309' }}>
            {patientsCount}
          </div>
          <div style={kpiSubStyle}>
            {lang === 'hi' ? 'दैनिक स्मृति अभ्यास में सक्रिय' : 'Enrolled in daily cognitive modules'}
          </div>
        </div>

        <div style={kpiCardStyle('#2E7D32')}>
          <div style={kpiHeaderStyle}>
            <span>{t.adminCaregiverLinks}</span>
            <span style={{ fontSize: '22px' }}>🤝</span>
          </div>
          <div style={{ fontSize: '34px', fontWeight: '800', color: '#2E7D32' }}>
            {caregiversCount} / {adminsCount}
          </div>
          <div style={kpiSubStyle}>
            {lang === 'hi' ? 'परिवार और क्लिनिक टीम' : 'Family caregivers & clinical admins'}
          </div>
        </div>

        <div style={kpiCardStyle('#0288D1')}>
          <div style={kpiHeaderStyle}>
            <span>{t.adminAvgAdherence}</span>
            <span style={{ fontSize: '22px' }}>💊</span>
          </div>
          <div style={{ fontSize: '34px', fontWeight: '800', color: '#0288D1' }}>
            94%
          </div>
          <div style={kpiSubStyle}>
            {lang === 'hi' ? 'पिछले 7 दिनों का क्लिनिक औसत' : '7-day clinic-wide compliance'}
          </div>
        </div>
      </div>

      {/* Graphical Analytics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: '22px' }}>
        {/* Dark Indigo Graphical Telemetry Panel */}
        <div style={{
          backgroundColor: '#190F33',
          color: 'white',
          borderRadius: '24px',
          padding: '26px',
          boxShadow: 'var(--shadow-md)',
          border: '1.5px solid rgba(139, 92, 246, 0.35)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', gap: '8px' }}>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800' }}>
              📈 {t.adminEngagementChart}
            </h3>
            <span style={{ color: '#34D399', fontWeight: '800', fontSize: '13px' }}>
              +18% WoW
            </span>
          </div>

          <div style={{ width: '100%', height: '190px' }}>
            <svg viewBox="0 0 460 165" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
              <defs>
                <linearGradient id="adminGoldFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
                </linearGradient>
              </defs>

              {[28, 66, 104, 140].map((y, i) => (
                <line
                  key={i}
                  x1="15"
                  y1={y}
                  x2="445"
                  y2={y}
                  stroke="rgba(148,163,184,0.22)"
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                />
              ))}

              <path
                d="M 28 124 C 95 110, 145 86, 232 76 C 315 66, 370 36, 434 26 L 434 140 L 28 140 Z"
                fill="url(#adminGoldFill)"
              />
              <path
                d="M 28 124 C 95 110, 145 86, 232 76 C 315 66, 370 36, 434 26"
                fill="none"
                stroke="#FBBF24"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M 28 134 C 95 125, 165 102, 232 96 C 305 90, 365 68, 434 56"
                fill="none"
                stroke="#A78BFA"
                strokeWidth="3"
                strokeDasharray="4 4"
                strokeLinecap="round"
              />

              <circle cx="232" cy="76" r="6" fill="#A78BFA" stroke="#190F33" strokeWidth="2" />
              <circle cx="434" cy="26" r="7" fill="#FBBF24" stroke="#190F33" strokeWidth="2" />

              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => (
                <text key={d} x={28 + i * 67} y="158" fontSize="11" fill="#94A3B8" textAnchor="middle">
                  {d}
                </text>
              ))}
            </svg>
          </div>
          <div style={{ display: 'flex', gap: '18px', fontSize: '12px', color: '#CBD5E1', marginTop: '8px' }}>
            <span>🟡 {lang === 'hi' ? 'संज्ञानात्मक सत्र' : 'Cognitive Sessions'}</span>
            <span>🟣 {lang === 'hi' ? 'औसत सटीकता' : 'Mean Recall Accuracy'}</span>
          </div>
        </div>

        {/* Security & Role Distribution Panel */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '24px',
          padding: '26px',
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-soft)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '16px'
        }}>
          <div>
            <h3 style={{ margin: '0 0 16px', fontSize: '18px', color: 'var(--primary-purple)', fontWeight: '800' }}>
              🔐 {t.adminSecurityCard}
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[
                {
                  label: lang === 'hi' ? 'उत्पादन सोर्स मैप्स (.map)' : 'Production Source Maps (.map)',
                  status: lang === 'hi' ? 'सुरक्षित (बंद)' : 'Disabled / 404 Protected',
                  ok: true
                },
                {
                  label: lang === 'hi' ? 'द्विभाषी इंजन (हिन्दी / English)' : 'Bilingual Pack (HI / EN)',
                  status: lang === 'hi' ? 'सक्रिय' : 'Active',
                  ok: true
                },
                {
                  label: lang === 'hi' ? 'बोलती स्मृति ऑडियो और आवाज़' : 'Web Audio & Speech Engine',
                  status: lang === 'hi' ? 'तैयार' : 'Operational',
                  ok: true
                }
              ].map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 14px',
                    borderRadius: '12px',
                    backgroundColor: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    fontSize: '14px'
                  }}
                >
                  <span style={{ fontWeight: '600', color: 'var(--text-dark)' }}>{item.label}</span>
                  <span style={{ color: 'var(--success-green)', fontWeight: '800', fontSize: '13px' }}>
                    ✓ {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Role Distribution Bar */}
          <div>
            <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '8px' }}>
              {lang === 'hi' ? 'भूमिका वितरण' : 'Account Role Distribution'}
            </div>
            <div style={{ display: 'flex', height: '14px', borderRadius: '999px', overflow: 'hidden', backgroundColor: '#EEE' }}>
              <div style={{ width: `${(patientsCount / Math.max(users.length, 1)) * 100}%`, backgroundColor: '#E89C19' }} title="Patients" />
              <div style={{ width: `${(caregiversCount / Math.max(users.length, 1)) * 100}%`, backgroundColor: '#2E7D32' }} title="Caregivers" />
              <div style={{ width: `${(adminsCount / Math.max(users.length, 1)) * 100}%`, backgroundColor: '#4A2882' }} title="Admins" />
            </div>
          </div>
        </div>
      </div>

      {/* User & Role ID Directory */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '24px',
        padding: '28px',
        boxShadow: 'var(--shadow-sm)',
        border: '1px solid var(--border-soft)'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px'
        }}>
          <h3 style={{ margin: 0, fontSize: '20px', color: 'var(--primary-purple)', fontWeight: '800' }}>
            🪪 {t.adminDirectoryTitle}
          </h3>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { key: 'all', label: t.adminFilterAll },
              { key: 'patient', label: t.authRolePatient },
              { key: 'caregiver', label: t.authRoleCaregiver },
              { key: 'admin', label: t.authRoleAdmin }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  sound.playCardFlip();
                  setRoleFilter(tab.key);
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: '999px',
                  border: roleFilter === tab.key ? 'none' : '1px solid #CBD5E1',
                  backgroundColor: roleFilter === tab.key ? 'var(--primary-purple)' : 'white',
                  color: roleFilter === tab.key ? 'white' : 'var(--text-dark)',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #E2E8F0', color: 'var(--text-muted)' }}>
                <th style={thStyle}>ID</th>
                <th style={thStyle}>{lang === 'hi' ? 'नाम' : 'Name'}</th>
                <th style={thStyle}>{lang === 'hi' ? 'भूमिका' : 'Role'}</th>
                <th style={thStyle}>{lang === 'hi' ? 'ईमेल' : 'Email'}</th>
                <th style={thStyle}>{lang === 'hi' ? 'विवरण' : 'Link / Info'}</th>
                <th style={thStyle}>{lang === 'hi' ? 'स्थिति' : 'Status'}</th>
                <th style={thStyle}>{lang === 'hi' ? 'कार्रवाई' : 'Action'}</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => {
                const meta = ROLE_META[u.role] || ROLE_META.patient;
                const isSelf = currentUser && currentUser.id === u.id;
                const isActive = u.status === 'active';
                return (
                  <tr key={u.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ ...tdStyle, fontWeight: '800', color: 'var(--primary-purple)' }}>{u.id}</td>
                    <td style={{ ...tdStyle, fontWeight: '600' }}>{u.name}</td>
                    <td style={tdStyle}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        backgroundColor: '#F3F0F9',
                        color: 'var(--primary-purple)',
                        fontWeight: '700',
                        fontSize: '12px'
                      }}>
                        {meta.icon} {lang === 'hi' ? meta.labelHi : meta.labelEn}
                      </span>
                    </td>
                    <td style={{ ...tdStyle, color: 'var(--text-muted)' }}>{u.email}</td>
                    <td style={{ ...tdStyle, color: 'var(--text-muted)' }}>
                      {u.linkedPatientId ? `Patient: ${u.linkedPatientId}` : u.city || u.department || u.createdAt}
                    </td>
                    <td style={tdStyle}>
                      <span style={{
                        color: isActive ? 'var(--success-green)' : 'var(--alert-red)',
                        fontWeight: '800',
                        fontSize: '13px'
                      }}>
                        {isActive ? `● ${t.adminActiveLabel}` : `● ${t.adminSuspendedLabel}`}
                      </span>
                    </td>
                    <td style={tdStyle}>
                      <button
                        disabled={isSelf}
                        onClick={() => handleToggleStatus(u.id)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: '1px solid #CBD5E1',
                          backgroundColor: isSelf ? '#F1F5F9' : 'white',
                          color: isSelf ? '#94A3B8' : 'var(--text-dark)',
                          fontWeight: '700',
                          fontSize: '12px',
                          cursor: isSelf ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {isActive ? t.adminSuspend : t.adminActivate}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const kpiCardStyle = (accent) => ({
  backgroundColor: 'white',
  padding: '22px',
  borderRadius: '20px',
  boxShadow: 'var(--shadow-sm)',
  borderTop: `5px solid ${accent}`
});

const kpiHeaderStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  fontSize: '13px',
  fontWeight: '700',
  color: 'var(--text-muted)',
  marginBottom: '8px'
};

const kpiSubStyle = {
  marginTop: '6px',
  fontSize: '12px',
  color: 'var(--text-muted)'
};

const thStyle = {
  padding: '12px 10px',
  fontWeight: '800',
  fontSize: '12px',
  textTransform: 'uppercase'
};

const tdStyle = {
  padding: '14px 10px'
};
