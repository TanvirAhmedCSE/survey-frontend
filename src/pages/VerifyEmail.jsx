import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth.jsx';
import Icon from '../components/Icon.jsx';

const COOLDOWN = 60; // seconds before the code can be resent

export default function VerifyEmail() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const { state } = useLocation();
  const email = state?.email || sessionStorage.getItem('pendingEmail') || '';

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [wait, setWait] = useState(COOLDOWN);

  // Resend countdown
  useEffect(() => {
    if (wait <= 0) return;
    const h = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(h);
  }, [wait]);

  if (user) return <Navigate to="/" replace />;
  if (!email) return <Navigate to="/register" replace />;

  async function submit(e) {
    e.preventDefault();
    if (code.length !== 6) return setError('Enter the 6 digit code');
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const data = await api.post('/auth/verify-email', { email, code }, { auth: false });
      sessionStorage.removeItem('pendingEmail');
      login(data.token, data.user);
      nav('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError('');
    setInfo('');
    setSending(true);
    try {
      await api.post('/auth/resend-code', { email }, { auth: false });
      setInfo('A new code has been sent.');
      setWait(COOLDOWN);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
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
          <h2 className="auth-display">One last step.</h2>
        </div>
        <p className="auth-foot">The code expires in 10 minutes. Check your spam folder if you do not see it.</p>
      </aside>

      <main className="auth-main">
        <form className="auth-form" onSubmit={submit}>
          <div>
            <h1 className="h1">Verify your email</h1>
            <p className="lead">We sent a 6 digit code to <strong>{email}</strong>.</p>
          </div>
          {error && <div className="alert">{error}</div>}
          {info && <div className="alert is-info">{info}</div>}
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
          <button className="btn primary block" disabled={busy || code.length !== 6}>
            {busy ? <Icon name="loader" spin /> : null}
            {busy ? 'Verifying' : 'Verify email'}
          </button>
          <p className="switch">
            Did not get a code?{' '}
            <button type="button" className="linkbtn" onClick={resend} disabled={wait > 0 || sending}>
              {wait > 0 ? `Resend in ${wait}s` : sending ? 'Sending' : 'Resend code'}
            </button>
          </p>
          <p className="switch"><Link to="/register">Use a different email</Link></p>
        </form>
      </main>
    </div>
  );
}