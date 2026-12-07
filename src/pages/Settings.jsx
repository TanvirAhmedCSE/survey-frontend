import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth.jsx';
import Icon from '../components/Icon.jsx';

export default function Settings() {
  const { user, updateUser } = useAuth();

  // Profile
  const [name, setName] = useState(user.name || '');
  const [pMsg, setPMsg] = useState({ type: '', text: '' });
  const [pBusy, setPBusy] = useState(false);

  // Password
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [wMsg, setWMsg] = useState({ type: '', text: '' });
  const [wBusy, setWBusy] = useState(false);

  const nameChanged = name.trim() !== (user.name || '');

  async function saveProfile(e) {
    e.preventDefault();
    setPMsg({ type: '', text: '' });
    if (name.trim().length < 2) return setPMsg({ type: 'error', text: 'Name must be at least 2 characters' });
    setPBusy(true);
    try {
      const u = await api.patch('/auth/profile', { name: name.trim() });
      updateUser(u);
      setName(u.name);
      setPMsg({ type: 'ok', text: 'Name updated.' });
    } catch (err) {
      setPMsg({ type: 'error', text: err.message });
    } finally {
      setPBusy(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setWMsg({ type: '', text: '' });
    if (pw.next.length < 6) return setWMsg({ type: 'error', text: 'New password must be at least 6 characters' });
    if (pw.next !== pw.confirm) return setWMsg({ type: 'error', text: 'New passwords do not match' });
    setWBusy(true);
    try {
      await api.patch('/auth/password', { currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: '', next: '', confirm: '' });
      setWMsg({ type: 'ok', text: 'Password changed.' });
    } catch (err) {
      setWMsg({ type: 'error', text: err.message });
    } finally {
      setWBusy(false);
    }
  }

  const setP = (k) => (e) => setPw({ ...pw, [k]: e.target.value });
  const box = (m) => m.text && <div className={`alert ${m.type === 'ok' ? 'is-info' : ''}`}>{m.text}</div>;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Settings</h1>
          <p className="lead">Manage your name and password.</p>
        </div>
      </div>

      <form className="panel stack" onSubmit={saveProfile}>
        <div className="panel-title">Profile</div>
        {box(pMsg)}
        <label className="field">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} autoComplete="name" />
        </label>
        <label className="field">
          Email
          <input value={user.email} disabled />
        </label>
        <div>
          <button className="btn primary" disabled={pBusy || !nameChanged}>
            {pBusy ? <Icon name="loader" size={16} spin /> : null}
            Save changes
          </button>
        </div>
      </form>

      <form className="panel stack" onSubmit={savePassword}>
        <div className="panel-title">Change password</div>
        {box(wMsg)}
        <label className="field">
          Current password
          <input type="password" value={pw.current} onChange={setP('current')} required autoComplete="current-password" />
        </label>
        <label className="field">
          New password
          <input type="password" value={pw.next} onChange={setP('next')} required minLength={6} maxLength={72} autoComplete="new-password" />
        </label>
        <label className="field">
          Confirm new password
          <input type="password" value={pw.confirm} onChange={setP('confirm')} required minLength={6} maxLength={72} autoComplete="new-password" />
        </label>
        <div className="row gap wrap">
          <button className="btn primary" disabled={wBusy || !pw.current || !pw.next || !pw.confirm}>
            {wBusy ? <Icon name="loader" size={16} spin /> : null}
            Change password
          </button>
          <Link className="linkbtn" to="/forgot-password">Forgot your current password?</Link>
        </div>
      </form>
    </>
  );
}