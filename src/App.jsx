import { useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import { ToastProvider } from './context/ToastContext';
import Auth from './components/Auth/Auth';
import LockScreen from './components/Auth/LockScreen';
import Layout from './components/Layout/Layout';
import Modal from './components/UI/Modal';
import TransactionForm from './components/Transactions/TransactionForm';
import Loader from './components/UI/Loader';
import './styles/global.css';

const Dashboard    = lazy(() => import('./components/Dashboard/Dashboard'));
const Transactions = lazy(() => import('./components/Transactions/Transactions'));
const Reports      = lazy(() => import('./components/Reports/Reports'));
const Debts        = lazy(() => import('./components/Debts/Debts'));
const Wallets      = lazy(() => import('./components/Wallets/Wallets'));
const WalletDetail = lazy(() => import('./components/Wallets/WalletDetail'));
const Calendar     = lazy(() => import('./components/Calendar/Calendar'));
const Categories   = lazy(() => import('./components/Categories/Categories'));
const Settings     = lazy(() => import('./components/Settings/Settings'));

function DataLoadingGuard({ children }) {
  const { dataLoading } = useData();
  if (dataLoading) return <Loader text="Loading your vault..." />;
  return children;
}

function AuthGate() {
  const { user } = useAuth();
  const location = useLocation();
  if (user) {
    const from = location.state?.from?.pathname || '/';
    return <Navigate to={from} replace />;
  }
  return <Auth />;
}

function RequireAuth({ showAddForm, onCloseAddForm }) {
  const { user, locked } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/authenticate" state={{ from: location }} replace />;
  }
  if (locked) return <LockScreen />;

  return (
    <DataProvider>
      <DataLoadingGuard>
        <Outlet />
        <Modal
          isOpen={showAddForm}
          onClose={onCloseAddForm}
          title="Add Transaction"
        >
          <TransactionForm onClose={onCloseAddForm} />
        </Modal>
      </DataLoadingGuard>
    </DataProvider>
  );
}

function AppRoutes() {
  const { loading } = useAuth();
  const [showAddForm, setShowAddForm] = useState(false);

  if (loading) {
    return <Loader fullScreen size="lg" text="Initializing" />;
  }

  return (
    <BrowserRouter>
      <Suspense fallback={<Loader text="Loading..." />}>
        <Routes>
          <Route path="/authenticate" element={<AuthGate />} />
          <Route
            element={
              <RequireAuth
                showAddForm={showAddForm}
                onCloseAddForm={() => setShowAddForm(false)}
              />
            }
          >
            <Route element={<Layout onAddTransaction={() => setShowAddForm(true)} />}>
              <Route path="/" element={<Dashboard />} />
              <Route
                path="/transactions"
                element={
                  <Transactions
                    showForm={showAddForm}
                    onCloseForm={() => setShowAddForm(false)}
                  />
                }
              />
              <Route path="/wallets" element={<Wallets />} />
              <Route path="/wallets/:id" element={<WalletDetail />} />
              <Route path="/calendar" element={<Calendar />} />
              <Route path="/category-stats" element={<Categories />} />
              <Route path="/debts" element={<Debts />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </AuthProvider>
  );
}
