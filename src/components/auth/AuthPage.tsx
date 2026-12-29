import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { noidAudio } from '../../lib/audio';
import {
  COUNTRY_CODES,
  checkEmailAvailability,
  checkMobileAvailability,
  formatPhoneDigits,
  validateEmailFormat,
  validateMobileFormat,
  validateName,
  validatePassword,
} from '../../utils/authValidation';
import { NoidWordmark } from '../HudPrimitives';
import { OtpVerifyStep, VerifiedState } from './OtpVerifyStep';
import { TurnstileSlot } from './TurnstileSlot';

export type AuthMode = 'login' | 'signup';
type AuthPhase = 'login' | 'forgot' | 'signup' | 'submitting' | 'verify' | 'success';

const TURNSTILE_CONFIGURED = Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY);

interface AuthPageProps {
  initialMode: AuthMode;
  onAuthenticated: (payload: { firstName?: string; lastName?: string; email: string }) => void;
  onBackToDashboard: () => void;
  onNotify: (msg: string) => void;
  onTriggerWarp: () => void;
}

export function AuthPage({
  initialMode,
  onAuthenticated,
  onBackToDashboard,
  onNotify,
  onTriggerWarp,
}: AuthPageProps) {
  const uid = useId();
  const [phase, setPhase] = useState<AuthPhase>(initialMode);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  // Sign-in state
  const [loginEmail, setLoginEmail] = useState('ansh@wearenoid.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  // Sign-up state (mirrors Anxhhh/FORM_NOID)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [mobile, setMobile] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [emailAvail, setEmailAvail] = useState<{ state: 'idle' | 'checking' | 'available' | 'taken'; message: string }>({
    state: 'idle',
    message: '',
  });
  const [mobileAvail, setMobileAvail] = useState<{ state: 'idle' | 'checking' | 'available' | 'taken'; message: string }>({
    state: 'idle',
    message: '',
  });

  // Turnstile & errors
  const [turnstileStatus, setTurnstileStatus] = useState<'pending' | 'complete'>(
    TURNSTILE_CONFIGURED ? 'pending' : 'complete'
  );
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    setPhase(initialMode);
    setSubmitError('');
  }, [initialMode]);

  const firstNameCheck = useMemo(() => validateName(firstName), [firstName]);
  const lastNameCheck = useMemo(() => validateName(lastName), [lastName]);
  const emailFormatCheck = useMemo(() => validateEmailFormat(email), [email]);
  const mobileFormatCheck = useMemo(() => validateMobileFormat(mobile, countryCode), [mobile, countryCode]);
  const loginEmailCheck = useMemo(() => validateEmailFormat(loginEmail), [loginEmail]);
  const loginPassCheck = useMemo(() => validatePassword(loginPassword), [loginPassword]);

  // Debounced async email availability check (signup)
  useEffect(() => {
    if (phase !== 'signup' || !emailFormatCheck.valid) {
      setEmailAvail({ state: 'idle', message: '' });
      return undefined;
    }
    let active = true;
    setEmailAvail({ state: 'checking', message: 'Checking availability...' });
    const timer = window.setTimeout(async () => {
      const res = await checkEmailAvailability(email);
      if (!active) return;
      setEmailAvail({ state: res.available ? 'available' : 'taken', message: res.message });
    }, 340);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [email, emailFormatCheck.valid, phase]);

  // Debounced async mobile availability check (signup)
  useEffect(() => {
    if (phase !== 'signup' || !mobileFormatCheck.valid) {
      setMobileAvail({ state: 'idle', message: '' });
      return undefined;
    }
    let active = true;
    setMobileAvail({ state: 'checking', message: 'Checking availability...' });
    const full = `${countryCode}${mobile.replace(/\s+/g, '')}`;
    const timer = window.setTimeout(async () => {
      const res = await checkMobileAvailability(full);
      if (!active) return;
      setMobileAvail({ state: res.available ? 'available' : 'taken', message: res.message });
    }, 340);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [mobile, countryCode, mobileFormatCheck.valid, phase]);

  const progress = useMemo(() => {
    if (phase === 'verify' || phase === 'success') return 1;
    if (phase === 'login' || phase === 'forgot') {
      const ok = (loginEmailCheck.valid ? 0.5 : 0) + (loginPassCheck.valid ? 0.5 : 0);
      return Math.max(0.18, ok);
    }
    const validCount = [
      firstNameCheck.valid,
      lastNameCheck.valid,
      emailFormatCheck.valid && emailAvail.state === 'available',
      mobileFormatCheck.valid && mobileAvail.state === 'available',
    ].filter(Boolean).length;
    return Math.max(0.12, validCount / 4);
  }, [
    phase,
    loginEmailCheck.valid,
    loginPassCheck.valid,
    firstNameCheck.valid,
    lastNameCheck.valid,
    emailFormatCheck.valid,
    emailAvail.state,
    mobileFormatCheck.valid,
    mobileAvail.state,
  ]);

  const handleTurnstileVerify = useCallback((token: string | null) => {
    setTurnstileToken(token);
    setTurnstileStatus(token ? 'complete' : 'pending');
    if (token) setSubmitError('');
  }, []);

  const handlePreviewTurnstileToggle = useCallback(() => {
    setTurnstileStatus((prev) => (prev === 'complete' ? 'pending' : 'complete'));
    setSubmitError('');
    noidAudio.playClick();
  }, []);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!loginEmailCheck.valid) {
      setSubmitError('Enter a valid email address to continue.');
      return;
    }
    if (!loginPassCheck.valid) {
      setSubmitError(loginPassCheck.message);
      return;
    }
    if (TURNSTILE_CONFIGURED && !turnstileToken) {
      setSubmitError('Please complete the Cloudflare security check.');
      return;
    }
    setSubmitError('');
    setPhase('submitting');
    noidAudio.playClick();
    await new Promise((r) => setTimeout(r, 700));
    onTriggerWarp();
    noidAudio.playNfcTap();
    onAuthenticated({ email: loginEmail.trim() });
    onNotify(`Signed in to Orbit as ${loginEmail.trim()}`);
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateEmailFormat(forgotEmail).valid) {
      setSubmitError('Enter a valid registered email address.');
      return;
    }
    setSubmitError('');
    setForgotSent(true);
    noidAudio.playNfcTap();
  };

  const handleSignupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched({ firstName: true, lastName: true, email: true, mobile: true });
    if (!firstNameCheck.valid || !lastNameCheck.valid) {
      setSubmitError('Enter your valid first and last name.');
      return;
    }
    if (!emailFormatCheck.valid || emailAvail.state === 'taken') {
      setSubmitError(
        emailAvail.state === 'taken' ? emailAvail.message : 'Please enter a valid, available email address.'
      );
      return;
    }
    if (!mobileFormatCheck.valid || mobileAvail.state === 'taken') {
      setSubmitError(
        mobileAvail.state === 'taken' ? mobileAvail.message : 'Please enter a valid, available mobile number.'
      );
      return;
    }
    if (emailAvail.state === 'checking' || mobileAvail.state === 'checking') {
      setSubmitError('Still checking availability. Try again in a moment.');
      return;
    }
    if (TURNSTILE_CONFIGURED && !turnstileToken) {
      setSubmitError('Please complete the Cloudflare security check.');
      return;
    }

    setSubmitError('');
    setPhase('submitting');
    noidAudio.playClick();
    await new Promise((r) => setTimeout(r, 850));
    setPhase('verify');
    onNotify(`6-digit verification code sent to ${email}`);
  };

  const switchMode = (target: AuthMode) => {
    setSubmitError('');
    setForgotSent(false);
    setPhase(target);
    window.history.replaceState(null, '', `#${target}`);
    noidAudio.playSwitchView();
  };

  const showFirstNameErr = touched.firstName && !firstNameCheck.valid;
  const showLastNameErr = touched.lastName && !lastNameCheck.valid;
  const showEmailErr =
    (touched.email && (!emailFormatCheck.valid || emailAvail.state === 'taken')) ||
    emailAvail.state === 'taken';
  const showMobileErr =
    (touched.mobile && (!mobileFormatCheck.valid || mobileAvail.state === 'taken')) ||
    mobileAvail.state === 'taken';

  const headerTag =
    phase === 'login'
      ? 'ORBIT / SIGN IN'
      : phase === 'forgot'
        ? 'ORBIT / RECOVERY'
        : phase === 'verify'
          ? 'ORBIT / VERIFY'
          : phase === 'success'
            ? 'ORBIT / ONLINE'
            : 'ORBIT / CREATE ACCOUNT';

  return (
    <div className="auth-shell animate-fade-up">
      <main className="auth-layout">
        {/* Desktop Left Spatial Showcase (lets 185-dot NOID spaceship shine cleanly) */}
        <section className="orbit-showcase">
          <div className="showcase-top">
            <span className="status-pill">
              <span className={`status-dot ${phase === 'success' ? 'is-emerald' : ''}`} />
              <span>{phase === 'success' ? 'NODE VERIFIED' : 'ORBIT NODE · ONLINE'}</span>
            </span>

            <button
              type="button"
              onClick={() => {
                noidAudio.playSwitchView();
                onBackToDashboard();
              }}
              className="status-pill hover:border-[#ff1e2d]/55 hover:text-white transition cursor-pointer"
            >
              <ArrowLeft size={12} />
              <span>BACK TO DASHBOARD</span>
            </button>
          </div>

          <div className="showcase-bottom-card">
            <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#ff3b49]">
              NOID // IDENTITY BEYOND REALITY
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#c7c9d1]">
              One encrypted node for your smart metal NFC card, live analytics globe, and digital universe.
            </p>
          </div>
        </section>

        {/* Glassmorphic Auth Card Column */}
        <section className="auth-card-column">
          <div className={`auth-card ${phase === 'success' ? 'is-verified' : ''}`}>
            {/* Glowing Top Progress Rail */}
            <div className="card-top-rail" aria-hidden="true">
              <div
                className={`card-rail-progress ${phase === 'success' ? 'is-emerald' : ''}`}
                style={{ width: `${progress * 100}%` }}
              />
            </div>

            {/* Card Header */}
            <header className="card-header">
              <button
                type="button"
                onClick={onBackToDashboard}
                className="cursor-pointer bg-transparent border-0 p-0"
                aria-label="Back to NOID Orbit Dashboard"
              >
                <NoidWordmark size="md" />
              </button>
              <span className="header-tag">{headerTag}</span>
            </header>

            <div className="card-divider" />

            {/* Card Body */}
            <div className="card-body">
              {phase === 'verify' ? (
                <OtpVerifyStep
                  email={email}
                  firstName={firstName}
                  onBack={() => setPhase('signup')}
                  onVerified={() => {
                    onTriggerWarp();
                    noidAudio.playNfcTap();
                    setPhase('success');
                  }}
                />
              ) : phase === 'success' ? (
                <VerifiedState
                  firstName={firstName}
                  email={email}
                  onEnterDashboard={() => {
                    onTriggerWarp();
                    onAuthenticated({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() });
                    onNotify(`Welcome to NOID Orbit, ${firstName || 'Creator'}!`);
                  }}
                />
              ) : phase === 'forgot' ? (
                <form className="auth-form" onSubmit={handleForgotSubmit} noValidate>
                  <div className="otp-kicker-row">
                    <span className="kicker-dot" aria-hidden="true" />
                    <span className="form-kicker">ACCESS RECOVERY</span>
                  </div>
                  <h1 className="form-title">
                    Reset password<span className="title-dot">.</span>
                  </h1>
                  <p className="form-subtitle">
                    Enter your registered ORBIT email and we&apos;ll send a one-time reset link.
                  </p>

                  {forgotSent ? (
                    <div className="inline-banner is-success" role="status">
                      <Check size={16} aria-hidden="true" />
                      <span>
                        If an account exists for <strong>{forgotEmail}</strong>, a recovery link is on its way.
                      </span>
                    </div>
                  ) : (
                    <div className="field-group">
                      <label htmlFor={`${uid}-forgot-email`} className="field-label">
                        Email address
                      </label>
                      <div className={`input-shell ${focusedField === 'forgot' ? 'is-focused' : ''}`}>
                        <Mail size={16} className="input-icon" aria-hidden="true" />
                        <input
                          id={`${uid}-forgot-email`}
                          type="email"
                          autoComplete="email"
                          placeholder="name@example.com"
                          value={forgotEmail}
                          onChange={(e) => {
                            setForgotEmail(e.target.value);
                            setSubmitError('');
                          }}
                          onFocus={() => setFocusedField('forgot')}
                          onBlur={() => setFocusedField(null)}
                          className="field-input has-icon"
                        />
                      </div>
                    </div>
                  )}

                  {submitError && (
                    <div className="inline-banner is-error" role="alert">
                      <AlertCircle size={15} aria-hidden="true" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {!forgotSent && (
                    <button type="submit" className="btn-submit">
                      <span>SEND RECOVERY LINK</span>
                      <ArrowUpRight size={17} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                  )}

                  <p className="switch-row">
                    Remembered your password?{' '}
                    <button type="button" className="switch-link" onClick={() => switchMode('login')}>
                      <span>Back to sign in</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </p>
                </form>
              ) : phase === 'login' || (phase === 'submitting' && !firstName && !email) ? (
                <form className="auth-form" onSubmit={handleLoginSubmit} noValidate>
                  <div className="otp-kicker-row">
                    <span className="kicker-dot" aria-hidden="true" />
                    <span className="form-kicker">WELCOME BACK</span>
                  </div>
                  <h1 className="form-title">
                    Sign in<span className="title-dot">.</span>
                  </h1>
                  <p className="form-subtitle">
                    Enter your ORBIT account details to access your command center.
                  </p>

                  <div className="field-group">
                    <label htmlFor={`${uid}-login-email`} className="field-label">
                      Email address
                    </label>
                    <div
                      className={`input-shell ${focusedField === 'loginEmail' ? 'is-focused' : ''} ${
                        loginEmailCheck.valid ? 'is-valid' : ''
                      }`}
                    >
                      <Mail size={16} className="input-icon" aria-hidden="true" />
                      <input
                        id={`${uid}-login-email`}
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder="name@example.com"
                        value={loginEmail}
                        onChange={(e) => {
                          setLoginEmail(e.target.value);
                          setSubmitError('');
                        }}
                        onFocus={() => setFocusedField('loginEmail')}
                        onBlur={() => setFocusedField(null)}
                        className="field-input has-icon"
                      />
                    </div>
                  </div>

                  <div className="field-group">
                    <div className="field-label-row">
                      <label htmlFor={`${uid}-login-pass`} className="field-label">
                        Password
                      </label>
                      <button
                        type="button"
                        className="field-link-inline"
                        onClick={() => {
                          setForgotEmail(loginEmail);
                          setSubmitError('');
                          setPhase('forgot');
                        }}
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className={`input-shell ${focusedField === 'loginPass' ? 'is-focused' : ''}`}>
                      <Lock size={16} className="input-icon" aria-hidden="true" />
                      <input
                        id={`${uid}-login-pass`}
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={loginPassword}
                        onChange={(e) => {
                          setLoginPassword(e.target.value);
                          setSubmitError('');
                        }}
                        onFocus={() => setFocusedField('loginPass')}
                        onBlur={() => setFocusedField(null)}
                        className="field-input has-icon"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="input-action-btn"
                      >
                        {showPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    <p className="field-helper">Preview mode: any 8+ character password unlocks the dashboard.</p>
                  </div>

                  <TurnstileSlot
                    status={turnstileStatus}
                    onVerify={handleTurnstileVerify}
                    onPreviewToggle={handlePreviewTurnstileToggle}
                  />

                  {submitError && (
                    <div className="inline-banner is-error" role="alert">
                      <AlertCircle size={15} aria-hidden="true" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <button type="submit" className="btn-submit" disabled={phase === 'submitting'}>
                    {phase === 'submitting' ? (
                      <>
                        <Loader2 size={17} className="auth-spin" aria-hidden="true" />
                        <span>SIGNING IN...</span>
                      </>
                    ) : (
                      <>
                        <span>CONTINUE TO ORBIT</span>
                        <ArrowUpRight size={17} strokeWidth={2.2} aria-hidden="true" />
                      </>
                    )}
                  </button>

                  <p className="switch-row">
                    New to ORBIT?{' '}
                    <button type="button" className="switch-link" onClick={() => switchMode('signup')}>
                      <span>Create an account</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </p>
                </form>
              ) : (
                <form className="auth-form" onSubmit={handleSignupSubmit} noValidate>
                  <div className="otp-kicker-row">
                    <span className="kicker-dot" aria-hidden="true" />
                    <span className="form-kicker">CREATE ACCOUNT</span>
                  </div>
                  <h1 className="form-title">
                    Claim your node<span className="title-dot">.</span>
                  </h1>
                  <p className="form-subtitle">
                    Verify your email and mobile number to activate your NOID Orbit identity.
                  </p>

                  {/* First / Last Name side-by-side */}
                  <div className="field-row-2">
                    <div className="field-group">
                      <label htmlFor={`${uid}-first`} className="field-label">
                        First name
                      </label>
                      <div
                        className={`input-shell ${focusedField === 'first' ? 'is-focused' : ''} ${
                          showFirstNameErr ? 'is-error' : firstNameCheck.valid ? 'is-valid' : ''
                        }`}
                      >
                        <input
                          id={`${uid}-first`}
                          type="text"
                          autoComplete="given-name"
                          placeholder="Ansh"
                          value={firstName}
                          onChange={(e) => {
                            setFirstName(e.target.value);
                            setSubmitError('');
                          }}
                          onFocus={() => setFocusedField('first')}
                          onBlur={() => {
                            setFocusedField(null);
                            if (firstName) setTouched((p) => ({ ...p, firstName: true }));
                          }}
                          className="field-input"
                        />
                        {firstNameCheck.valid && (
                          <span className="input-check" aria-hidden="true">
                            <Check size={13} strokeWidth={2.5} />
                          </span>
                        )}
                      </div>
                      {showFirstNameErr && <p className="field-status is-error">{firstNameCheck.message}</p>}
                    </div>

                    <div className="field-group">
                      <label htmlFor={`${uid}-last`} className="field-label">
                        Last name
                      </label>
                      <div
                        className={`input-shell ${focusedField === 'last' ? 'is-focused' : ''} ${
                          showLastNameErr ? 'is-error' : lastNameCheck.valid ? 'is-valid' : ''
                        }`}
                      >
                        <input
                          id={`${uid}-last`}
                          type="text"
                          autoComplete="family-name"
                          placeholder="Matlotia"
                          value={lastName}
                          onChange={(e) => {
                            setLastName(e.target.value);
                            setSubmitError('');
                          }}
                          onFocus={() => setFocusedField('last')}
                          onBlur={() => {
                            setFocusedField(null);
                            if (lastName) setTouched((p) => ({ ...p, lastName: true }));
                          }}
                          className="field-input"
                        />
                        {lastNameCheck.valid && (
                          <span className="input-check" aria-hidden="true">
                            <Check size={13} strokeWidth={2.5} />
                          </span>
                        )}
                      </div>
                      {showLastNameErr && <p className="field-status is-error">{lastNameCheck.message}</p>}
                    </div>
                  </div>

                  {/* Email with async availability check */}
                  <div className="field-group">
                    <label htmlFor={`${uid}-email`} className="field-label">
                      Email address
                    </label>
                    <div
                      className={`input-shell ${focusedField === 'email' ? 'is-focused' : ''} ${
                        showEmailErr ? 'is-error' : emailAvail.state === 'available' ? 'is-valid' : ''
                      }`}
                    >
                      <Mail size={16} className="input-icon" aria-hidden="true" />
                      <input
                        id={`${uid}-email`}
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setSubmitError('');
                        }}
                        onFocus={() => setFocusedField('email')}
                        onBlur={() => {
                          setFocusedField(null);
                          if (email) setTouched((p) => ({ ...p, email: true }));
                        }}
                        className="field-input has-icon"
                      />
                      {emailAvail.state === 'checking' ? (
                        <Loader2 size={15} className="input-spinner auth-spin" aria-hidden="true" />
                      ) : emailAvail.state === 'available' ? (
                        <span className="input-check" aria-hidden="true">
                          <Check size={13} strokeWidth={2.5} />
                        </span>
                      ) : null}
                    </div>
                    <p
                      className={`field-status ${
                        showEmailErr ? 'is-error' : emailAvail.state === 'available' ? 'is-available' : 'is-muted'
                      }`}
                    >
                      {showEmailErr
                        ? emailAvail.state === 'taken'
                          ? emailAvail.message
                          : emailFormatCheck.message || 'Enter a valid email address.'
                        : emailAvail.state !== 'idle'
                          ? emailAvail.message
                          : 'Enter your email address to check availability.'}
                    </p>
                  </div>

                  {/* Mobile with Country Code selector */}
                  <div className="field-group">
                    <label htmlFor={`${uid}-mobile`} className="field-label">
                      Mobile number
                    </label>
                    <div
                      className={`input-shell ${focusedField === 'mobile' ? 'is-focused' : ''} ${
                        showMobileErr ? 'is-error' : mobileAvail.state === 'available' ? 'is-valid' : ''
                      }`}
                    >
                      <div className="country-select-wrap">
                        <span className="country-select-display" aria-hidden="true">
                          <span>{countryCode}</span>
                          <ChevronDown size={13} className="select-chevron" />
                        </span>
                        <select
                          aria-label="Country code"
                          value={countryCode}
                          onChange={(e) => {
                            setCountryCode(e.target.value);
                            setMobile('');
                          }}
                          className="country-select-native"
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <span className="prefix-divider" aria-hidden="true" />
                      <input
                        id={`${uid}-mobile`}
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel-national"
                        placeholder={countryCode === '+91' ? '98765 43210' : '555 019 2834'}
                        value={mobile}
                        onChange={(e) => {
                          setMobile(formatPhoneDigits(e.target.value, countryCode));
                          setSubmitError('');
                        }}
                        onFocus={() => setFocusedField('mobile')}
                        onBlur={() => {
                          setFocusedField(null);
                          if (mobile) setTouched((p) => ({ ...p, mobile: true }));
                        }}
                        className="field-input"
                      />
                      {mobileAvail.state === 'checking' ? (
                        <Loader2 size={15} className="input-spinner auth-spin" aria-hidden="true" />
                      ) : mobileAvail.state === 'available' ? (
                        <span className="input-check" aria-hidden="true">
                          <Check size={13} strokeWidth={2.5} />
                        </span>
                      ) : null}
                    </div>
                    <p
                      className={`field-status ${
                        showMobileErr ? 'is-error' : mobileAvail.state === 'available' ? 'is-available' : 'is-muted'
                      }`}
                    >
                      {showMobileErr
                        ? mobileAvail.state === 'taken'
                          ? mobileAvail.message
                          : mobileFormatCheck.message || 'Enter a valid mobile number.'
                        : mobileAvail.state !== 'idle'
                          ? mobileAvail.message
                          : 'Enter your mobile number to check availability.'}
                    </p>
                  </div>

                  <p className="verification-note">
                    We&apos;ll email you a six-digit code. You&apos;ll finish activating your node after
                    verification.
                  </p>

                  <TurnstileSlot
                    status={turnstileStatus}
                    onVerify={handleTurnstileVerify}
                    onPreviewToggle={handlePreviewTurnstileToggle}
                  />

                  {submitError && (
                    <div className="inline-banner is-error" role="alert">
                      <AlertCircle size={15} aria-hidden="true" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <button type="submit" className="btn-submit" disabled={phase === 'submitting'}>
                    {phase === 'submitting' ? (
                      <>
                        <Loader2 size={17} className="auth-spin" aria-hidden="true" />
                        <span>SENDING CODE...</span>
                      </>
                    ) : (
                      <>
                        <span>SEND VERIFICATION CODE</span>
                        <ArrowUpRight size={17} strokeWidth={2.2} aria-hidden="true" />
                      </>
                    )}
                  </button>

                  <p className="switch-row">
                    Already have an account?{' '}
                    <button type="button" className="switch-link" onClick={() => switchMode('login')}>
                      <span>Sign in</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </p>
                </form>
              )}
            </div>

            {/* Card Footer */}
            <footer className="card-footer">
              <span>© 2026 NOID®. ALL RIGHTS RESERVED.</span>
              <span className="footer-tagline">IDENTITY BEYOND REALITY</span>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}
