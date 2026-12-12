import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import Icon from './Icon.jsx';
import { useMode } from '../mode.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: 'home', end: true },
  { to: '/surveys', label: 'My Surveys', icon: 'list', qIcon: 'help' },
  { to: '/analytics', label: 'Analytics', icon: 'chart' },
  { to: '/templates', label: 'Templates', icon: 'grid' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
];

const TOP = ['/', '/surveys', '/analytics', '/templates', '/settings'];

const BUILDER_RE = /^\/surveys\/(new|[^/]+\/edit)$/;

export default function AppLayout() {
  const { user, loading, logout } = useAuth();
  const { mode, setMode, tr } = useMode();
  const { pathname } = useLocation();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [localQ, setLocalQ] = useState('');
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('sideCollapsed') === '1'; } catch { return false; }
  });
  const [tablet, setTablet] = useState(() => window.matchMedia('(max-width: 960px)').matches);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 960px)');
    const h = (e) => setTablet(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);

  if (loading)
    return (
      <div className="splash">
        <Icon name="loader" size={28} spin />
        <span>Loading. The server may be waking up.</span>
      </div>
    );
  if (!user) return <Navigate to="/login" replace />;

  const onSurveys = pathname === '/surveys';
  const q = onSurveys ? params.get('q') || '' : localQ;
  const initial = (user.name || '?').trim().charAt(0).toUpperCase();
  const narrow = BUILDER_RE.test(pathname);
  const visible = tablet ? open : !collapsed; // is the sidebar showing right now?

  function toggleSidebar() {
    if (tablet) return setOpen((o) => !o);
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem('sideCollapsed', next ? '1' : '0'); } catch { /* ignore */ }
  }

  function switchMode(m) {
    if (m === mode) return;
    setMode(m);
    if (!TOP.includes(pathname)) nav('/surveys');
  }

  function onSearch(value) {
    if (onSurveys) {
      setParams(value ? { q: value } : {}, { replace: true });
    } else if (value) {
      nav(`/surveys?q=${encodeURIComponent(value)}`);
    } else {
      setLocalQ('');
    }
  }

  return (
    <div className={`app ${visible ? '' : 'side-hidden'}`}>
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Link to="/" className="brand side-brand">
          <span className="brand-mark"><Icon name="clipboard" size={18} /></span>
          {tr('Survey Builder')}
        </Link>

        <div className="mode-switch" role="tablist" aria-label="Type">
          {[['survey', 'Survey'], ['question', 'Question']].map(([m, label]) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              className={mode === m ? 'active' : ''}
              onClick={() => switchMode(m)}
            >
              {label}
            </button>
          ))}
        </div>

        <nav className="side-nav" aria-label="Main">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
              <Icon name={mode === 'question' && item.qIcon ? item.qIcon : item.icon} size={20} />
              {tr(item.label)}
            </NavLink>
          ))}
        </nav>

        <div className="side-spacer" />

        <div className="side-user">
          <span className="avatar brand-avatar">{initial}</span>
          <div className="side-user-text">
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>
        </div>
        <button className="side-link side-logout" onClick={logout}>
          <Icon name="logout" size={20} />
          Log out
        </button>
      </aside>
      {open && <button className="backdrop" aria-label="Close menu" onClick={() => setOpen(false)} />}
      {visible && (
        <button className="side-toggle" onClick={toggleSidebar} aria-label="Close sidebar" title="Close sidebar">
          <Icon name="chevronLeft" size={18} />
        </button>
      )}

      <div className="main-col">
        <header className="topbar">
          <button className="menu-btn" onClick={toggleSidebar} aria-label="Open menu">
            <Icon name="menu" size={22} />
          </button>
          <label className="top-search">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder={tr('Search surveys')}
              value={q}
              onChange={(e) => onSearch(e.target.value)}
            />
          </label>
          <div className="top-user">
            <span className="avatar brand-avatar">{initial}</span>
            <span className="top-user-name">{user.name}</span>
          </div>
        </header>

        <main className="content">
          <div className={`page ${narrow ? 'narrow' : ''}`}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}