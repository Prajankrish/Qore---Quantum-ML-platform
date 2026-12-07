import React, { useState, useEffect, useRef } from 'react';
import { STUDENT_NAV, RESEARCHER_SIDEBAR } from '../constants';
import { PageView, User, SystemNotification } from '../types';
import { authService } from '../services/auth';
import { api } from '../services/api';
import { QoreLogo } from './QoreLogo';
import {
  User as UserIcon, LogOut, ChevronDown, Repeat, Menu, X, Bell,
  Moon, Sun, Check, Mail, AlertTriangle, Zap, Info,
  CreditCard, Lock, Sparkles, Search
} from 'lucide-react';

interface LayoutProps {
  currentPage: PageView;
  onNavigate: (page: PageView) => void;
  children: React.ReactNode;
  isDarkMode: boolean;
  toggleTheme: () => void;
  onLogout: () => void;
  onOpenCommandPalette?: () => void;
}

const PAGE_TITLES: Record<PageView, string> = {
  [PageView.LANDING]: 'Welcome',
  [PageView.AUTH]: 'Sign In',
  [PageView.OVERVIEW]: 'Overview',
  [PageView.LEARN]: 'Learning Center',
  [PageView.PLAYGROUND]: 'Quantum Playground',
  [PageView.TRAINING]: 'Model Training',
  [PageView.EVALUATION]: 'Model Evaluation',
  [PageView.MITIGATION]: 'Error Mitigation',
  [PageView.RESEARCH]: 'Research Lab',
  [PageView.DOC_INSIGHT]: 'Doc Intelligence',
  [PageView.EXPERIMENTS]: 'Experiments',
  [PageView.MODEL_HUB]: 'Model Registry',
  [PageView.DATASETS]: 'Datasets',
  [PageView.SWEEP]: 'HP Sweep',
  [PageView.BILLING]: 'Billing & Plans',
  [PageView.ADMIN]: 'Admin Console',
  [PageView.USER_GUIDE]: 'User Guide',
  [PageView.PROFILE]: 'Account Settings',
};

