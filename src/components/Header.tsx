import React from 'react';
import { 
  Building2, 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  Sun, 
  Moon, 
  Globe, 
  UserCheck,
  PlusCircle,
  LogOut,
  Monitor,
  Smartphone
} from 'lucide-react';
import { UserRole, AppSettings, Employee } from '../types';
import { translations, Language } from '../utils/translations';

interface HeaderProps {
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
  activeRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  isOffline: boolean;
  onToggleOffline: () => void;
  offlineQueueCount: number;
  onSyncOffline: () => void;
  onOpenQuickCollection: () => void;
  onOpenNewLoan: () => void;
  currentViewTitle: string;
  currentUser?: Employee | null;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  onUpdateSettings,
  activeRole,
  onChangeRole,
  isOffline,
  onToggleOffline,
  offlineQueueCount,
  onSyncOffline,
  onOpenQuickCollection,
  onOpenNewLoan,
  currentViewTitle,
  currentUser,
  onLogout
}) => {
  const t = translations[settings.language || 'en'];

  const toggleLanguage = () => {
    const nextLang: Language = settings.language === 'en' ? 'hi' : 'en';
    onUpdateSettings({ ...settings, language: nextLang });
  };

  const toggleDarkMode = () => {
    onUpdateSettings({ ...settings, darkMode: !settings.darkMode });
  };

  const roleLabels: Record<UserRole, string> = {
    super_admin: 'Super Admin',
    branch_manager: 'Branch Manager',
    loan_officer: 'Loan Officer',
    collection_officer: 'Collection Officer',
    accountant: 'Accountant',
    auditor: 'Auditor'
  };

  const viewMode = settings.viewMode || 'desktop';
  const isMobileView = viewMode === 'mobile';

  const setViewMode = (mode: 'desktop' | 'mobile') => {
    onUpdateSettings({ ...settings, viewMode: mode });
  };

  return (
    <header className={`no-print sticky top-0 z-30 flex items-center justify-between gap-2 bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-800 text-slate-100 transition-colors ${
      isMobileView ? 'px-3 py-2' : 'gap-4 px-4 lg:px-6 py-2.5'
    }`}>
      {/* Zone 1: Brand Wordmark (Single Line) */}
      <div className="flex items-center gap-2 shrink-0 min-w-0">
        <div className={`relative rounded-lg overflow-hidden border border-amber-400/40 shadow-sm shrink-0 bg-slate-900 ${
          isMobileView ? 'w-8 h-8' : 'w-9 h-9'
        }`}>
          <img 
            src="/src/assets/images/siddhi_finance_emblem_1798364379375.jpg" 
            alt="Siddhi Communication & Finance Services Logo" 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="flex flex-col min-w-0">
          <span className={`font-bold tracking-tight text-white flex items-center gap-1 min-w-0 ${
            isMobileView ? 'text-xs max-w-[175px]' : 'text-sm sm:text-base whitespace-nowrap'
          }`}>
            <span className="truncate">{t.brandName}</span>
            {!isMobileView && (
              <span className="text-[10px] uppercase font-semibold tracking-wider text-amber-400 bg-amber-400/10 px-1.5 py-0.2 rounded border border-amber-400/20">
                MFI
              </span>
            )}
          </span>
          {!isMobileView && (
            <span className="text-[11px] text-slate-400 font-medium hidden sm:inline whitespace-nowrap">
              {t.tagline}
            </span>
          )}
          {isMobileView && (
            <span className="text-[10px] text-blue-400 font-medium truncate max-w-[140px]">
              {currentViewTitle}
            </span>
          )}
        </div>
      </div>

      {/* Zone 2: Navigation Breadcrumb & Context (Single Line) */}
      {!isMobileView && (
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap overflow-hidden">
          <span className="flex items-center gap-1 font-medium text-slate-300">
            <Building2 className="w-3.5 h-3.5 text-blue-400" />
            <span>Kushinagar Branch (BR-KSN)</span>
          </span>
          <span className="text-slate-600">/</span>
          <span className="text-blue-400 font-semibold">{currentViewTitle}</span>
        </div>
      )}

      {/* Zone 3: Primary Action & Controls (Single Line) */}
      <div className={`flex items-center shrink-0 ${isMobileView ? 'gap-1.5' : 'gap-2'}`}>
        {/* Desktop / Mobile View Switcher */}
        <div
          className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700"
          role="group"
          aria-label="Switch Desktop or Mobile view"
        >
          <button
            type="button"
            onClick={() => setViewMode('desktop')}
            title={settings.language === 'hi' ? 'डेस्कटॉप व्यू' : 'Desktop View'}
            className={`no-3d flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
              !isMobileView
                ? 'btn-3d-sapphire'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            {!isMobileView && <span className="hidden lg:inline">Desktop</span>}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('mobile')}
            title={settings.language === 'hi' ? 'मोबाइल व्यू' : 'Mobile View'}
            className={`no-3d flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
              isMobileView
                ? 'btn-3d-orange'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            {!isMobileView && <span className="hidden lg:inline">Mobile</span>}
          </button>
        </div>

        {/* Offline Mode Toggle & Sync Status */}
        {!isMobileView && (
          <div className="flex items-center">
            <button
              onClick={onToggleOffline}
              title={isOffline ? 'Switch to Online' : 'Simulate Offline Field Mode'}
              className={`no-3d flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg cursor-pointer ${
                isOffline ? 'btn-3d-amber' : 'btn-3d-emerald'
              }`}
            >
              {isOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isOffline ? t.offlineMode : t.onlineMode}</span>
            </button>

            {offlineQueueCount > 0 && (
              <button
                onClick={onSyncOffline}
                title={`${offlineQueueCount} collections pending sync`}
                className="btn-3d-cyan no-3d ml-1.5 flex items-center gap-1 px-2 py-1 text-xs rounded-lg cursor-pointer"
              >
                <RefreshCw className="w-3 h-3 animate-spin" />
                <span>{offlineQueueCount} {t.syncNow}</span>
              </button>
            )}
          </div>
        )}

        {/* Language Switcher - Teal */}
        {!isMobileView && (
          <button
            onClick={toggleLanguage}
            className="btn-3d-teal no-3d flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg cursor-pointer"
            title="Toggle Language (English / हिंदी)"
          >
            <Globe className="w-3.5 h-3.5" />
            <span className="font-semibold">{settings.language === 'en' ? 'हिन्दी' : 'EN'}</span>
          </button>
        )}

        {/* Theme Palette Switcher Dropdown - Violet */}
        {!isMobileView && (
          <div className="relative group">
            <button
              className="btn-3d-violet no-3d flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
              title="Select Color Theme (5 Themes)"
            >
              <span className={`w-3 h-3 rounded-full border border-white/60 ${
                settings.theme === 'emerald' ? 'bg-emerald-400' :
                settings.theme === 'indigo' ? 'bg-indigo-400' :
                settings.theme === 'burgundy' ? 'bg-rose-400' :
                settings.theme === 'slate' ? 'bg-slate-300' : 'bg-blue-400'
              }`} />
              <span className="hidden md:inline capitalize">{settings.theme || 'navy'}</span>
            </button>
            
            <div className="absolute right-0 mt-1.5 w-48 py-2 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 mb-1">
                Select Theme (5 Options)
              </div>
              {[
                { id: 'navy', label: 'Royal Navy Blue', color: 'bg-blue-600' },
                { id: 'emerald', label: 'Emerald Prosperity', color: 'bg-emerald-600' },
                { id: 'indigo', label: 'Midnight Indigo', color: 'bg-indigo-600' },
                { id: 'burgundy', label: 'Burgundy Wealth', color: 'bg-rose-700' },
                { id: 'slate', label: 'Corporate Slate', color: 'bg-slate-600' }
              ].map((thm) => (
                <button
                  key={thm.id}
                  onClick={() => onUpdateSettings({ ...settings, theme: thm.id as any })}
                  className={`w-full px-3 py-1.5 text-left text-xs font-medium flex items-center gap-2 hover:bg-slate-800 transition-colors ${
                    settings.theme === thm.id ? 'text-blue-400 font-bold bg-slate-800/60' : 'text-slate-300'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full ${thm.color}`} />
                  <span>{thm.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Theme Dark/Light Switcher - Amber (Sun) / Indigo (Moon) */}
        <button
          onClick={toggleDarkMode}
          className={`no-3d p-1.5 rounded-lg cursor-pointer ${
            settings.darkMode ? 'btn-3d-amber' : 'btn-3d-indigo'
          }`}
          title="Toggle Light / Dark Mode"
        >
          {settings.darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        {/* Role Selector */}
        {!isMobileView && (
          <div className="relative hidden xl:flex items-center">
            <label htmlFor="role-select" className="sr-only">Switch active role</label>
            <div className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-lg bg-slate-800/80 border border-slate-700 text-slate-300">
              <UserCheck className="w-3.5 h-3.5 text-amber-400" />
              <select
                id="role-select"
                aria-label="Switch active role"
                value={activeRole}
                onChange={(e) => onChangeRole(e.target.value as UserRole)}
                className="bg-transparent text-slate-200 text-xs font-medium focus:outline-none cursor-pointer"
              >
                <option value="super_admin" className="bg-slate-900 text-white">Role: Super Admin</option>
                <option value="branch_manager" className="bg-slate-900 text-white">Role: Branch Manager</option>
                <option value="loan_officer" className="bg-slate-900 text-white">Role: Loan Officer</option>
                <option value="collection_officer" className="bg-slate-900 text-white">Role: Collection Officer</option>
                <option value="accountant" className="bg-slate-900 text-white">Role: Accountant</option>
                <option value="auditor" className="bg-slate-900 text-white">Role: Auditor</option>
              </select>
            </div>
          </div>
        )}

        {/* Primary Action Button: Quick Field Collection - Pink/Magenta */}
        <button
          onClick={onOpenQuickCollection}
          title={t.quickCollection}
          className={`btn-3d-pink no-3d flex items-center gap-1.5 text-xs rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
            isMobileView ? 'p-1.5' : 'px-3 py-1.5'
          }`}
        >
          <PlusCircle className="w-3.5 h-3.5" />
          {!isMobileView && <span>{t.quickCollection}</span>}
        </button>

        {/* User Profile Pill & Logout - Rose */}
        {currentUser && !isMobileView && (
          <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
            <div className="hidden lg:flex flex-col text-right">
              <span className="text-[11px] font-bold text-white leading-tight">{currentUser.name}</span>
              <span className="text-[10px] text-amber-400 capitalize">{currentUser.role.replace('_', ' ')}</span>
            </div>
            {onLogout && (
              <button
                onClick={onLogout}
                title={settings.language === 'hi' ? 'लॉगआउट करें' : 'Sign Out'}
                className="btn-3d-rose no-3d p-1.5 rounded-lg cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
