import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth.jsx';
import Icon from '../components/Icon.jsx';
import PasswordInput from '../components/PasswordInput.jsx';

const POINTS = [
  'Drag, drop questions in survey and examination forms',
  'Show or hide questions based on earlier answers',
  'Live charts and one-click CSV export',
];

export default function AuthPage({ mode }) {
  const isReg = mode === 'register';
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // Keep the email so the verify page survives a refresh
  function goVerify(email) {
    sessionStorage.setItem('pendingEmail', email);
    nav('/verify-email', { state: { email } });
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isReg) {
        const data = await api.post('/auth/register', form, { auth: false });
        goVerify(data?.email || form.email);
        return;
      }
      const data = await api.post('/auth/login', { email: form.email, password: form.password }, { auth: false });
      login(data.token, data.user);
      nav('/');
    } catch (err) {
      if (err.code === 'EMAIL_NOT_VERIFIED') {
        // Send a fresh code, then continue on the verify page
        await api.post('/auth/resend-code', { email: form.email }, { auth: false }).catch(() => {});
        goVerify(form.email);
        return;
      }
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
          Survey & Exam Builder
        </span>
        <div>
          <h2 className="auth-display">Ask better.<br />Get answers<br />that count.</h2>
          <ul className="auth-points">
            {POINTS.map((p) => (
              <li key={p}>
                <span className="tick"><Icon name="clipboard" size={14} /></span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="auth-foot">Share one public link. Respondents never need an account.</p>
      </aside>

      <main className="auth-main">
        <form className="auth-form" onSubmit={submit}>
          <span className="brand auth-mobile-brand">
            <span className="brand-mark"><Icon name="clipboard" size={18} /></span>
            Survey & Exam Builder
          </span>
          <div>
            <h1 className="h1">{isReg ? 'Create your account' : 'Welcome back'}</h1>
            <p className="lead">{isReg ? 'Start building your surveys and questions.' : 'Log in to manage your surveys and questions.'}</p>
          </div>
          {error && <div className="alert">{error}</div>}
          {isReg && (
            <label className="field">Name<input value={form.name} onChange={set('name')} required minLength={2} autoComplete="name" /></label>
          )}
          <label className="field">Email<input type="email" value={form.email} onChange={set('email')} required autoComplete="email" /></label>
          <label className="field">Password<PasswordInput value={form.password} onChange={set('password')} required minLength={6} autoComplete={isReg ? 'new-password' : 'current-password'} /></label>
          {!isReg && <p className="switch"><Link to="/forgot-password">Forgot password?</Link></p>}
          <button className="btn primary block" disabled={busy}>
            {busy ? <Icon name="loader" spin /> : null}
            {busy ? 'Please wait' : isReg ? 'Create account' : 'Log in'}
          </button>
          {!isReg && (
            <a
              className="btn demo block"
              href="https://player.cloudinary.com/embed/?cloud_name=zojdyo06&public_id=survey-and-question-builder-demo_x7p3vp"
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="play" size={16} />
              Watch Demo
            </a>
          )}
          <p className="switch">
            {isReg ? (
              <>Already have an account? <Link to="/login">Log in</Link></>
            ) : (
              <>New here? <Link to="/register">Create an account</Link></>
            )}
          </p>
        </form>
      </main>
    </div>
  );
}