export const Layout: React.FC<LayoutProps> = ({
  currentPage,
  onNavigate,
  children,
  isDarkMode,
  toggleTheme,
  onLogout,
  onOpenCommandPalette,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    setUser(currentUser);
    loadNotifications();
    setIsMobileMenuOpen(false);
    setIsDropdownOpen(false);
    setIsNotifOpen(false);

    const handleUpdate = () => loadNotifications();
    window.addEventListener('notificationUpdated', handleUpdate);
    return () => window.removeEventListener('notificationUpdated', handleUpdate);
  }, [currentPage]);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsNotifOpen(false);
        setIsDropdownOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const loadNotifications = () => {
    const data = api.notificationCenter.getNotifications();
    setNotifications(data);
    setUnreadCount(data.filter((n) => !n.read).length);
  };

  const handleMarkRead = (id: string) => {
    api.notificationCenter.markAsRead(id);
    loadNotifications();
  };

  const handleMarkAllRead = () => {
    api.notificationCenter.markAllAsRead();
    loadNotifications();
  };

  const adminViewSwitch = () => {
    if (user?.role !== 'admin') return;
    const roles: ('student' | 'researcher' | 'admin')[] = ['student', 'researcher', 'admin'];
    const currentIdx = roles.indexOf(user.role);
    const nextRole = roles[(currentIdx + 1) % roles.length];

    const updatedUser = authService.updateProfile({ role: nextRole });
    setUser(updatedUser);
    setIsDropdownOpen(false);
    onNavigate(PageView.OVERVIEW);
  };

  const isResearcher = user?.role === 'researcher' || user?.role === 'admin';

  const NotificationCenter = () => (
    <div className="relative" ref={notifRef}>
      <button
        onClick={() => setIsNotifOpen((prev) => !prev)}
        aria-label="Notifications"
        className={`p-2 rounded-full relative transition-colors ${
          isNotifOpen
            ? 'bg-violet-100 dark:bg-slate-800 text-violet-600 dark:text-violet-400'
            : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-900 animate-pulse" />
        )}
      </button>
      {isNotifOpen && (
        <div className="absolute top-full right-0 mt-3 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-50 animate-fade-in-up">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/50">
            <h4 className="font-bold text-slate-800 dark:text-slate-100">Notifications</h4>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:text-violet-700 flex items-center gap-1"
              >
                <Check className="w-3 h-3" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="py-12 text-center text-slate-400 dark:text-slate-500">
                <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No notifications yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 cursor-default relative group ${
                      notif.read ? 'opacity-70' : 'bg-violet-50/30 dark:bg-violet-900/10'
                    }`}
                    onClick={() => !notif.read && handleMarkRead(notif.id)}
                  >
                    <div className="flex gap-3">
                      <div
                        className={`mt-1 w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                          notif.type === 'alert'
                            ? 'bg-red-100 dark:bg-red-900/30 text-red-600'
                            : notif.type === 'job'
                            ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600'
                            : notif.type === 'message'
                            ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {notif.type === 'alert' ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : notif.type === 'job' ? (
                          <Zap className="w-4 h-4" />
                        ) : notif.type === 'message' ? (
                          <Mail className="w-4 h-4" />
                        ) : (
                          <Info className="w-4 h-4" />
                        )}
                      </div>
                      <div className="flex-grow">
                        <div className="flex justify-between items-start mb-1">
                          <h5
                            className={`text-sm ${
                              notif.read
                                ? 'font-medium text-slate-700 dark:text-slate-300'
                                : 'font-bold text-slate-900 dark:text-white'
                            }`}
                          >
                            {notif.isBroadcast && (
                              <span
                                className="inline-block w-2 h-2 rounded-full bg-blue-500 mr-1.5 align-middle"
                                title="System Broadcast"
                              />
                            )}
                            {notif.title}
                          </h5>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap ml-2">
                            {new Date(notif.timestamp).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          {notif.message}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const CommandButton = () =>
    onOpenCommandPalette ? (
      <button
        onClick={onOpenCommandPalette}
        className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 text-xs font-semibold border border-slate-200/80 dark:border-slate-700 transition-colors"
        title="Open Command Palette (Ctrl+K)"
      >
        <Search className="w-3.5 h-3.5" />
        <span>Quick Jump</span>
        <kbd className="px-1.5 py-0.5 text-[10px] font-bold bg-white dark:bg-slate-900 text-slate-500 rounded border border-slate-200 dark:border-slate-700">
          ⌘K
        </kbd>
      </button>
    ) : null;

  const sidebarItems = RESEARCHER_SIDEBAR.map((group) => ({
    ...group,
    items: group.items.map((item) => ({
      ...item,
      locked: !isResearcher && group.group !== 'Dashboard' && group.group !== 'Discovery & Data',
    })),
  }));

  if (user?.role === 'student' && currentPage !== PageView.BILLING && currentPage !== PageView.PROFILE) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-violet-100 selection:text-violet-900 transition-colors duration-300">
        <nav className="sticky top-0 z-50 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/70 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center gap-3 md:gap-8">
                <button
                  onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                  aria-label="Toggle navigation menu"
                  className="md:hidden p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
                <QoreLogo onClick={() => onNavigate(PageView.OVERVIEW)} />
                <div className="hidden md:flex space-x-1">
                  {STUDENT_NAV.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => onNavigate(item.id as PageView)}
                      className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold transition-all duration-200 ${
                        currentPage === item.id
                          ? 'bg-violet-600 text-white shadow-md shadow-violet-200 dark:shadow-none'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <item.icon
                        className={`w-4 h-4 mr-2 ${currentPage === item.id ? 'text-white' : 'text-slate-400'}`}
                      />
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 md:gap-3">
                <CommandButton />
                <button
                  onClick={() => onNavigate(PageView.BILLING)}
                  className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 rounded-lg text-xs font-bold border border-violet-100 dark:border-violet-800 hover:bg-violet-100 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Upgrade
                </button>
                <button
                  onClick={toggleTheme}
                  aria-label="Toggle theme"
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                >
                  {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>
                <NotificationCenter />
                <UserProfile
                  refEl={profileRef}
                  user={user}
                  isDropdownOpen={isDropdownOpen}
                  setIsDropdownOpen={setIsDropdownOpen}
                  onNavigate={onNavigate}
                  switchRole={adminViewSwitch}
                  handleLogout={onLogout}
                />
              </div>
            </div>
          </div>

          {/* Student Mobile Navigation Drawer */}
          {isMobileMenuOpen && (
            <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-1 animate-fade-in">
              {STUDENT_NAV.map((item) => {
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onNavigate(item.id as PageView);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                      active
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                {onOpenCommandPalette && (
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onOpenCommandPalette();
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300"
                  >
                    <Search className="w-3.5 h-3.5" /> Quick Jump
                  </button>
                )}
                <button
                  onClick={() => {
                    onNavigate(PageView.BILLING);
                    setIsMobileMenuOpen(false);
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-violet-50 dark:bg-violet-900/30 text-xs font-bold text-violet-700 dark:text-violet-300"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Upgrade
                </button>
              </div>
            </div>
          )}
        </nav>
        <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">{children}</main>
        <Footer />
      </div>
    );
  }

  const SidebarContent = ({ onItemClick }: { onItemClick?: () => void }) => (
    <>
      <div className="h-16 flex items-center justify-between px-6 border-b border-slate-100 dark:border-slate-800">
        <QoreLogo
          onClick={() => {
            onNavigate(PageView.OVERVIEW);
            onItemClick?.();
          }}
        />
        {onItemClick && (
          <button
            onClick={onItemClick}
            aria-label="Close menu"
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto py-6 px-4 space-y-8 custom-scrollbar">
        {sidebarItems.map((group, idx) => (
          <div key={idx}>
            <h4 className="px-3 text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-2">
              {group.group}
            </h4>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    disabled={item.locked}
                    onClick={() => {
                      onNavigate(item.id as PageView);
                      onItemClick?.();
                    }}
                    className={`w-full flex items-center px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${
                      item.locked
                        ? 'opacity-40 cursor-not-allowed'
                        : isActive
                        ? 'bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-400'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <item.icon
                      className={`w-5 h-5 mr-3 transition-colors ${
                        isActive
                          ? 'text-violet-600 dark:text-violet-400'
                          : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                      }`}
                      strokeWidth={2}
                    />
                    {item.label}
                    {item.locked && <Lock className="ml-auto w-3.5 h-3.5 text-slate-400" />}
                    {isActive && !item.locked && (
                      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-violet-600 dark:bg-violet-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="p-4 border-t border-slate-100 dark:border-slate-800">
        <div
          className="bg-slate-900 dark:bg-slate-800 rounded-xl p-4 relative overflow-hidden group cursor-pointer transition-transform hover:-translate-y-1 shadow-lg shadow-slate-200 dark:shadow-none"
          onClick={() => {
            onNavigate(PageView.BILLING);
            onItemClick?.();
          }}
        >
          <div className="absolute top-0 right-0 w-16 h-16 bg-violet-500 rounded-full blur-xl opacity-20 -mr-8 -mt-8" />
          <div className="relative z-10">
            <div className="flex justify-between items-start">
              <p className="text-white font-bold text-sm">{user?.subscription?.planId || 'Starter'} Plan</p>
              <span className="text-[10px] bg-violet-500/20 text-violet-300 px-1.5 py-0.5 rounded border border-violet-500/30">
                Active
              </span>
            </div>
            <p className="text-slate-400 text-xs mt-1">
              {Math.max(
                0,
                Math.round(
                  ((user?.subscription?.usage?.qpuLimit || 3600) -
                    (user?.subscription?.usage?.qpuSeconds || 0)) /
                    3600
                )
              )}{' '}
              QPU hrs quota
            </p>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 selection:bg-violet-100 selection:text-violet-900 overflow-hidden transition-colors duration-300">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-screen fixed left-0 top-0 z-40 transition-colors duration-300">
        <SidebarContent />
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full flex flex-col border-r border-slate-200 dark:border-slate-800 shadow-2xl z-10 animate-fade-in">
            <SidebarContent onItemClick={() => setIsMobileMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col md:ml-64 min-w-0 h-screen overflow-hidden">
        <header className="h-16 bg-white/85 dark:bg-slate-900/85 backdrop-blur-sm border-b border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between px-4 sm:px-8 sticky top-0 z-30 transition-colors duration-300">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100 truncate">
              {PAGE_TITLES[currentPage] || 'Workspace'}
            </h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            <CommandButton />
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <NotificationCenter />
            <div className="hidden sm:block h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1" />
            <UserProfile
              refEl={profileRef}
              user={user}
              isDropdownOpen={isDropdownOpen}
              setIsDropdownOpen={setIsDropdownOpen}
              onNavigate={onNavigate}
              switchRole={adminViewSwitch}
              handleLogout={onLogout}
            />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};

const UserProfile: React.FC<any> = ({
  refEl,
  user,
  isDropdownOpen,
  setIsDropdownOpen,
  onNavigate,
  switchRole,
  handleLogout,
}) => {
  if (!user) return null;
  return (
    <div className="relative" ref={refEl}>
      <button
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="flex items-center gap-3 pl-2 sm:pl-3 pr-2 py-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        <div className="text-right hidden sm:block">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200 leading-none">{user.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-none mt-1 capitalize">{user.role}</p>
        </div>
        <div className="w-9 h-9 rounded-full bg-violet-100 dark:bg-violet-900/50 border-2 border-white dark:border-slate-800 shadow-sm flex items-center justify-center text-sm font-bold text-violet-600 dark:text-violet-300 uppercase">
          {user.name.charAt(0)}
        </div>
        <ChevronDown className="w-4 h-4 text-slate-400" />
      </button>
      {isDropdownOpen && (
        <div className="absolute top-full right-0 mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 overflow-hidden z-50 animate-fade-in-up">
          <div className="p-2">
            <button
              onClick={() => {
                onNavigate(PageView.PROFILE);
                setIsDropdownOpen(false);
              }}
              className="w-full flex items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-700 rounded-lg"
            >
              <UserIcon className="w-4 h-4 mr-2" /> Profile
            </button>
            <button
              onClick={() => {
                onNavigate(PageView.BILLING);
                setIsDropdownOpen(false);
              }}
              className="w-full flex items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-700 rounded-lg"
            >
              <CreditCard className="w-4 h-4 mr-2" /> Billing
            </button>
            {user.role === 'admin' && (
              <button
                onClick={switchRole}
                className="w-full flex items-center px-4 py-2 text-sm text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg"
              >
                <Repeat className="w-4 h-4 mr-2" /> View As Persona
              </button>
            )}
            <button
              onClick={handleLogout}
              className="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
            >
              <LogOut className="w-4 h-4 mr-2" /> Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const Footer: React.FC = () => (
  <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 mt-auto transition-colors">
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
      <p className="text-sm text-slate-400 font-medium">&copy; 2026 Qore Platform.</p>
      <span className="text-xs text-violet-600 dark:text-violet-300 font-mono bg-violet-50 dark:bg-violet-900/20 px-2.5 py-1 rounded">
        Statevector Engine
      </span>
    </div>
  </footer>
);
