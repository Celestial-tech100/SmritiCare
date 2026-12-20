import { useEffect, useState } from 'react';
import {
  activateOrUpdateSuperAdminCredentials,
  BLOOD_GROUPS,
  DEFAULT_DEMO_USERS,
  getDisplayName,
  getSuperAdminStatus,
  loginDemoAccount,
  loginUser,
  registerUser,
  validateRegistrationPayload,
  verifyAdminRegisterCode,
  verifyDemoAccessCode
} from '../utils/auth';
import { hydrateDatabase } from '../utils/db';
import {
  clearPendingOtp,
  SENDER_GMAIL,
  sendRegistrationOtp,
  verifyRegistrationOtp
} from '../utils/emailOtp';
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
  const [demoCodeInput, setDemoCodeInput] = useState('');
  const [unlockedDemoCode, setUnlockedDemoCode] = useState('');
  const [isDemoUnlocked, setIsDemoUnlocked] = useState(false);
  const [demoCodeError, setDemoCodeError] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [occupation, setOccupation] = useState('');
  const [phone, setPhone] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [regStep, setRegStep] = useState('form'); // 'form' | 'verify'
  const [otpInput, setOtpInput] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [adminCodeInput, setAdminCodeInput] = useState('');
  const [superAdminMode, setSuperAdminMode] = useState(false);
  const [superStep, setSuperStep] = useState('form'); // 'form' | 'verify'
  const [superAuthCode, setSuperAuthCode] = useState('');
  const [superEmail, setSuperEmail] = useState(() => getSuperAdminStatus().email || '');
  const [superOtp, setSuperOtp] = useState('');
  const [superPassword, setSuperPassword] = useState('');
  const [superConfirmPassword, setSuperConfirmPassword] = useState('');
  const [resendNotice, setResendNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [dbTick, setDbTick] = useState(0);
  useEffect(() => {
    let active = true;
    hydrateDatabase().then(() => {
      if (active) setDbTick((n) => n + 1);
    });
    return () => { active = false; };
  }, []);
  // eslint-disable-next-line no-unused-vars
  const _dbTick = dbTick;
  const superAdminStatus = getSuperAdminStatus();

  const roles = [
    { key: 'patient', icon: '🧓', label: t.authRolePatient, color: '#E89C19' },
    { key: 'caregiver', icon: '🤝', label: t.authRoleCaregiver, color: '#2E7D32' },
    { key: 'doctor', icon: '🩺', label: t.authRoleDoctor, color: '#0288D1' },
    { key: 'admin', icon: '🛡️', label: t.authRoleAdmin, color: '#512DA8' }
  ];

  const handleUnlockDemoIds = (e) => {
    e.preventDefault();
    if (verifyDemoAccessCode(demoCodeInput)) {
      sound.playMatchSuccess();
      setUnlockedDemoCode(demoCodeInput.trim());
      setIsDemoUnlocked(true);
      setDemoCodeError(false);
      setDemoCodeInput('');
    } else {
      sound.playGentleMiss();
      setDemoCodeError(true);
    }
  };

  const handleDemoSignIn = (demoUser) => {
    sound.playCardFlip();
    const res = loginDemoAccount(demoUser.id, unlockedDemoCode);
    if (!res.ok) {
      sound.playGentleMiss();
      setErrorMsg(res.errorCode === 'suspended' ? t.authErrSuspended : t.authErrNotFound);
      return;
    }
    sound.playMatchSuccess();
    speech.speak(
      lang === 'hi' ? `स्वागत है ${getDisplayName(res.user, lang)}` : `Welcome ${getDisplayName(res.user, lang)}`,
      lang
    );
    onAuthSuccess(res.user);
  };

  const triggerSendOtp = async (isResend = false) => {
    setIsSendingOtp(true);
    setErrorMsg('');
    setResendNotice('');
    const otpRes = await sendRegistrationOtp({ email, name });
    setIsSendingOtp(false);

    if (!otpRes.ok) {
      sound.playGentleMiss();
      setErrorMsg(
        otpRes.message ||
        (lang === 'hi'
          ? 'ईमेल पर सत्यापन कोड भेजने में समस्या आई। कृपया पुनः प्रयास करें।'
          : 'Could not dispatch verification code to email. Please try again.')
      );
      return;
    }

    sound.playMatchSuccess();
    setRegStep('verify');
    setOtpInput('');
    if (isResend) {
      setResendNotice(
        lang === 'hi'
          ? `✓ नया 6-अंकों का कोड ${email} पर पुनः भेजा गया है!`
          : `✓ Fresh 6-digit verification code resent to ${email}!`
      );
    }
  };

  const triggerSuperAdminOtp = async (isResend = false) => {
    setErrorMsg('');
    setResendNotice('');
    if (!(await verifyAdminRegisterCode(superAuthCode))) {
      sound.playGentleMiss();
      setErrorMsg(
        lang === 'hi'
          ? 'अमान्य एडमिन अनुमति कोड! कृपया सही कोड दर्ज करें।'
          : 'Invalid Admin Permission Code. Please check and try again.'
      );
      return;
    }
    if (!superEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(superEmail.trim())) {
      sound.playGentleMiss();
      setErrorMsg(
        lang === 'hi'
          ? 'कृपया अपनी मान्य Gmail / ईमेल आईडी दर्ज करें।'
          : 'Please enter a valid Mail ID (Gmail).'
      );
      return;
    }
    setIsSendingOtp(true);
    const otpRes = await sendRegistrationOtp({ email: superEmail, name: 'Divya H K' });
    setIsSendingOtp(false);
    if (!otpRes.ok) {
      sound.playGentleMiss();
      setErrorMsg(otpRes.message || (lang === 'hi' ? 'सत्यापन कोड भेजने में त्रुटि।' : 'Could not send verification code.'));
      return;
    }
    sound.playMatchSuccess();
    setSuperStep('verify');
    setSuperOtp('');
    if (isResend) {
      setResendNotice(
        lang === 'hi'
          ? `✓ नया 6-अंकों का OTP ${superEmail} पर पुनः भेजा गया है!`
          : `✓ Fresh 6-digit verification code resent to ${superEmail}!`
      );
    }
  };

  const handleSuperAdminSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (superStep === 'form') {
      await triggerSuperAdminOtp();
      return;
    }

    const otpCheck = verifyRegistrationOtp({ email: superEmail, enteredCode: superOtp });
    if (!otpCheck.ok) {
      sound.playGentleMiss();
      setErrorMsg(
        otpCheck.reason === 'expired'
          ? (lang === 'hi' ? 'सत्यापन कोड समाप्त हो गया है। नया कोड भेजें।' : 'Verification code expired. Please resend.')
          : (lang === 'hi' ? 'गलत 6-अंकों का सत्यापन कोड!' : 'Invalid 6-digit verification code.')
      );
      return;
    }

    if (superPassword.length < 6 || superPassword !== superConfirmPassword) {
      sound.playGentleMiss();
      setErrorMsg(
        lang === 'hi'
          ? 'पासवर्ड कम से कम 6 अक्षरों का हो और दोनों पासवर्ड मेल खाने चाहिए।'
          : 'Password must be at least 6 characters and both passwords must match.'
      );
      return;
    }

    const res = await activateOrUpdateSuperAdminCredentials({
      email: superEmail,
      password: superPassword,
      authCode: superAuthCode
    });
    if (!res.ok) {
      sound.playGentleMiss();
      setErrorMsg(
        res.errorCode === 'already_activated'
          ? (lang === 'hi'
              ? 'सुपर एडमिन खाता पहले ही सक्रिय हो चुका है। कृपया ID/ईमेल व पासवर्ड से लॉगिन करें।'
              : 'Super Admin account is already activated. Please sign in with your ID/Email & Password.')
          : res.errorCode === 'duplicate'
          ? t.authErrDuplicate
          : res.errorCode === 'admin_permission'
            ? (lang === 'hi' ? 'अमान्य एडमिन अनुमति कोड!' : 'Invalid Admin Permission Code!')
            : t.authErrValidation
      );
      return;
    }

    clearPendingOtp();
    sound.playVictory();
    speech.speak(
      lang === 'hi' ? 'सुपर एडमिन खाता सक्रिय हो गया, दिव्या एच के।' : 'Super Admin portal activated, Divya H K.',
      lang
    );
    onAuthSuccess(res.user);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    sound.playCardFlip();
    setErrorMsg('');

    if (mode === 'login') {
      const res = await loginUser({ identifier, password, role });
      if (!res.ok) {
        sound.playGentleMiss();
        if (res.errorCode === 'superadmin_unclaimed') {
          setSuperAdminMode(true);
          setSuperStep('form');
          setErrorMsg(
            lang === 'hi'
              ? 'सुपर एडमिन (Divya H K) को पहले ईमेल सत्यापन द्वारा पासवर्ड बनाना होगा।'
              : 'Super Admin (Divya H K) must verify Mail ID & create password first.'
          );
          return;
        }
        if (res.errorCode === 'invalid_password') setErrorMsg(t.authErrPassword);
        else if (res.errorCode === 'pending_approval') {
          setErrorMsg(
            lang === 'hi'
              ? '⏳ आपका खाता अभी सुपर एडमिन की पुष्टि की प्रतीक्षा में है। अनुमति मिलने पर आप लॉगिन कर पाएंगे।'
              : '⏳ Your account is awaiting Super Admin confirmation. Once approved, you can sign in here.'
          );
        } else if (res.errorCode === 'suspended') setErrorMsg(t.authErrSuspended);
        else setErrorMsg(t.authErrNotFound);
        return;
      }
      sound.playMatchSuccess();
      speech.speak(
        lang === 'hi' ? `स्वागत है ${getDisplayName(res.user, lang)}` : `Welcome ${getDisplayName(res.user, lang)}`,
        lang
      );
      onAuthSuccess(res.user);
      return;
    }

    const registrationPayload = {
      name,
      email,
      password,
      role,
      adminCode: adminCodeInput,
      age,
      bloodGroup,
      occupation,
      phone,
      emergencyContactName,
      emergencyContactPhone,
      emailVerified: true
    };

    if (regStep === 'form') {
      if (role === 'admin' && !(await verifyAdminRegisterCode(adminCodeInput))) {
        sound.playGentleMiss();
        setErrorMsg(
          lang === 'hi'
            ? '🔒 एडमिन पंजीकरण के लिए पहले मुख्य एडमिन अनुमति कोड (Admin Permission Code) आवश्यक है!'
            : '🔒 Admin registration requires Super Admin permission! Enter a valid Admin Code before email verification.'
        );
        return;
      }
      const check = validateRegistrationPayload(registrationPayload);
      if (!check.ok) {
        sound.playGentleMiss();
        setErrorMsg(check.errorCode === 'duplicate' ? t.authErrDuplicate : t.authErrValidation);
        return;
      }
      await triggerSendOtp();
      return;
    }

    // Step 2: Verify 6-digit OTP code sent to Gmail / Mail ID
    const otpCheck = verifyRegistrationOtp({ email, enteredCode: otpInput });
    if (!otpCheck.ok) {
      sound.playGentleMiss();
      if (otpCheck.reason === 'expired') {
        setErrorMsg(
          lang === 'hi'
            ? 'सत्यापन कोड की समय-सीमा समाप्त हो गई है। कृपया नया कोड भेजें।'
            : 'Verification code expired. Please resend a new code.'
        );
      } else {
        setErrorMsg(
          lang === 'hi'
            ? 'गलत सत्यापन कोड! कृपया अपने Gmail/ईमेल का 6-अंकों का कोड जांचें।'
            : 'Invalid verification code. Please check the 6-digit code sent to your Mail ID.'
        );
      }
      return;
    }

    const res = await registerUser(registrationPayload);
    if (!res.ok) {
      sound.playGentleMiss();
      if (res.errorCode === 'admin_permission') {
        setErrorMsg(lang === 'hi' ? 'अमान्य एडमिन अनुमति कोड!' : 'Invalid Admin Permission Code.');
      } else if (res.errorCode === 'duplicate') setErrorMsg(t.authErrDuplicate);
      else setErrorMsg(t.authErrValidation);
      return;
    }
    sound.playVictory();
    if (res.pendingApproval) {
      setRegStep('form');
      setOtpInput('');
      setErrorMsg(
        lang === 'hi'
          ? `✅ पंजीकरण प्राप्त हुआ! आपका आईडी ${res.user.id} है। सुपर एडमिन की पुष्टि के बाद आपको पूरा एक्सेस मिलेगा।`
          : `✅ Registration submitted! Your ID is ${res.user.id}. Waiting for Super Admin confirmation before portal access is granted.`
      );
      return;
    }
    speech.speak(
      lang === 'hi' ? `ईमेल सत्यापित और खाता बन गया। आपका आईडी ${res.user.id} है।` : `Email verified and account created. Your ID is ${res.user.id}.`,
      lang
    );
    onAuthSuccess(res.user);
  };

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
            fontSize: 'calc(15px * var(--font-scale))',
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
            fontSize: 'calc(14px * var(--font-scale))',
            fontWeight: '800',
            cursor: 'pointer'
          }}
        >
          {lang === 'hi' ? 'English 🌐' : 'Hindi 🌐'}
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
                fontSize: 'calc(20px * var(--font-scale))',
                color: '#FBBF24'
              }}>
                S
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: 'calc(24px * var(--font-scale))', fontWeight: '800' }}>{t.appName}</h1>
                <span style={{ fontSize: 'calc(13px * var(--font-scale))', color: '#A78BFA' }}>{t.appTagline}</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '18px 0 6px', gap: '8px' }}>
              <h3 style={{ margin: 0, fontSize: 'calc(17px * var(--font-scale))', color: '#FBBF24' }}>
                {isDemoUnlocked
                  ? t.authDemoTitle
                  : (lang === 'hi' ? '🔐 डेमो आईडी एक्सेस कोड' : '🔐 Demo IDs Access Code')}
              </h3>
              {isDemoUnlocked && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playCardFlip();
                    setIsDemoUnlocked(false);
                    setUnlockedDemoCode('');
                  }}
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    color: '#E2E8F0',
                    border: '1px solid rgba(255,255,255,0.25)',
                    borderRadius: '8px',
                    padding: '4px 10px',
                    fontSize: 'calc(12px * var(--font-scale))',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  🔒 {lang === 'hi' ? 'लॉक करें' : 'Lock'}
                </button>
              )}
            </div>

            {!isDemoUnlocked ? (
              <form
                onSubmit={handleUnlockDemoIds}
                style={{
                  backgroundColor: 'rgba(42, 27, 82, 0.78)',
                  border: '1.5px dashed rgba(251, 191, 36, 0.45)',
                  borderRadius: '18px',
                  padding: '20px',
                  marginTop: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <p style={{ margin: 0, fontSize: 'calc(14px * var(--font-scale))', color: '#CBD5E1', lineHeight: 1.55 }}>
                  {lang === 'hi'
                    ? 'रोगी, देखभालकर्ता, डॉक्टर और प्रशासक के डेमो आईडी से परीक्षण करने के लिए पहले एक्सेस कोड दर्ज करें।'
                    : 'Enter the evaluator access code first to unlock the 1-click Demo IDs for Patient, Caregiver, Doctor & Admin testing.'}
                </p>

                <input
                  type="password"
                  required
                  value={demoCodeInput}
                  onChange={(e) => {
                    setDemoCodeInput(e.target.value);
                    setDemoCodeError(false);
                  }}
                  placeholder={lang === 'hi' ? 'डेमो एक्सेस कोड लिखें' : 'Enter Demo Access Code'}
                  style={{
                    width: '100%',
                    padding: '11px 14px',
                    borderRadius: '12px',
                    border: demoCodeError ? '2px solid #EF4444' : '1.5px solid rgba(167, 139, 250, 0.45)',
                    backgroundColor: 'rgba(15, 10, 32, 0.85)',
                    color: 'white',
                    fontSize: 'calc(15px * var(--font-scale))',
                    outline: 'none',
                    letterSpacing: '2px'
                  }}
                />

                {demoCodeError && (
                  <div style={{ fontSize: 'calc(13px * var(--font-scale))', color: '#FCA5A5', fontWeight: '700' }}>
                    ⚠️ {lang === 'hi' ? 'गलत एक्सेस कोड! कृपया पुनः प्रयास करें।' : 'Incorrect access code. Please try again.'}
                  </div>
                )}

                <button
                  type="submit"
                  style={{
                    backgroundColor: '#E89C19',
                    color: '#170E2E',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '11px 16px',
                    fontSize: 'calc(14px * var(--font-scale))',
                    fontWeight: '800',
                    cursor: 'pointer'
                  }}
                >
                  🔓 {lang === 'hi' ? 'डेमो आईडी खोलें' : 'Unlock Demo IDs'}
                </button>
              </form>
            ) : (
              <>
                <p style={{ margin: '0 0 14px', fontSize: 'calc(13px * var(--font-scale))', color: '#CBD5E1' }}>
                  {lang === 'hi'
                    ? 'सीधे साइन इन करने के लिए किसी भी डेमो खाते पर क्लिक करें:'
                    : 'Click any unlocked demo account below to sign in directly:'}
                </p>

                {/* Demo ID Cards (Zero plaintext passwords stored or shown) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '360px', overflowY: 'auto', paddingRight: '4px' }}>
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
                        onClick={() => handleDemoSignIn(u)}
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
                          <div style={{ fontWeight: '800', fontSize: 'calc(14px * var(--font-scale))', color: badgeColor }}>
                            {u.id} • {u.role.toUpperCase()}
                          </div>
                          <div style={{ fontSize: 'calc(13px * var(--font-scale))', color: '#E2E8F0', marginTop: '2px' }}>
                            {getDisplayName(u, lang)}
                          </div>
                        </div>
                        <span style={{
                          fontSize: 'calc(12px * var(--font-scale))',
                          fontWeight: '700',
                          backgroundColor: 'rgba(255,255,255,0.1)',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          color: '#F8FAFC',
                          flexShrink: 0
                        }}>
                          {lang === 'hi' ? 'प्रवेश ➡️' : 'Enter ➡️'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <div style={{
            fontSize: 'calc(12px * var(--font-scale))',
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
                setSuperAdminMode(false);
                setMode('login');
                setRegStep('form');
                clearPendingOtp();
                setErrorMsg('');
              }}
              style={{
                padding: '12px',
                borderRadius: '12px',
                border: 'none',
                fontWeight: '800',
                fontSize: 'calc(15px * var(--font-scale))',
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
                setSuperAdminMode(false);
                setMode('register');
                setRegStep('form');
                clearPendingOtp();
                setErrorMsg('');
              }}
              style={{
                padding: '12px',
                borderRadius: '12px',
                border: 'none',
                fontWeight: '800',
                fontSize: 'calc(15px * var(--font-scale))',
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
            <label style={{ display: 'block', fontWeight: '700', fontSize: 'calc(14px * var(--font-scale))', marginBottom: '8px', color: 'var(--primary-purple)' }}>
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
                    <span style={{ fontSize: 'calc(24px * var(--font-scale))' }}>{r.icon}</span>
                    <span style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '800', color: 'var(--text-dark)' }}>
                      {r.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form or Super Admin Setup View */}
          {superAdminMode ? (
            <form onSubmit={handleSuperAdminSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{
                background: 'linear-gradient(135deg, #1E123B 0%, #3B1E78 100%)',
                color: 'white',
                padding: '16px 18px',
                borderRadius: '16px',
                border: '2px solid #E89C19'
              }}>
                <div style={{ fontSize: 'calc(12px * var(--font-scale))', fontWeight: '800', color: '#FBBF24', textTransform: 'uppercase' }}>
                  👑 {lang === 'hi' ? 'सुपर एडमिन मुख्य पोर्टल' : 'Super Admin Main Portal'}
                </div>
                <div style={{ fontSize: 'calc(20px * var(--font-scale))', fontWeight: '800', marginTop: '2px' }}>
                  Divya H K <span style={{ fontSize: 'calc(13px * var(--font-scale))', color: '#E2E8F0' }}>({superAdminStatus.id})</span>
                </div>
                <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: '#CBD5E1', marginTop: '4px' }}>
                  {lang === 'hi'
                    ? 'केवल Divya H K के लिए आरक्षित — ईमेल सत्यापन (OTP) से अपना पासवर्ड बनाएं या बदलें।'
                    : 'Reserved owner account — verify your Mail ID via OTP to create or reset your password.'}
                </div>
              </div>

              {superStep === 'form' ? (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '5px' }}>
                      {lang === 'hi' ? 'एडमिन अनुमति कोड' : 'Admin Authorization Code'} <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <input
                      type="password"
                      required
                      value={superAuthCode}
                      onChange={(e) => setSuperAuthCode(e.target.value)}
                      placeholder={lang === 'hi' ? 'एडमिन कोड दर्ज करें' : 'Enter Admin Code'}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '5px' }}>
                      {lang === 'hi' ? 'आपकी Gmail / ईमेल आईडी' : 'Your Mail ID (Gmail)'} <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={superEmail}
                      onChange={(e) => setSuperEmail(e.target.value)}
                      placeholder="yourname@gmail.com"
                      style={inputStyle}
                    />
                  </div>
                </>
              ) : (
                <div style={{ backgroundColor: '#F5F2FA', border: '2px solid var(--primary-purple-light)', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-dark)' }}>
                    {lang === 'hi'
                      ? `${SENDER_GMAIL} से ${superEmail} पर 6-अंकों का सत्यापन कोड भेजा गया है। कृपया अपना Gmail इनबॉक्स (या Spam फ़ोल्डर) जांचें।`
                      : `We sent a 6-digit verification code from ${SENDER_GMAIL} to ${superEmail}. Please check your Gmail inbox (and Spam folder).`}
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '4px' }}>
                      {lang === 'hi' ? '6-अंकों का OTP कोड' : '6-Digit Verification Code'} <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={superOtp}
                      onChange={(e) => setSuperOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      style={{ ...inputStyle, textAlign: 'center', fontSize: 'calc(20px * var(--font-scale))', fontWeight: '800', letterSpacing: '6px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '4px' }}>
                      {lang === 'hi' ? 'नया पासवर्ड बनाएं' : 'Create Super Admin Password'} <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={superPassword}
                      onChange={(e) => setSuperPassword(e.target.value)}
                      placeholder="min 6 chars"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '4px' }}>
                      {lang === 'hi' ? 'पासवर्ड की पुष्टि करें' : 'Confirm Password'} <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={superConfirmPassword}
                      onChange={(e) => setSuperConfirmPassword(e.target.value)}
                      placeholder="re-enter password"
                      style={inputStyle}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', paddingTop: '4px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playCardFlip();
                        clearPendingOtp();
                        setSuperStep('form');
                        setErrorMsg('');
                        setResendNotice('');
                      }}
                      style={{ background: 'none', border: 'none', color: 'var(--primary-purple)', fontWeight: '700', fontSize: 'calc(13px * var(--font-scale))', cursor: 'pointer' }}
                    >
                      ◀ {lang === 'hi' ? 'ईमेल / कोड बदलें' : 'Edit Mail / Code'}
                    </button>
                    <button
                      type="button"
                      disabled={isSendingOtp}
                      onClick={() => triggerSuperAdminOtp(true)}
                      style={{ background: 'none', border: 'none', color: '#B45309', fontWeight: '800', fontSize: 'calc(13px * var(--font-scale))', cursor: 'pointer' }}
                    >
                      🔄 {isSendingOtp
                        ? (lang === 'hi' ? 'भेजा जा रहा है...' : 'Resending...')
                        : (lang === 'hi' ? 'कोड पुनः भेजें' : 'Resend Code')}
                    </button>
                  </div>
                </div>
              )}

              {resendNotice && (
                <div style={{ backgroundColor: '#DCFCE7', color: '#166534', border: '1px solid #86EFAC', borderRadius: '12px', padding: '10px 14px', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700' }}>
                  {resendNotice}
                </div>
              )}

              {errorMsg && (
                <div style={{ backgroundColor: 'var(--alert-red-soft)', color: 'var(--alert-red)', border: '1px solid var(--alert-red)', borderRadius: '12px', padding: '10px 14px', fontSize: 'calc(14px * var(--font-scale))', fontWeight: '700', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <span>⚠️ {errorMsg}</span>
                  {superStep === 'verify' && (
                    <button
                      type="button"
                      disabled={isSendingOtp}
                      onClick={() => triggerSuperAdminOtp(true)}
                      style={{
                        backgroundColor: 'white',
                        color: '#B45309',
                        border: '1.5px solid #F59E0B',
                        borderRadius: '8px',
                        padding: '5px 12px',
                        fontSize: 'calc(12px * var(--font-scale))',
                        fontWeight: '800',
                        cursor: 'pointer'
                      }}
                    >
                      🔄 {isSendingOtp ? (lang === 'hi' ? 'भेज रहे हैं...' : 'Sending...') : (lang === 'hi' ? 'नया कोड भेजें' : 'Resend Code')}
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isSendingOtp}
                className="elder-btn"
                style={{ backgroundColor: '#FBC02D', color: '#1A152E', width: '100%', fontSize: 'calc(16px * var(--font-scale))' }}
              >
                {superStep === 'form'
                  ? (isSendingOtp ? (lang === 'hi' ? 'कोड भेजा जा रहा है...' : 'Sending Code...') : (lang === 'hi' ? 'Gmail पर OTP कोड भेजें ➡️' : 'Send Mail Verification Code ➡️'))
                  : (lang === 'hi' ? 'सत्यापित करें व सुपर एडमिन पोर्टल खोलें ✓' : 'Verify Mail & Enter Super Admin Portal ✓')}
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playCardFlip();
                  setSuperAdminMode(false);
                  setSuperStep('form');
                  clearPendingOtp();
                  setErrorMsg('');
                }}
                style={{ background: 'none', border: 'none', color: 'var(--primary-purple)', fontWeight: '700', fontSize: 'calc(13px * var(--font-scale))', cursor: 'pointer' }}
              >
                ◀ {lang === 'hi' ? 'सामान्य एडमिन लॉगिन पर वापस जाएं' : 'Back to Standard Admin Login'}
              </button>
            </form>
          ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {mode === 'login' && role === 'admin' && superAdminStatus.setupUnlocked && (
              <div style={{
                backgroundColor: '#FFFBEB',
                border: '2px solid #F59E0B',
                borderRadius: '16px',
                padding: '14px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                  <strong style={{ color: '#92400E', fontSize: 'calc(14px * var(--font-scale))' }}>
                    👑 {lang === 'hi' ? 'मुख्य सुपर एडमिन: Divya H K' : 'Super Admin Portal: Divya H K'} ({superAdminStatus.id})
                  </strong>
                  <span className="tag-badge" style={{
                    backgroundColor: '#EDE9FE',
                    color: 'var(--primary-purple)',
                    fontSize: 'calc(11px * var(--font-scale))'
                  }}>
                    {lang === 'hi' ? 'एक बार सेटअप' : 'One-Time Setup'}
                  </span>
                </div>
                <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: '#78350F' }}>
                  {lang === 'hi'
                    ? 'पहली बार अपना मुख्य पोर्टल पासवर्ड बनाने के लिए ईमेल सत्यापन पूरा करें (यह केवल एक बार होगा)।'
                    : 'One-time setup: verify your Mail ID with OTP to create your fixed Super Admin password.'}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playCardFlip();
                    setSuperAdminMode(true);
                    setSuperStep('form');
                    setErrorMsg('');
                  }}
                  style={{
                    backgroundColor: '#512DA8',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '9px 14px',
                    fontWeight: '800',
                    fontSize: 'calc(13px * var(--font-scale))',
                    cursor: 'pointer'
                  }}
                >
                  {lang === 'hi' ? '👑 Divya H K खाता सत्यापित करें व पासवर्ड बनाएं' : '👑 Verify Mail & Create Password (Divya H K)'}
                </button>
              </div>
            )}

            {mode === 'register' && regStep === 'form' && (
              <>
                {role === 'admin' && (
                  <div style={{
                    backgroundColor: '#FFFBEB',
                    border: '2px solid #F59E0B',
                    borderRadius: '14px',
                    padding: '14px'
                  }}>
                    <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '800', color: '#92400E', marginBottom: '6px' }}>
                      🛡️ {lang === 'hi' ? 'एडमिन अनुमति कोड (Admin Permission Code)' : 'Admin Registration Permission Code'} <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <input
                      type="password"
                      required
                      value={adminCodeInput}
                      onChange={(e) => setAdminCodeInput(e.target.value)}
                      placeholder={lang === 'hi' ? 'सुपर एडमिन अनुमति कोड दर्ज करें' : 'Enter Super Admin permission code'}
                      style={inputStyle}
                    />
                    <div style={{ fontSize: 'calc(11px * var(--font-scale))', color: '#78350F', marginTop: '6px' }}>
                      {lang === 'hi'
                        ? 'ईमेल सत्यापन से पहले मुख्य एडमिन (Divya H K) का अनुमति कोड आवश्यक है। सुपर एडमिन पंजीकरण सार्वजनिक रूप से बंद है।'
                        : 'Requires Super Admin authorization code before email OTP verification. Super Admin cannot be registered publicly.'}
                    </div>
                  </div>
                )}
                <div>
                  <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '5px' }}>
                    {t.authNameLabel} <span style={{ color: '#DC2626' }}>*</span>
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
                  <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '5px' }}>
                    {t.authEmailLabel} <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    style={inputStyle}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '5px' }}>
                      {lang === 'hi' ? 'आयु (Age)' : 'Age'} <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="120"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder={lang === 'hi' ? 'उदा. 68' : 'e.g. 68'}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '5px' }}>
                      {lang === 'hi' ? 'रक्त समूह (Blood Group)' : 'Blood Group'} <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <select
                      required
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      style={inputStyle}
                    >
                      <option value="">{lang === 'hi' ? '-- चुनें --' : '-- Select --'}</option>
                      {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '5px' }}>
                      {lang === 'hi' ? 'संपर्क फ़ोन' : 'Contact Phone'} <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98..."
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '5px' }}>
                      {lang === 'hi' ? 'व्यवसाय (Occupation)' : 'Occupation'}{' '}
                      {role === 'doctor' && <span style={{ color: '#DC2626' }}>*</span>}
                    </label>
                    <input
                      type="text"
                      required={role === 'doctor'}
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      placeholder={role === 'doctor' ? 'Neurologist / Physician' : (lang === 'hi' ? 'वैकल्पिक' : 'Optional')}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '5px' }}>
                      {lang === 'hi' ? 'आपातकालीन संपर्क नाम' : 'Emergency Contact Name'} <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={emergencyContactName}
                      onChange={(e) => setEmergencyContactName(e.target.value)}
                      placeholder={lang === 'hi' ? 'पुत्र / परिवार / क्लिनिक' : 'Son / Family / Clinic'}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '5px' }}>
                      {lang === 'hi' ? 'आपातकालीन संपर्क फ़ोन' : 'Emergency Contact Phone'} <span style={{ color: '#DC2626' }}>*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={emergencyContactPhone}
                      onChange={(e) => setEmergencyContactPhone(e.target.value)}
                      placeholder="+91 98..."
                      style={inputStyle}
                    />
                  </div>
                </div>
              </>
            )}

            {mode === 'register' && regStep === 'verify' && (
              <div style={{
                backgroundColor: '#F5F2FA',
                border: '2px solid var(--primary-purple-light)',
                borderRadius: '18px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}>
                <div>
                  <div style={{ fontSize: 'calc(15px * var(--font-scale))', fontWeight: '800', color: 'var(--primary-purple)', marginBottom: '4px' }}>
                    📧 {lang === 'hi' ? 'Gmail / ईमेल सत्यापन कोड दर्ज करें' : 'Verify Your Mail ID'}
                  </div>
                  <p style={{ margin: 0, fontSize: 'calc(13px * var(--font-scale))', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    {lang === 'hi'
                      ? `हमने ${SENDER_GMAIL || 'SmritiCare'} से ${email} पर 6-अंकों का सत्यापन कोड भेजा है। कृपया अपना Gmail इनबॉक्स (या Spam फ़ोल्डर) जांचें।`
                      : `We sent a 6-digit verification code${SENDER_GMAIL ? ` from ${SENDER_GMAIL}` : ''} to ${email}. Please check your Gmail inbox (and Spam folder).`}
                  </p>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '6px' }}>
                    {lang === 'hi' ? '6-अंकों का सत्यापन कोड' : '6-Digit Verification Code'} <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    style={{
                      ...inputStyle,
                      textAlign: 'center',
                      fontSize: 'calc(24px * var(--font-scale))',
                      fontWeight: '800',
                      letterSpacing: '8px'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playCardFlip();
                      clearPendingOtp();
                      setRegStep('form');
                      setErrorMsg('');
                    }}
                    style={{ background: 'none', border: 'none', color: 'var(--primary-purple)', fontWeight: '700', fontSize: 'calc(13px * var(--font-scale))', cursor: 'pointer' }}
                  >
                    ◀ {lang === 'hi' ? 'ईमेल / विवरण बदलें' : 'Edit Email / Details'}
                  </button>
                  <button
                    type="button"
                    disabled={isSendingOtp}
                    onClick={() => triggerSendOtp(true)}
                    style={{ background: 'none', border: 'none', color: '#B45309', fontWeight: '800', fontSize: 'calc(13px * var(--font-scale))', cursor: 'pointer' }}
                  >
                    🔄 {isSendingOtp ? (lang === 'hi' ? 'भेज रहे हैं...' : 'Resending...') : (lang === 'hi' ? 'कोड पुनः भेजें' : 'Resend Code')}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && regStep === 'verify' && resendNotice && (
              <div style={{ backgroundColor: '#DCFCE7', color: '#166534', border: '1px solid #86EFAC', borderRadius: '12px', padding: '10px 14px', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700' }}>
                {resendNotice}
              </div>
            )}

            {mode === 'login' && (
              <div>
                <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '5px' }}>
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

            {(mode === 'login' || (mode === 'register' && regStep === 'form')) && (
              <div>
                <label style={{ display: 'block', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', marginBottom: '5px' }}>
                  {t.authPasswordLabel} {mode === 'register' && <span style={{ color: '#DC2626' }}>*</span>}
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
            )}

            {errorMsg && (
              <div style={{
                backgroundColor: 'var(--alert-red-soft)',
                color: 'var(--alert-red)',
                border: '1px solid var(--alert-red)',
                borderRadius: '12px',
                padding: '10px 14px',
                fontSize: 'calc(14px * var(--font-scale))',
                fontWeight: '700',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px'
              }}>
                <span>⚠️ {errorMsg}</span>
                {mode === 'register' && regStep === 'verify' && (
                  <button
                    type="button"
                    disabled={isSendingOtp}
                    onClick={() => triggerSendOtp(true)}
                    style={{
                      backgroundColor: 'white',
                      color: '#B45309',
                      border: '1.5px solid #F59E0B',
                      borderRadius: '8px',
                      padding: '5px 12px',
                      fontSize: 'calc(12px * var(--font-scale))',
                      fontWeight: '800',
                      cursor: 'pointer'
                    }}
                  >
                    🔄 {isSendingOtp ? (lang === 'hi' ? 'भेज रहे हैं...' : 'Sending...') : (lang === 'hi' ? 'नया कोड भेजें' : 'Resend Code')}
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isSendingOtp}
              className="elder-btn"
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--text-dark)',
                width: '100%',
                marginTop: '6px',
                fontSize: 'calc(17px * var(--font-scale))'
              }}
            >
              {mode === 'login'
                ? `${t.authLoginBtn} ➡️`
                : regStep === 'form'
                  ? (isSendingOtp
                      ? (lang === 'hi' ? 'कोड भेजा जा रहा है...' : 'Sending Verification Code...')
                      : (lang === 'hi' ? 'Gmail पर सत्यापन कोड भेजें ➡️' : 'Send Verification Code to Mail ID ➡️'))
                  : (lang === 'hi' ? 'कोड सत्यापित करें व खाता बनाएं ✓' : 'Verify Code & Create Account ✓')}
            </button>
          </form>
          )}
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
  fontSize: 'calc(15px * var(--font-scale))',
  outline: 'none',
  fontFamily: 'inherit'
};
