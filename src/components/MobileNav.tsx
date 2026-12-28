import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Network,
  BadgeIndianRupee,
  Receipt,
  Calculator,
  FileText,
  BookOpenCheck,
  AlertTriangle,
  BarChart3,
  Building2,
  Settings as SettingsIcon,
  QrCode,
  Menu,
  X,
  Monitor,
  Globe,
  Sun,
  Moon,
  Wifi,
  WifiOff,
  LogOut,
  ShieldCheck
} from 'lucide-react';
import { AppSettings, Employee, UserRole } from '../types';
import { NavigationTab } from './Sidebar';
import { translations } from '../utils/translations';

interface MobileNavProps {
  currentTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
  activeRole: UserRole;
  isOffline: boolean;
  onToggleOffline: () => void;
  currentUser?: Employee | null;
  onLogout?: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  currentTab,
  onSelectTab,
  settings,
  onUpdateSettings,
  activeRole,
  isOffline,
  onToggleOffline,
  currentUser,
  onLogout
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const t = translations[settings.language || 'en'];
  const isHindi = settings.language === 'hi';

  const primaryTabs: {
    id: NavigationTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    activeBtn: string;
    inactiveColor: string;
  }[] = [
    { id: 'dashboard', label: isHindi ? 'होम' : 'Home', icon: LayoutDashboard, activeBtn: 'btn-3d-sapphire', inactiveColor: 'text-blue-500' },
    { id: 'customers', label: isHindi ? 'ग्राहक' : 'Clients', icon: Users, activeBtn: 'btn-3d-emerald', inactiveColor: 'text-emerald-500' },
    { id: 'loans', label: isHindi ? 'ऋण' : 'Loans', icon: BadgeIndianRupee, activeBtn: 'btn-3d-violet', inactiveColor: 'text-purple-500' },
    { id: 'collection', label: isHindi ? 'वसूली' : 'Collect', icon: Receipt, activeBtn: 'btn-3d-orange', inactiveColor: 'text-orange-500' }
  ];

