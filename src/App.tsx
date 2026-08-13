import React, { useState, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';

// Public Pages
import { HomePage } from './pages/HomePage';
import { ContestantsPage } from './pages/ContestantsPage';
import { VotePage } from './pages/VotePage';
import { LoginPage } from './pages/LoginPage';
import { TermsPage } from './pages/TermsPage';
import { VotingSuccessPage } from './pages/VotingSuccessPage';

// Admin Pages
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminContestantsPage } from './pages/admin/AdminContestantsPage';
import { AdminVotesPage } from './pages/admin/AdminVotesPage';
import { AdminVotersPage } from './pages/admin/AdminVotersPage';
import { AdminTermsPage } from './pages/admin/AdminTermsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage';
import { AdminModeratorsPage } from './pages/admin/AdminModeratorsPage';
import { AdminTestSuitePage } from './pages/admin/AdminTestSuitePage';

function AppContent() {
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const [routeParams, setRouteParams] = useState<Record<string, any>>({});
  const { admin, loading: adminAuthLoading } = useAdminAuth();

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (path: string, params?: Record<string, any>) => {
    if (params) {
      setRouteParams(params);
    } else {
      setRouteParams({});
    }
    window.history.pushState({}, '', path);
    setCurrentPath(path);
    window.scrollTo(0, 0);
  };

  const isAdminRoute = currentPath.startsWith('/admin') || currentPath.startsWith('/organizer');

  if (isAdminRoute) {
    if (currentPath === '/admin/login' || currentPath === '/organizer' || currentPath === '/organizer/login') {
      if (admin) {
        return (
          <AdminLayout currentPath="/admin/dashboard" onNavigate={navigate}>
            <AdminDashboardPage />
          </AdminLayout>
        );
      }
      return <AdminLoginPage onNavigate={navigate} />;
    }

    // Guard for admin protected routes
    if (adminAuthLoading) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
          <div className="flex items-center gap-3 text-sm text-slate-400 font-mono">
            <div className="w-5 h-5 rounded-full border-2 border-blue-500 border-t-transparent animate-spin"></div>
            Authenticating Admin Session...
          </div>
        </div>
      );
    }

    if (!admin) {
      return <AdminLoginPage onNavigate={navigate} />;
    }

    let adminComponent = <AdminDashboardPage />;
    if (currentPath === '/admin/contestants') adminComponent = <AdminContestantsPage />;
    else if (currentPath === '/admin/votes') adminComponent = <AdminVotesPage />;
    else if (currentPath === '/admin/voters') adminComponent = <AdminVotersPage />;
    else if (currentPath === '/admin/terms') adminComponent = <AdminTermsPage />;
    else if (currentPath === '/admin/settings') adminComponent = <AdminSettingsPage />;
    else if (currentPath === '/admin/audit-logs') adminComponent = <AdminAuditLogsPage />;
    else if (currentPath === '/admin/moderators') adminComponent = <AdminModeratorsPage />;
    else if (currentPath === '/admin/test-runner') adminComponent = <AdminTestSuitePage />;

    return (
      <AdminLayout currentPath={currentPath} onNavigate={navigate}>
        {adminComponent}
      </AdminLayout>
    );
  }

  // Public Route rendering
  let publicComponent = <HomePage onNavigate={navigate} />;
  if (currentPath === '/contestants') {
    publicComponent = <ContestantsPage onNavigate={navigate} />;
  } else if (currentPath === '/vote') {
    publicComponent = (
      <VotePage
        preselectedContestantId={routeParams.contestantId}
        onNavigate={navigate}
      />
    );
  } else if (currentPath === '/login') {
    publicComponent = <LoginPage onNavigate={navigate} />;
  } else if (currentPath === '/terms') {
    publicComponent = <TermsPage />;
  } else if (currentPath === '/voting-success') {
    publicComponent = (
      <VotingSuccessPage
        referenceCode={routeParams.referenceCode}
        votedAt={routeParams.votedAt}
        contestantName={routeParams.contestantName}
        contestantNumber={routeParams.contestantNumber}
        onNavigate={navigate}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      <Header currentPath={currentPath} onNavigate={navigate} />
      <main className="flex-1">{publicComponent}</main>
      <Footer onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AdminAuthProvider>
        <AppContent />
      </AdminAuthProvider>
    </AuthProvider>
  );
}
