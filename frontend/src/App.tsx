import { Navigate, Route, Routes } from 'react-router';
import TopBar from './components/TopBar';
import { ThemeProvider } from './theme/theme';
import Dashboard from './pages/Dashboard';
import Pipeline from './pages/Pipeline';
import Deals from './pages/Deals';
import Contacts from './pages/Contacts';
import Organizations from './pages/Organizations';
import OrganizationPage from './pages/OrganizationPage';
import ContactPage from './pages/ContactPage';
import DealPage from './pages/DealPage';

export default function App() {
  return (
    <ThemeProvider>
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
    </ThemeProvider>
  );
}
