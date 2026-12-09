import { Navigate, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from './auth/auth';
import TopBar from './components/TopBar';
import { ThemeProvider } from './theme/theme';
import SignIn from './pages/SignIn';
import Dashboard from './pages/Dashboard';
import Pipeline from './pages/Pipeline';
import Deals from './pages/Deals';
import Contacts from './pages/Contacts';
import Organizations from './pages/Organizations';
import OrganizationPage from './pages/OrganizationPage';
import ContactPage from './pages/ContactPage';
import DealPage from './pages/DealPage';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="signin-page" aria-busy="true" aria-label="Loading">
        <div className="panel signin-card">
          <div className="skeleton" style={{ height: 28, width: 160, marginBottom: 16 }} />
          <div className="skeleton" style={{ height: 36, marginBottom: 12 }} />
          <div className="skeleton" style={{ height: 36, marginBottom: 16 }} />
          <div className="skeleton" style={{ height: 40 }} />
        </div>
      </main>
    );
  }

  if (!user) {
    return <SignIn />;
  }

  return (
    <>
      <TopBar />
      <main className="page">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/pipeline" element={<Pipeline />} />
          <Route path="/deals" element={<Deals />} />
          <Route path="/deals/:id" element={<DealPage />} />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/contacts/:id" element={<ContactPage />} />
          <Route path="/organizations" element={<Organizations />} />
          <Route path="/organizations/:id" element={<OrganizationPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ThemeProvider>
  );
}
