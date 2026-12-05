import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Icon from './components/Icon.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Builder from './pages/Builder.jsx';
import Responses from './pages/Responses.jsx';
import PublicSurvey from './pages/PublicSurvey.jsx';

function Protected({ children, narrow = false }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="splash">
        <Icon name="loader" size={28} spin />
        <span>Loading. The server may be waking up.</span>
      </div>
    );
  if (!user) return <Navigate to="/login" replace />;
  return (
    <>
      <header className="nav">
        <div className="container nav-inner">
          <Link to="/" className="brand">
            <span className="brand-mark"><Icon name="clipboard" size={18} /></span>
            Survey Builder
          </Link>
          <NavUser />
        </div>
      </header>
      <main className={`container main ${narrow ? 'narrow' : ''}`}>{children}</main>
    </>
  );
}

function NavUser() {
  const { user, logout } = useAuth();
  return (
    <div className="user-chip">
      <span className="avatar">{(user.name || '?').trim().charAt(0).toUpperCase()}</span>
      <span className="user-name">{user.name}</span>
      <button className="btn ghost sm" onClick={logout}>
        <Icon name="logout" size={16} />
        Log out
      </button>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/s/:slug" element={<PublicSurvey />} />
      <Route path="/" element={<Protected><Dashboard /></Protected>} />
      <Route path="/surveys/new" element={<Protected narrow><Builder /></Protected>} />
      <Route path="/surveys/:id/edit" element={<Protected narrow><Builder /></Protected>} />
      <Route path="/surveys/:id/responses" element={<Protected><Responses /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
