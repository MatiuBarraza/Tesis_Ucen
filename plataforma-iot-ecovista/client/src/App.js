import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from './context/ToastContext';
import { ConfirmProvider } from './context/ConfirmContext';
import { ThemeProvider } from './context/ThemeContext';
import { RealtimeProvider } from './context/RealtimeContext';
import ErrorBoundary from './components/ui/ErrorBoundary';
import DashboardSkeleton from './components/ui/DashboardSkeleton';
import Toast from './components/ui/Toast';
import ConfirmDialog from './components/ui/ConfirmDialog';
import { useAuth } from './hooks/useAuth';
import ProtectedLayout from './layouts/ProtectedLayout';
import { appRouteChildren } from './routes/appRoutes';
import './components/analytics/GrafanaPanel.css';

const Login = React.lazy(() => import('./Login'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AppRoutes() {
  const { isAuthenticated, user, handleLogin, handleLogout, refreshUser } = useAuth();

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/reset-password" element={<Login onLogin={handleLogin} />} />
        <Route path="*" element={<Login onLogin={handleLogin} />} />
      </Routes>
    );
  }

  return (
    <RealtimeProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/panel" replace />} />
        <Route
          element={
            <ProtectedLayout user={user} onLogout={handleLogout} refreshUser={refreshUser} />
          }
        >
          {appRouteChildren.map((route) => (
            <Route key={route.path || 'index'} {...route} />
          ))}
        </Route>
        <Route path="*" element={<Navigate to="/panel" replace />} />
      </Routes>
    </RealtimeProvider>
  );
}

function App() {
  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <ConfirmProvider>
            <ThemeProvider>
              <ErrorBoundary>
                <Toast />
                <ConfirmDialog />
                <Suspense fallback={<DashboardSkeleton />}>
                  <AppRoutes />
                </Suspense>
              </ErrorBoundary>
            </ThemeProvider>
          </ConfirmProvider>
        </ToastProvider>
      </QueryClientProvider>
    </BrowserRouter>
  );
}

export default App;
