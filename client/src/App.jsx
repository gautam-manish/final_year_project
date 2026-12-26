import { Route, Routes } from 'react-router';
import { Loaded } from './components/Loaded.jsx';
import { useAuth } from './layout/auth.jsx';
import { ManagerLayout } from './layout/ManagerLayout.jsx';
import { MechanicLayout } from './layout/MechanicLayout.jsx';
import { BillPage } from './pages/BillPage.jsx';
import { BillsPage } from './pages/BillsPage.jsx';
import { CataloguePage } from './pages/CataloguePage.jsx';
import { ComparisonPage } from './pages/ComparisonPage.jsx';
import { CustomerPage } from './pages/CustomerPage.jsx';
import { CustomersPage } from './pages/CustomersPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { DecisionsPage } from './pages/DecisionsPage.jsx';
import { JobPage } from './pages/JobPage.jsx';
import { JobsPage } from './pages/JobsPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { MechanicsPage } from './pages/MechanicsPage.jsx';
import { MyWorkPage } from './pages/MyWorkPage.jsx';
import { NewJobPage } from './pages/NewJobPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { PartPage } from './pages/PartPage.jsx';
import { PartsPage } from './pages/PartsPage.jsx';
import { QueuePage } from './pages/QueuePage.jsx';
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
        <Route path="/" element={<QueuePage />} />
        <Route path="/decisions" element={<DecisionsPage />} />
        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/jobs/new" element={<NewJobPage />} />
        <Route path="/jobs/:id" element={<JobPage />} />
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/customers/:id" element={<CustomerPage />} />
        <Route path="/parts" element={<PartsPage />} />
        <Route path="/parts/:id" element={<PartPage />} />
        <Route path="/catalogue" element={<CataloguePage />} />
        <Route path="/mechanics" element={<MechanicsPage />} />
        <Route path="/bills" element={<BillsPage />} />
        <Route path="/bills/:id" element={<BillPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/comparison" element={<ComparisonPage />} />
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
        <Route path="/" element={<MyWorkPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
