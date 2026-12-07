import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import MySurveys from './pages/MySurveys.jsx';
import Analytics from './pages/Analytics.jsx';
import Builder from './pages/Builder.jsx';
import Responses from './pages/Responses.jsx';
import PublicSurvey from './pages/PublicSurvey.jsx';
import Templates from './pages/Templates.jsx';
import TemplatePreview from './pages/TemplatePreview.jsx';
import VerifyEmail from './pages/VerifyEmail.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import Settings from './pages/Settings.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/s/:slug" element={<PublicSurvey />} />
      <Route path="/q/:slug" element={<PublicSurvey />} />
      <Route path="/templates/:id/preview" element={<TemplatePreview />} />

      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/surveys" element={<MySurveys />} />
        <Route path="/surveys/new" element={<Builder />} />
        <Route path="/surveys/:id/edit" element={<Builder />} />
        <Route path="/surveys/:id/responses" element={<Responses />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/templates" element={<Templates />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}