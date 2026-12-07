import React, { useState, useEffect } from 'react';
import {
  Search, LayoutDashboard, Zap, Database, Box, ShieldCheck,
  LogOut, Sun, Moon, CreditCard, Users, BookOpen, GraduationCap,
  PlayCircle, FileText, Activity, Sliders, Archive, HelpCircle, User as UserIcon
} from 'lucide-react';
import { PageView } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (page: PageView) => void;
  toggleTheme: () => void;
  isDarkMode: boolean;
  onLogout: () => void;
  userRole?: 'student' | 'researcher' | 'admin';
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen, onClose, onNavigate, toggleTheme, isDarkMode, onLogout, userRole = 'student'
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const studentActions = [
    { section: 'Navigation', icon: <LayoutDashboard className="w-4 h-4" />, label: 'Go to Overview', action: () => onNavigate(PageView.OVERVIEW) },
    { section: 'Navigation', icon: <GraduationCap className="w-4 h-4" />, label: 'Go to Learning Center', action: () => onNavigate(PageView.LEARN) },
    { section: 'Navigation', icon: <FileText className="w-4 h-4" />, label: 'Go to Study Aid', action: () => onNavigate(PageView.DOC_INSIGHT) },
    { section: 'Navigation', icon: <PlayCircle className="w-4 h-4" />, label: 'Go to Playground', action: () => onNavigate(PageView.PLAYGROUND) },
    { section: 'Navigation', icon: <HelpCircle className="w-4 h-4" />, label: 'Go to User Guide', action: () => onNavigate(PageView.USER_GUIDE) },
  ];

  const researcherActions = [
    { section: 'Navigation', icon: <LayoutDashboard className="w-4 h-4" />, label: 'Go to Dashboard', action: () => onNavigate(PageView.OVERVIEW) },
    { section: 'Navigation', icon: <BookOpen className="w-4 h-4" />, label: 'Go to Research Lab', action: () => onNavigate(PageView.RESEARCH) },
    { section: 'Navigation', icon: <FileText className="w-4 h-4" />, label: 'Go to Doc Intelligence', action: () => onNavigate(PageView.DOC_INSIGHT) },
    { section: 'Navigation', icon: <Database className="w-4 h-4" />, label: 'Go to Datasets', action: () => onNavigate(PageView.DATASETS) },
    { section: 'Navigation', icon: <PlayCircle className="w-4 h-4" />, label: 'Go to Playground', action: () => onNavigate(PageView.PLAYGROUND) },
    { section: 'Navigation', icon: <Sliders className="w-4 h-4" />, label: 'Go to HP Sweep', action: () => onNavigate(PageView.SWEEP) },
    { section: 'Navigation', icon: <Zap className="w-4 h-4" />, label: 'Go to Training', action: () => onNavigate(PageView.TRAINING) },
    { section: 'Navigation', icon: <Activity className="w-4 h-4" />, label: 'Go to Evaluation', action: () => onNavigate(PageView.EVALUATION) },
    { section: 'Navigation', icon: <ShieldCheck className="w-4 h-4" />, label: 'Go to Mitigation', action: () => onNavigate(PageView.MITIGATION) },
    { section: 'Navigation', icon: <Box className="w-4 h-4" />, label: 'Go to Model Hub', action: () => onNavigate(PageView.MODEL_HUB) },
    { section: 'Navigation', icon: <Archive className="w-4 h-4" />, label: 'Go to Experiments', action: () => onNavigate(PageView.EXPERIMENTS) },
    { section: 'Navigation', icon: <HelpCircle className="w-4 h-4" />, label: 'Go to User Guide', action: () => onNavigate(PageView.USER_GUIDE) },
  ];

  const navActions = userRole === 'student' ? studentActions : researcherActions;

  const actions = [
    ...navActions,
    ...(userRole === 'admin'
      ? [{ section: 'Admin', icon: <Users className="w-4 h-4" />, label: 'Admin Console', action: () => onNavigate(PageView.ADMIN) }]
      : []),
    { section: 'Account', icon: <UserIcon className="w-4 h-4" />, label: 'Profile & Settings', action: () => onNavigate(PageView.PROFILE) },
    { section: 'Account', icon: <CreditCard className="w-4 h-4" />, label: 'Billing & Plans', action: () => onNavigate(PageView.BILLING) },
    { section: 'System', icon: isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />, label: isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode', action: toggleTheme },
    { section: 'System', icon: <LogOut className="w-4 h-4" />, label: 'Sign Out', action: onLogout },
  ];

  const filteredActions = actions.filter((action) =>
    action.label.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        if (filteredActions.length === 0) return;
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredActions.length);
      } else if (e.key === 'ArrowUp') {
        if (filteredActions.length === 0) return;
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredActions.length) % filteredActions.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredActions[selectedIndex]) {
          filteredActions[selectedIndex].action();
          onClose();
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredActions, selectedIndex, onClose]);

  useEffect(() => setSelectedIndex(0), [query]);

  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col relative z-10 animate-fade-in-up">
        <div className="flex items-center px-4 border-b border-slate-100 dark:border-slate-800">
          <Search className="w-5 h-5 text-slate-400 mr-3" />
          <input
            className="flex-1 py-4 bg-transparent border-none outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-400 font-medium"
            placeholder="Type a command or jump to page..."
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="hidden sm:flex items-center gap-1">
            <kbd className="px-2 py-1 text-[10px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">ESC</kbd>
          </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 custom-scrollbar">
          {filteredActions.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-sm">No commands found.</div>
          ) : (
            <div className="space-y-1">
              {filteredActions.map((item, idx) => (
                <button
                  key={item.label}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                    idx === selectedIndex
                      ? 'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={idx === selectedIndex ? 'text-violet-600 dark:text-violet-400' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    {item.label}
                  </div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    {item.section}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/50 px-4 py-2 text-[10px] text-slate-400 flex justify-between border-t border-slate-100 dark:border-slate-800">
          <span>Use arrows to navigate, Enter to select</span>
          <span>Qore Platform</span>
        </div>
      </div>
    </div>
  );
};
