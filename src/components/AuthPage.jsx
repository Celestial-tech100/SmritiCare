import { useState } from 'react';
import {
  BLOOD_GROUPS,
  DEFAULT_DEMO_USERS,
  generateNextId,
  loginUser,
  registerUser
} from '../utils/auth';
import { sound } from '../utils/audio';
import { speech } from '../utils/speech';

export default function AuthPage({
  t,
  lang,
  setLang,
  initialMode = 'login',
  initialRole = 'patient',
  onAuthSuccess,
  onBackHome
}) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [role, setRole] = useState(initialRole); // 'patient' | 'caregiver' | 'doctor' | 'admin'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [customId, setCustomId] = useState('');
  const [age, setAge] = useState('70');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [occupation, setOccupation] = useState('');
  const [phone, setPhone] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [linkedPatientId, setLinkedPatientId] = useState('SC-PAT-101');
  const [errorMsg, setErrorMsg] = useState('');

  const roles = [
    { key: 'patient', icon: '🧓', label: t.authRolePatient, color: '#E89C19' },
    { key: 'caregiver', icon: '🤝', label: t.authRoleCaregiver, color: '#2E7D32' },
    { key: 'doctor', icon: '🩺', label: t.authRoleDoctor, color: '#0288D1' },
    { key: 'admin', icon: '🛡️', label: t.authRoleAdmin, color: '#4A2882' }
  ];

  const handleDemoFill = (demoUser) => {
    sound.playCardFlip();
    setMode('login');
    setRole(demoUser.role);
    setIdentifier(demoUser.id);
    setPassword(demoUser.password);
    setErrorMsg('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sound.playCardFlip();
    setErrorMsg('');

    if (mode === 'login') {
      const res = loginUser({ identifier, password, role });
      if (!res.ok) {
        sound.playGentleMiss();
        if (res.errorCode === 'invalid_password') setErrorMsg(t.authErrPassword);
        else if (res.errorCode === 'suspended') setErrorMsg(t.authErrSuspended);
        else setErrorMsg(t.authErrNotFound);
        return;
      }
      sound.playMatchSuccess();
      speech.speak(
        lang === 'hi' ? `स्वागत है ${res.user.name}` : `Welcome ${res.user.name}`,
        lang
      );
      onAuthSuccess(res.user);
    } else {
      const res = registerUser({
        name,
        email,
        password,
        role,
        customId,
        age,
        bloodGroup,
        occupation,
        phone,
        emergencyContactName,
        emergencyContactPhone,
        linkedPatientId
      });
      if (!res.ok) {
        sound.playGentleMiss();
        if (res.errorCode === 'duplicate') setErrorMsg(t.authErrDuplicate);
        else setErrorMsg(t.authErrValidation);
        return;
      }
      sound.playVictory();
      speech.speak(
        lang === 'hi' ? `खाता बन गया। आपका आईडी ${res.user.id} है।` : `Account created. Your ID is ${res.user.id}.`,
        lang
      );
      onAuthSuccess(res.user);
    }
  };

  const suggestedId = generateNextId(role);

  return (
    <div style={{
      minHeight: '100vh',
      width: '100%',
      background: 'radial-gradient(circle at 15% 20%, rgba(232, 156, 25, 0.14) 0%, transparent 40%), linear-gradient(155deg, #120B24 0%, #1E123B 60%, #120B24 100%)',
      padding: '28px clamp(16px, 4vw, 48px)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      {/* Top Bar */}
      <div style={{
        maxWidth: '1060px',
        width: '100%',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <button
          onClick={() => {
            sound.playCardFlip();
            onBackHome();
          }}
          style={{
            backgroundColor: 'rgba(255,255,255,0.1)',
            color: 'white',
            border: '1px solid rgba(255,255,255,0.25)',
            borderRadius: '12px',
            padding: '10px 18px',
            fontSize: '15px',
            fontWeight: '700',
            cursor: 'pointer'
          }}
        >
          {t.authBackHome}
        </button>

        <button
          onClick={() => {
            const nextLang = lang === 'hi' ? 'en' : 'hi';
            setLang(nextLang);
            sound.playCardFlip();
          }}
          style={{
            backgroundColor: '#E89C19',
            color: '#170E2E',
            border: 'none',
            borderRadius: '12px',
            padding: '10px 18px',
            fontSize: '14px',
            fontWeight: '800',
            cursor: 'pointer'
          }}
        >
          {lang === 'hi' ? 'English 🌐' : 'हिन्दी 🇮🇳'}
        </button>
      </div>

      {/* Main Split Container */}
      <div style={{
        maxWidth: '1060px',
        width: '100%',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '24px',
        alignItems: 'stretch'
      }}>
        {/* Left Info & Demo IDs Panel */}
        <div style={{
          backgroundColor: 'rgba(26, 17, 52, 0.92)',
          border: '1.5px solid rgba(139, 92, 246, 0.35)',
          borderRadius: '26px',
          padding: '32px',
          color: 'white',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '24px'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                border: '2px solid #E89C19',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '800',
                fontSize: '20px',
                color: '#FBBF24'
              }}>
                S
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '800' }}>{t.appName}</h1>
                <span style={{ fontSize: '13px', color: '#A78BFA' }}>{t.appTagline}</span>
              </div>
            </div>

            <h3 style={{ margin: '18px 0 6px', fontSize: '17px', color: '#FBBF24' }}>
              {t.authDemoTitle}
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '13px', color: '#CBD5E1' }}>
              {t.authDemoHint}
            </p>

            {/* Demo ID Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {DEFAULT_DEMO_USERS.map((u) => {
                const badgeColor = u.role === 'patient'
                  ? '#FBBF24'
                  : u.role === 'caregiver'
                    ? '#34D399'
                    : u.role === 'doctor'
                      ? '#38BDF8'
                      : '#A78BFA';
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleDemoFill(u)}
                    style={{
                      textAlign: 'left',
                      backgroundColor: 'rgba(42, 27, 82, 0.78)',
                      border: '1px solid rgba(167, 139, 250, 0.3)',
                      borderRadius: '14px',
                      padding: '12px 14px',
                      color: 'white',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: '800', fontSize: '14px', color: badgeColor }}>
                        {u.id} • {u.role.toUpperCase()}
                      </div>
                      <div style={{ fontSize: '13px', color: '#E2E8F0', marginTop: '2px' }}>
                        {u.name}
                      </div>
                    </div>
                    <span style={{
                      fontSize: '12px',
                      fontWeight: '700',
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      padding: '4px 10px',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      flexShrink: 0
                    }}>
                      {u.password}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{
            fontSize: '12px',
            color: '#94A3B8',
            borderTop: '1px solid rgba(255,255,255,0.1)',
            paddingTop: '12px'
          }}>
            🔒 {lang === 'hi'
              ? 'यह डेमो सत्र ब्राउज़र में सुरक्षित रूप से संग्रहीत होता है। आप नया रोगी, देखभालकर्ता या प्रशासक आईडी भी बना सकते हैं।'
              : 'Accounts and sessions persist locally in your browser. You can also register custom Patient, Caregiver, or Admin IDs.'}
          </div>
        </div>

        {/* Right Form Card */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '26px',
          padding: '32px',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)',
          color: 'var(--text-dark)'
        }}>
          {/* Login / Register Mode Tabs */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px',
            backgroundColor: '#F3F0F9',
            padding: '6px',
            borderRadius: '16px',
            marginBottom: '24px'
          }}>
            <button
              type="button"
              onClick={() => {
                sound.playCardFlip();
                setMode('login');
                setErrorMsg('');
              }}
              style={{
                padding: '12px',
                borderRadius: '12px',
                border: 'none',
                fontWeight: '800',
                fontSize: '15px',
                cursor: 'pointer',
                backgroundColor: mode === 'login' ? 'var(--primary-purple)' : 'transparent',
                color: mode === 'login' ? 'white' : 'var(--text-muted)'
              }}
            >
              {t.authLoginTab}
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playCardFlip();
                setMode('register');
                setErrorMsg('');
              }}
              style={{
                padding: '12px',
                borderRadius: '12px',
                border: 'none',
                fontWeight: '800',
                fontSize: '15px',
                cursor: 'pointer',
                backgroundColor: mode === 'register' ? 'var(--primary-purple)' : 'transparent',
                color: mode === 'register' ? 'white' : 'var(--text-muted)'
              }}
            >
              {t.authRegisterTab}
            </button>
          </div>

          {/* Role Selector */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontWeight: '700', fontSize: '14px', marginBottom: '8px', color: 'var(--primary-purple)' }}>
              {t.authSelectRole}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
              {roles.map((r) => {
                const active = role === r.key;
                return (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => {
                      sound.playCardFlip();
                      setRole(r.key);
                      setErrorMsg('');
                    }}
                    style={{
                      padding: '12px 8px',
                      borderRadius: '14px',
                      border: active ? `2.5px solid ${r.color}` : '2px solid #E5E7EB',
                      backgroundColor: active ? '#FAF7FF' : 'white',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <span style={{ fontSize: '24px' }}>{r.icon}</span>
                    <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-dark)' }}>
                      {r.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {mode === 'register' && (
              <>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '5px' }}>
                    {t.authNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={lang === 'hi' ? 'जैसे: सुरेश गुप्ता' : 'e.g. Suresh Gupta'}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '5px' }}>
                    {t.authEmailLabel}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@smriticare.in"
                    style={inputStyle}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '5px' }}>
                      {t.authCustomIdLabel}
                    </label>
                    <input
                      type="text"
                      value={customId}
                      onChange={(e) => setCustomId(e.target.value)}
                      placeholder={suggestedId}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '5px' }}>
                      {lang === 'hi' ? 'आयु व रक्त समूह' : 'Age & Blood Group'}
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      <input type="number" min="1" max="120" value={age} onChange={(e) => setAge(e.target.value)} placeholder="Age" style={inputStyle} />
                      <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} style={inputStyle}>
                        {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '5px' }}>
                      {lang === 'hi' ? 'व्यवसाय (Occupation)' : 'Occupation'}
                    </label>
                    <input
                      type="text"
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      placeholder={role === 'doctor' ? 'Neurologist' : 'Retired / Consultant'}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '5px' }}>
                      {lang === 'hi' ? 'संपर्क फ़ोन' : 'Contact Phone'}
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98..."
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '5px' }}>
                      {lang === 'hi' ? 'आपातकालीन संपर्क नाम' : 'Emergency Contact Name'}
                    </label>
                    <input
                      type="text"
                      value={emergencyContactName}
                      onChange={(e) => setEmergencyContactName(e.target.value)}
                      placeholder="Son / Clinic"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '5px' }}>
                      {lang === 'hi' ? 'आपातकालीन फ़ोन' : 'Emergency Phone'}
                    </label>
                    <input
                      type="text"
                      value={emergencyContactPhone}
                      onChange={(e) => setEmergencyContactPhone(e.target.value)}
                      placeholder="+91 98..."
                      style={inputStyle}
                    />
                  </div>
                </div>

                {role === 'caregiver' && (
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '5px' }}>
                      {t.authLinkedPatientLabel}
                    </label>
                    <input
                      type="text"
                      value={linkedPatientId}
                      onChange={(e) => setLinkedPatientId(e.target.value)}
                      placeholder="SC-PAT-101"
                      style={inputStyle}
                    />
                  </div>
                )}
              </>
            )}

            {mode === 'login' && (
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '5px' }}>
                  {t.authIdentifierLabel}
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={role === 'patient' ? 'SC-PAT-101' : role === 'caregiver' ? 'SC-CG-201' : role === 'doctor' ? 'SC-DOC-301' : 'SC-ADM-001'}
                  style={inputStyle}
                />
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '5px' }}>
                {t.authPasswordLabel}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                style={inputStyle}
              />
            </div>

            {errorMsg && (
              <div style={{
                backgroundColor: 'var(--alert-red-soft)',
                color: 'var(--alert-red)',
                border: '1px solid var(--alert-red)',
                borderRadius: '12px',
                padding: '10px 14px',
                fontSize: '14px',
                fontWeight: '700'
              }}>
                ⚠️ {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="elder-btn"
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--text-dark)',
                width: '100%',
                marginTop: '6px',
                fontSize: '17px'
              }}
            >
              {mode === 'login' ? t.authLoginBtn : t.authRegisterBtn} ➡️
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  width: '100%',
  padding: '12px 14px',
  borderRadius: '12px',
  border: '2px solid #E2E8F0',
  fontSize: '15px',
  outline: 'none',
  fontFamily: 'inherit'
};
