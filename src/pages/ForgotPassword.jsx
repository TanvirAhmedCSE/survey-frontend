import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth.jsx';
import Icon from '../components/Icon.jsx';
import PasswordInput from '../components/PasswordInput.jsx';

const COOLDOWN = 60; // seconds before the code can be resent

export default function ForgotPassword() {
  const { user } = useAuth();
  const [step, setStep] = useState('email'); // email -> reset -> done
  const [email, setEmail] = useState(user?.email || '');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const h = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(h);
  }, [wait]);

  async function sendCode(e) {
    e?.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await api.post('/auth/forgot-password', { email }, { auth: false });
      setStep('reset');
      setInfo('If this email has an account, a 6 digit code has been sent.');
      setWait(COOLDOWN);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function reset(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    if (code.length !== 6) return setError('Enter the 6 digit code');
    if (pw.length < 6) return setError('Password must be at least 6 characters');
    if (pw !== confirm) return setError('Passwords do not match');
    setBusy(true);
    try {
      await api.post('/auth/reset-password', { email, code, newPassword: pw }, { auth: false });
      setStep('done');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <span className="brand">
          <span className="brand-mark"><Icon name="clipboard" size={18} /></span>
          Survey & Question Builder
        </span>
        <div>
          <h2 className="auth-display">Locked out?<br />No problem.</h2>
        </div>
        <p className="auth-foot">The code expires in 10 minutes. Check your spam folder if you do not see it.</p>
      </aside>

      <main className="auth-main">
        {step === 'done' ? (
          <div className="auth-form">
            <div>
              <h1 className="h1">Password updated</h1>
              <p className="lead">{user ? 'Your password has been changed.' : 'You can now log in with your new password.'}</p>
            </div>
            <Link to={user ? '/settings' : '/login'} className="btn primary block">{user ? 'Back to settings' : 'Go to log in'}</Link>
          </div>
        ) : (
          <form className="auth-form" onSubmit={step === 'email' ? sendCode : reset}>
            <div>
              <h1 className="h1">Reset your password</h1>
              <p className="lead">
                {step === 'email'
                  ? 'Enter your email and we will send you a code.'
                  : <>Enter the code sent to <strong>{email}</strong> and choose a new password.</>}
              </p>
            </div>
            {error && <div className="alert">{error}</div>}
            {info && <div className="alert is-info">{info}</div>}

            {step === 'email' ? (
              <>
                <label className="field">
                  Email
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" autoFocus={!user} readOnly={!!user} />
                </label>
                <button className="btn primary block" disabled={busy}>
                  {busy ? <Icon name="loader" spin /> : null}
                  {busy ? 'Sending' : 'Send code'}
                </button>
              </>
            ) : (
              <>
                <label className="field">
                  Verification code
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="000000"
                    maxLength={6}
                    required
                    autoFocus
                    style={{ fontSize: '1.4rem', letterSpacing: '.5em', textAlign: 'center', fontWeight: 700 }}
                  />
                </label>
                <label className="field">
                  New password
                  <PasswordInput value={pw} onChange={(e) => setPw(e.target.value)} required minLength={6} maxLength={72} autoComplete="new-password" />
                </label>
                <label className="field">
                  Confirm new password
                  <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={6} maxLength={72} autoComplete="new-password" />
                </label>
                <button className="btn primary block" disabled={busy || code.length !== 6}>
                  {busy ? <Icon name="loader" spin /> : null}
                  {busy ? 'Saving' : 'Reset password'}
                </button>
                <p className="switch">
                  Did not get a code?{' '}
                  <button type="button" className="linkbtn" onClick={sendCode} disabled={wait > 0 || busy}>
                    {wait > 0 ? `Resend in ${wait}s` : 'Resend code'}
                  </button>
                </p>
              </>
            )}
            <p className="switch">
              {user ? <Link to="/settings">Back to settings</Link> : <Link to="/login">Back to log in</Link>}
            </p>
          </form>
        )}
      </main>
    </div>
  );
}