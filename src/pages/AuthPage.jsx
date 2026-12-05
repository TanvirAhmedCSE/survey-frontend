import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth.jsx';

export default function AuthPage({ mode }) {
  const isReg = mode === 'register';
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = isReg ? form : { email: form.email, password: form.password };
      const data = await api.post(isReg ? '/auth/register' : '/auth/login', body, { auth: false });
      login(data.token, data.user);
      nav('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <form className="card auth" onSubmit={submit}>
        <h1>{isReg ? 'Create account' : 'Welcome back'}</h1>
        {error && <div className="alert">{error}</div>}
        {isReg && (
          <label>Name<input value={form.name} onChange={set('name')} required minLength={2} /></label>
        )}
        <label>Email<input type="email" value={form.email} onChange={set('email')} required /></label>
        <label>Password<input type="password" value={form.password} onChange={set('password')} required minLength={6} /></label>
        <button className="btn primary" disabled={busy}>
          {busy ? 'Please wait...' : isReg ? 'Register' : 'Login'}
        </button>
        <p className="muted center">
          {isReg ? (
            <>Already have an account? <Link to="/login">Login</Link></>
          ) : (
            <>No account? <Link to="/register">Register</Link></>
          )}
        </p>
      </form>
    </div>
  );
}