  const allMenuItems: { id: NavigationTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }[] = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'customers', label: t.navCustomers, icon: Users },
    { id: 'groups', label: t.navGroups, icon: Network, badge: 'JLG' },
    { id: 'loans', label: t.navLoans, icon: BadgeIndianRupee, badge: 'New' },
    { id: 'collection', label: t.navCollection, icon: Receipt, badge: 'Live' },
    { id: 'calculator', label: t.navCalculator, icon: Calculator },
    { id: 'documents', label: t.navDocuments, icon: FileText, badge: '6' },
    { id: 'accounting', label: t.navAccounting, icon: BookOpenCheck },
    { id: 'overdue', label: t.navOverdue, icon: AlertTriangle, badge: 'PAR' },
    { id: 'reports', label: t.navReports, icon: BarChart3, badge: 'CSV' },
    { id: 'staff', label: t.navStaff, icon: Building2 },
    { id: 'qr', label: isHindi ? 'UPI QR कोड' : 'UPI QR Code', icon: QrCode, badge: 'Pay' },
    { id: 'settings', label: t.navSettings, icon: SettingsIcon }
  ];

  const handleNavigate = (tab: NavigationTab) => {
    onSelectTab(tab);
    setDrawerOpen(false);
  };

  const isPrimaryTab = primaryTabs.some((item) => item.id === currentTab);

  return (
    <>
      {/* Slide-up Full Menu Drawer */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 backdrop-blur-sm">
          <div
            className="absolute inset-0"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-full max-w-[430px] max-h-[85vh] bg-slate-900 border-t border-x border-slate-700/80 rounded-t-3xl shadow-2xl flex flex-col overflow-hidden">
            {/* Drawer Handle & Header */}
            <div className="flex flex-col items-center pt-2.5 pb-3 px-4 border-b border-slate-800 bg-slate-900/95">
              <div className="w-10 h-1 rounded-full bg-slate-700 mb-3" />
              <div className="w-full flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full overflow-hidden border border-amber-400/40 shrink-0 bg-slate-800">
                    <img
                      src={currentUser?.avatarUrl || '/src/assets/images/manager_portrait_1798364377194.jpg'}
                      alt={currentUser?.name || 'Vijay Kumar'}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {currentUser?.name || 'Vijay Kumar'}
                    </p>
                    <div className="flex items-center gap-1 text-[10px] text-amber-400">
                      <ShieldCheck className="w-3 h-3 shrink-0" />
                      <span className="capitalize truncate">
                        {(currentUser?.role || activeRole).replace('_', ' ')} · BR-KSN
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
                  aria-label="Close menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Controls Row - Unique Vibrant Colors */}
            <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/60 grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  onUpdateSettings({ ...settings, viewMode: 'desktop' });
                  setDrawerOpen(false);
                }}
                className="btn-3d-sapphire no-3d flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs cursor-pointer"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>{isHindi ? 'डेस्कटॉप व्यू' : 'Desktop View'}</span>
              </button>

              <button
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    language: settings.language === 'en' ? 'hi' : 'en'
                  })
                }
                className="btn-3d-teal no-3d flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{settings.language === 'en' ? 'हिन्दी' : 'English'}</span>
              </button>

              <button
                onClick={() =>
                  onUpdateSettings({ ...settings, darkMode: !settings.darkMode })
                }
                className={`no-3d flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs cursor-pointer ${
                  settings.darkMode ? 'btn-3d-amber' : 'btn-3d-indigo'
                }`}
              >
                {settings.darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{settings.darkMode ? (isHindi ? 'लाइट मोड' : 'Light Mode') : (isHindi ? 'डार्क मोड' : 'Dark Mode')}</span>
              </button>

              <button
                onClick={onToggleOffline}
                className={`no-3d flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs cursor-pointer ${
                  isOffline ? 'btn-3d-orange' : 'btn-3d-emerald'
                }`}
              >
                {isOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
                <span>{isOffline ? (isHindi ? 'ऑफलाइन' : 'Offline') : (isHindi ? 'ऑनलाइन' : 'Online')}</span>
              </button>
            </div>

            {/* Modules Grid */}
            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 gap-2">
              {allMenuItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(item.id)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                      isActive
                        ? 'bg-blue-600 border-blue-500 text-white shadow-md shadow-blue-900/30'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-blue-400'}`} />
                    <span className="text-[11px] font-semibold truncate flex-1">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Logout Footer */}
            {onLogout && (
              <div className="p-3 border-t border-slate-800 bg-slate-950/80">
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    onLogout();
                  }}
                  className="w-full py-2.5 rounded-xl bg-red-950/50 hover:bg-red-900/60 border border-red-800/50 text-red-300 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{isHindi ? 'लॉगआउट करें' : 'Sign Out'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sticky Bottom Navigation Bar - Unique Vibrant Color Per Tab */}
      <nav
        aria-label="Mobile navigation"
        className="no-print sticky bottom-0 z-30 w-full bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-800 px-2 py-1.5 grid grid-cols-5 gap-1.5 shrink-0"
      >
        {primaryTabs.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavigate(item.id)}
              className={`no-3d flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-all cursor-pointer ${
                isActive
                  ? item.activeBtn
                  : 'text-slate-400 hover:text-slate-200 bg-slate-800/40'
              }`}
            >
              <Icon className={`w-4.5 h-4.5 ${isActive ? 'text-white' : item.inactiveColor}`} />
              <span className="text-[10px] leading-tight truncate max-w-full font-bold">{item.label}</span>
            </button>
          );
        })}

        <button
          onClick={() => setDrawerOpen(true)}
          className={`no-3d flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-all cursor-pointer ${
            !isPrimaryTab || drawerOpen
              ? 'btn-3d-pink'
              : 'text-slate-400 hover:text-slate-200 bg-slate-800/40'
          }`}
        >
          <Menu className={`w-4.5 h-4.5 ${!isPrimaryTab || drawerOpen ? 'text-white' : 'text-pink-500'}`} />
          <span className="text-[10px] leading-tight font-bold">{isHindi ? 'मेनू' : 'Menu'}</span>
        </button>
      </nav>
    </>
  );
};
