import React, { useEffect, useState } from 'react';
import { Button, Input } from '../components/UI';
import { authService } from '../services/auth';
import { getApiUrl } from '../services/backendClient';
import { ArrowRight, GraduationCap, Microscope, CheckCircle2, Sparkles, RefreshCw, AlertTriangle } from 'lucide-react';
import { QoreLogo } from '../components/QoreLogo';

interface AuthProps {
  onLoginSuccess: () => void;
  onSocialLogin?: (provider: 'Google' | 'GitHub') => void;
}

export const Auth: React.FC<AuthProps> = ({ onLoginSuccess, onSocialLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'student' | 'researcher'>('student');
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  const checkBackend = async () => {
    setBackendStatus('checking');
    try {
      const res = await fetch(getApiUrl('/api/health'));
      if (!res.ok) {
        setBackendStatus('offline');
        return;
      }
      const data = await res.json();
      setBackendStatus(data?.status === 'healthy' ? 'online' : 'offline');
    } catch {
      setBackendStatus('offline');
    }
  };

  useEffect(() => {
    authService.clearLegacyAuthData();
    void checkBackend();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');

    if (!email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isLogin && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      let result;
      if (isLogin) {
        result = await authService.login(email, password);
      } else {
        if (!name.trim()) {
          setError('Full name is required for registration.');
          setLoading(false);
          return;
        }
        result = await authService.register(email, password, name.trim(), role);
      }

      if (result.success) {
        onLoginSuccess();
      } else {
        setError(result.message || 'Authentication failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLoginClick = async (provider: 'Google' | 'GitHub') => {
    setError('');
    setInfoMsg('');
    try {
      const resp = await fetch(getApiUrl('/api/status'));
      if (resp.ok) {
        const info = await resp.json();
        const isConfigured = provider === 'Google' ? info?.oauth?.google : info?.oauth?.github;
        if (isConfigured) {
          window.location.href = getApiUrl(`/auth/${provider.toLowerCase()}`);
          return;
        }
        setError(
          `${provider} OAuth is not configured on the backend yet. Please sign in or sign up with Email & Password.`
        );
        return;
      }
    } catch {
      if (onSocialLogin && backendStatus === 'offline') {
        onSocialLogin(provider);
        return;
      }
    }
    setError(`${provider} OAuth is unavailable right now.`);
  };

  const switchMode = () => {
    setIsLogin((prev) => !prev);
    setError('');
    setInfoMsg('');
    setPassword('');
  };

  return (
    <div className="min-h-screen w-full flex bg-white dark:bg-slate-950 font-sans selection:bg-violet-100 selection:text-violet-900">
      {/* LEFT SIDE: BRAND & VALUE PROP */}
      <div className="hidden lg:flex w-1/2 bg-slate-900 relative overflow-hidden flex-col justify-between p-12 text-white">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-violet-600/30 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-3xl translate-y-1/3 -translate-x-1/4" />

        <div className="relative z-10">
          <QoreLogo theme="dark" size="md" />
        </div>

        <div className="relative z-10 max-w-lg">
          <h1 className="text-5xl font-extrabold tracking-tight leading-tight mb-6">
            Accelerate your <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-emerald-400">
              Quantum Leap.
            </span>
          </h1>
          <p className="text-lg text-slate-400 leading-relaxed mb-8">
            Join researchers and learners in an interactive workspace for Variational Quantum Classifiers, circuit simulation, and Hybrid ML.
          </p>

          <div className="bg-white/5 backdrop-blur-md border border-white/10 p-6 rounded-2xl">
            <div className="flex gap-1 mb-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Sparkles key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />
              ))}
            </div>
            <p className="text-slate-200 italic mb-4">
              &ldquo;Interactive statevector circuits paired with real datasets make variational quantum algorithms click immediately.&rdquo;
            </p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center font-bold text-sm">
                PK
              </div>
              <div>
                <p className="font-bold text-white text-sm">Prajan Krish</p>
                <p className="text-xs text-slate-400">Platform Architect</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-500 font-medium">
          &copy; 2026 Qore Quantum Platform. Built for the NISQ Era.
        </div>
      </div>

      {/* RIGHT SIDE: AUTHENTICATION FORM */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 relative bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <div className="w-full max-w-md space-y-6">
          <div className="flex justify-center lg:hidden">
            <QoreLogo size="sm" />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                {isLogin ? 'Welcome back' : 'Create your account'}
              </h2>
              <p className="text-slate-500 dark:text-slate-400 mt-1.5 text-sm font-medium">
                {isLogin
                  ? 'Sign in with your registered Qore credentials.'
                  : 'Choose your role and initialize your workspace.'}
              </p>
            </div>
          </div>

          {/* Live Backend Connection Indicator */}
          <div
            className={`flex items-center justify-between px-3.5 py-2 rounded-xl border text-xs font-semibold ${
              backendStatus === 'online'
                ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : backendStatus === 'offline'
                ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500'
            }`}
          >
            <span className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  backendStatus === 'online'
                    ? 'bg-emerald-500'
                    : backendStatus === 'offline'
                    ? 'bg-amber-500 animate-pulse'
                    : 'bg-slate-400 animate-pulse'
                }`}
              />
              {backendStatus === 'online'
                ? 'Auth Server Connected (SQLite)'
                : backendStatus === 'offline'
                ? 'Backend Offline (Start FastAPI on port 8000)'
                : 'Checking auth server...'}
            </span>
            {backendStatus !== 'online' && (
              <button
                type="button"
                onClick={checkBackend}
                className="inline-flex items-center gap-1 underline hover:no-underline"
              >
                <RefreshCw className="w-3 h-3" /> Retry
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-4 animate-fade-in">
                <Input
                  label="Full Name"
                  placeholder="e.g. Richard Feynman"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required={!isLogin}
                />

                <div className="space-y-2">
                  <label className="block text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                    Identify your workspace role
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      className={`relative p-3.5 rounded-2xl border-2 text-left transition-all duration-200 flex flex-col justify-between h-28 ${
                        role === 'student'
                          ? 'border-violet-600 bg-violet-50/60 dark:bg-violet-900/20 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                      onClick={() => setRole('student')}
                    >
                      {role === 'student' && (
                        <div className="absolute top-2.5 right-2.5">
                          <CheckCircle2 className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                        </div>
                      )}
                      <div
                        className={`p-2 w-fit rounded-xl ${
                          role === 'student'
                            ? 'bg-violet-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        <GraduationCap size={18} />
                      </div>
                      <div>
                        <p className="font-bold text-sm text-slate-900 dark:text-white">Student</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                          Guided courses & labs
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      className={`relative p-3.5 rounded-2xl border-2 text-left transition-all duration-200 flex flex-col justify-between h-28 ${
                        role === 'researcher'
                          ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-900/20 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                      onClick={() => setRole('researcher')}
                    >
                      {role === 'researcher' && (
                        <div className="absolute top-2.5 right-2.5">
                          <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        </div>
                      )}
                      <div
                        className={`p-2 w-fit rounded-xl ${
                          role === 'researcher'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        <Microscope size={18} />
                      </div>
                      <div>
                        <p className="font-bold text-sm text-slate-900 dark:text-white">Researcher</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                          VQC training & ZNE
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            )}

            <Input
              label="Email Address"
              type="email"
              placeholder="name@institution.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div>
              <Input
                label="Password"
                type="password"
                placeholder={isLogin ? '••••••••' : 'Minimum 6 characters'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={isLogin ? undefined : 6}
                required
              />
              {!isLogin && (
                <p className="text-[11px] text-slate-400 mt-1">
                  Must be at least 6 characters. Stored securely with bcrypt on the server.
                </p>
              )}
              {isLogin && (
                <div className="flex justify-end mt-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setInfoMsg(
                        'Password resets are managed by your workspace administrator or via backend/.env bootstrap.'
                      )
                    }
                    className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-xs font-semibold border border-red-200 dark:border-red-800 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-500" />
                <span>{error}</span>
              </div>
            )}

            {infoMsg && (
              <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 text-xs font-semibold border border-blue-200 dark:border-blue-800">
                {infoMsg}
              </div>
            )}

            <Button
              type="submit"
              className="w-full py-3.5 text-base font-bold shadow-lg shadow-violet-100 dark:shadow-none"
              isLoading={loading}
              disabled={backendStatus === 'offline'}
            >
              {isLogin ? 'Sign In to Workspace' : 'Create Account'}{' '}
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </form>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-100 dark:border-slate-800" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-4 bg-white dark:bg-slate-950 text-slate-400 font-medium">
                SSO Providers
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleSocialLoginClick('Google')}
              className="flex items-center justify-center px-4 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900 transition-all font-bold text-slate-700 dark:text-slate-200 text-sm"
            >
              <svg className="h-4 w-4 mr-2.5" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              Google
            </button>
            <button
              type="button"
              onClick={() => handleSocialLoginClick('GitHub')}
              className="flex items-center justify-center px-4 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900 transition-all font-bold text-slate-700 dark:text-slate-200 text-sm"
            >
              <svg
                className="h-4 w-4 mr-2.5 text-slate-900 dark:text-white"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.24 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
              </svg>
              GitHub
            </button>
          </div>

          <div className="text-center text-sm font-medium pt-1">
            <span className="text-slate-400">
              {isLogin ? 'New to Qore?' : 'Already have an account?'}
            </span>
            <button
              type="button"
              onClick={switchMode}
              className="ml-2 font-black text-violet-600 dark:text-violet-400 hover:underline"
            >
              {isLogin ? 'Create an account' : 'Sign in instead'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
