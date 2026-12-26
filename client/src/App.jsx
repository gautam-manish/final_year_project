import { Route, Routes } from 'react-router';
import { Loaded } from './components/Loaded.jsx';
import { useAuth } from './layout/auth.jsx';
import { ManagerLayout } from './layout/ManagerLayout.jsx';
import { MechanicLayout } from './layout/MechanicLayout.jsx';
import { CataloguePage } from './pages/CataloguePage.jsx';
import { CustomerPage } from './pages/CustomerPage.jsx';
import { CustomersPage } from './pages/CustomersPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { MechanicsPage } from './pages/MechanicsPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { PartPage } from './pages/PartPage.jsx';
import { PartsPage } from './pages/PartsPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';

// Each role has its own pages. The server checks the role again on every request.
export function App() {
  const { user, error, retry } = useAuth();

  if (user === undefined) return <Loaded from={{ data: null, error, reload: retry }} />;
  if (user === null) return <LoginPage />;
  return user.role === 'MANAGER' ? <ManagerPages /> : <MechanicPages />;
}

function ManagerPages() {
  return (
    <Routes>
      <Route element={<ManagerLayout />}>
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/customers/:id" element={<CustomerPage />} />
        <Route path="/parts" element={<PartsPage />} />
        <Route path="/parts/:id" element={<PartPage />} />
        <Route path="/catalogue" element={<CataloguePage />} />
        <Route path="/mechanics" element={<MechanicsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

function MechanicPages() {
  return (
    <Routes>
      <Route element={<MechanicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
