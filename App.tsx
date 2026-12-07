import React, { useState, useEffect, useCallback } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Overview } from './pages/Overview';
import { Playground } from './pages/Playground';
import { Training } from './pages/Training';
import { Evaluation } from './pages/Evaluation';
import { ErrorMitigation } from './pages/ErrorMitigation';
import { Research } from './pages/Research';
import { DocInsight } from './pages/DocInsight';
import { Experiments } from './pages/Experiments';
import { ModelHub } from './pages/ModelHub';
import { Landing } from './pages/Landing';
import { Auth } from './pages/Auth';
import { Profile } from './pages/Profile';
import { Learn } from './pages/Learn';
import { Datasets } from './pages/Datasets';
import { Sweep } from './pages/Sweep';
import { MockOAuth } from './pages/MockOAuth';
import { Billing } from './pages/Billing';
import { AdminBroadcast } from './pages/AdminBroadcast';
import { UserGuide } from './pages/UserGuide';
import { PageView, Notification } from './types';
import { authService } from './services/auth';
import { ToastContainer } from './components/UI';
import { CommandPalette } from './components/CommandPalette';
import { AICopilot } from './components/AICopilot';

export const PAGE_TO_PATH: Record<PageView, string> = {
  [PageView.LANDING]: '/',
  [PageView.AUTH]: '/login',
  [PageView.OVERVIEW]: '/overview',
  [PageView.LEARN]: '/learn',
  [PageView.PLAYGROUND]: '/playground',
  [PageView.TRAINING]: '/training',
  [PageView.EVALUATION]: '/evaluation',
  [PageView.MITIGATION]: '/mitigation',
  [PageView.RESEARCH]: '/research',
  [PageView.DOC_INSIGHT]: '/doc-insight',
  [PageView.EXPERIMENTS]: '/experiments',
  [PageView.MODEL_HUB]: '/model-hub',
  [PageView.DATASETS]: '/datasets',
  [PageView.SWEEP]: '/sweep',
  [PageView.BILLING]: '/billing',
  [PageView.ADMIN]: '/admin',
  [PageView.USER_GUIDE]: '/user-guide',
  [PageView.PROFILE]: '/profile',
};

const pathToPageView = (pathname: string): PageView => {
  if (pathname.startsWith('/learn')) return PageView.LEARN;
  const matched = (Object.entries(PAGE_TO_PATH) as [PageView, string][]).find(
    ([, path]) => path === pathname
  );
  return matched ? matched[0] : PageView.OVERVIEW;
};

const AuthCallbackHandler: React.FC<{
  onSuccess: () => void;
  onError: (msg: string) => void;
}> = ({ onSuccess, onError }) => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const run = async () => {
      const params = new URLSearchParams(location.search);
      const error = params.get('error');
      const token = params.get('token');

      if (error) {
        onError(`Authentication failed: ${error.replace(/_/g, ' ')}`);
        navigate('/login', { replace: true });
        return;
      }

      if (token) {
        const user = await authService.fetchCurrentUser(token);
        if (user) {
          onSuccess();
          return;
        }
        onError('Unable to verify session token with server.');
      }

      navigate('/login', { replace: true });
    };
    void run();
  }, [location.search, navigate, onSuccess, onError]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 font-semibold">
      Completing sign-in...
    </div>
  );
};

