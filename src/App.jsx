import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Builder from './pages/Builder.jsx';
import Responses from './pages/Responses.jsx';
import PublicSurvey from './pages/PublicSurvey.jsx';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="center muted">Loading... (server may be waking up)</div>;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <>
      <header className="nav">
        <Link to="/" className="brand">📋 SurveyBuilder</Link>
        <NavUser />
      </header>
      <main className="container">{children}</main>
    </>
  );
}

function NavUser() {
  const { user, logout } = useAuth();
  return (
    <div className="row gap">
      <span className="muted">{user.name}</span>
      <button className="btn ghost" onClick={logout}>Logout</button>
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
      <Route path="/surveys/new" element={<Protected><Builder /></Protected>} />
      <Route path="/surveys/:id/edit" element={<Protected><Builder /></Protected>} />
      <Route path="/surveys/:id/responses" element={<Protected><Responses /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