const App: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => !!authService.getCurrentUser());
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [mockOAuthProvider, setMockOAuthProvider] = useState<'Google' | 'GitHub' | null>(null);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return (
        localStorage.theme === 'dark' ||
        (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
      );
    }
    return false;
  });

  const toggleTheme = () => setIsDarkMode((prev) => !prev);

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const notify = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = Date.now().toString();
    setNotifications((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 4000);
  }, []);

  useEffect(() => {
    (window as any).notify = notify;
  }, [notify]);

  useEffect(() => {
    authService.clearLegacyAuthData();
    setIsAuthenticated(!!authService.getCurrentUser());
  }, [location.pathname]);

  useEffect(() => {
    const syncSession = async () => {
      const user = await authService.fetchCurrentUser();
      if (user) {
        setIsAuthenticated(true);
        window.dispatchEvent(new CustomEvent('qoreProgressUpdated'));
      } else {
        setIsAuthenticated(false);
      }
    };
    void syncSession();
  }, []);

  const handleNavigate = useCallback(
    (page: PageView) => {
      navigate(PAGE_TO_PATH[page] || '/overview');
    },
    [navigate]
  );

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    const user = authService.getCurrentUser();
    const redirectTo = (location.state as { from?: string } | null)?.from;

    if (user?.role === 'admin') {
      navigate('/admin', { replace: true });
      notify('success', 'Welcome back, Administrator.');
    } else {
      navigate(redirectTo && redirectTo !== '/login' ? redirectTo : '/overview', { replace: true });
      notify('success', 'Welcome back to Qore!');
    }
  };

  const handleLogout = () => {
    authService.logout();
    setIsAuthenticated(false);
    navigate('/', { replace: true });
    notify('info', 'Logged out successfully');
  };

  const handleMockOAuthSuccess = (provider: 'Google' | 'GitHub') => {
    authService.loginWithProvider(provider, 'student');
    setMockOAuthProvider(null);
    handleLoginSuccess();
  };

  const currentPage = pathToPageView(location.pathname);
  const currentUser = authService.getCurrentUser();

  if (mockOAuthProvider) {
    return (
      <MockOAuth
        provider={mockOAuthProvider}
        onLogin={() => handleMockOAuthSuccess(mockOAuthProvider)}
        onCancel={() => setMockOAuthProvider(null)}
      />
    );
  }

  return (
    <>
      <Routes>
        <Route
          path="/auth/callback"
          element={
            <AuthCallbackHandler
              onSuccess={handleLoginSuccess}
              onError={(msg) => notify('error', msg)}
            />
          }
        />

        {!isAuthenticated ? (
          <>
            <Route
              path="/"
              element={
                <Landing
                  onEnter={() => navigate('/login')}
                  isDarkMode={isDarkMode}
                  toggleTheme={toggleTheme}
                />
              }
            />
            <Route
              path="/login"
              element={<Auth onLoginSuccess={handleLoginSuccess} onSocialLogin={setMockOAuthProvider} />}
            />
            <Route
              path="*"
              element={<Navigate to="/login" state={{ from: location.pathname }} replace />}
            />
          </>
        ) : (
          <Route
            path="*"
            element={
              <>
                <Layout
                  currentPage={currentPage}
                  onNavigate={handleNavigate}
                  isDarkMode={isDarkMode}
                  toggleTheme={toggleTheme}
                  onLogout={handleLogout}
                  onOpenCommandPalette={() => setIsPaletteOpen(true)}
                >
                  <Routes>
                    <Route path="/" element={<Navigate to="/overview" replace />} />
                    <Route path="/login" element={<Navigate to="/overview" replace />} />
                    <Route path="/overview" element={<Overview onNavigate={handleNavigate} />} />
                    <Route path="/learn" element={<Learn onNavigate={handleNavigate} />} />
                    <Route path="/learn/:moduleId" element={<Learn onNavigate={handleNavigate} />} />
                    <Route path="/model-hub" element={<ModelHub onNavigate={handleNavigate} />} />
                    <Route path="/playground" element={<Playground />} />
                    <Route path="/training" element={<Training onNavigate={handleNavigate} />} />
                    <Route path="/evaluation" element={<Evaluation />} />
                    <Route path="/mitigation" element={<ErrorMitigation />} />
                    <Route path="/research" element={<Research />} />
                    <Route path="/doc-insight" element={<DocInsight />} />
                    <Route path="/experiments" element={<Experiments />} />
                    <Route path="/datasets" element={<Datasets />} />
                    <Route path="/sweep" element={<Sweep />} />
                    <Route path="/billing" element={<Billing />} />
                    <Route path="/user-guide" element={<UserGuide />} />
                    <Route
                      path="/admin"
                      element={
                        currentUser?.role === 'admin' ? (
                          <AdminBroadcast />
                        ) : (
                          <Navigate to="/overview" replace />
                        )
                      }
                    />
                    <Route
                      path="/profile"
                      element={<Profile onLogout={handleLogout} onNavigate={handleNavigate} />}
                    />
                    <Route path="*" element={<Navigate to="/overview" replace />} />
                  </Routes>
                </Layout>

                <CommandPalette
                  isOpen={isPaletteOpen}
                  onClose={() => setIsPaletteOpen(false)}
                  onNavigate={handleNavigate}
                  toggleTheme={toggleTheme}
                  isDarkMode={isDarkMode}
                  onLogout={handleLogout}
                  userRole={currentUser?.role}
                />
                <AICopilot currentPage={currentPage} />
              </>
            }
          />
        )}
      </Routes>

      <ToastContainer
        notifications={notifications}
        removeNotification={(id) => setNotifications((prev) => prev.filter((n) => n.id !== id))}
      />
    </>
  );
};

export default App;
