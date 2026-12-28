import React from 'react';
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
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  UserCheck,
  QrCode
} from 'lucide-react';
import { UserRole, Employee } from '../types';
import { translations, Language } from '../utils/translations';
import { LogOut } from 'lucide-react';

export type NavigationTab = 
  | 'dashboard' 
  | 'customers' 
  | 'groups' 
  | 'loans' 
  | 'collection' 
  | 'calculator' 
  | 'documents' 
  | 'accounting' 
  | 'overdue' 
  | 'reports' 
  | 'staff' 
  | 'qr'
  | 'settings';

interface SidebarProps {
  currentTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  language: Language;
  activeRole: UserRole;
  collapsed: boolean;
  onToggleCollapse: () => void;
  currentUser?: Employee | null;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  language,
  activeRole,
  collapsed,
  onToggleCollapse,
  currentUser,
  onLogout
}) => {
  const t = translations[language];

  const navItems = [
    { id: 'dashboard' as NavigationTab, label: t.navDashboard, icon: LayoutDashboard, badge: null, activeCls: 'btn-3d-sapphire', iconCls: 'text-blue-500' },
    { id: 'customers' as NavigationTab, label: t.navCustomers, icon: Users, badge: null, activeCls: 'btn-3d-emerald', iconCls: 'text-emerald-500' },
    { id: 'groups' as NavigationTab, label: t.navGroups, icon: Network, badge: 'JLG', activeCls: 'btn-3d-cyan', iconCls: 'text-cyan-500' },
    { id: 'loans' as NavigationTab, label: t.navLoans, icon: BadgeIndianRupee, badge: 'New', activeCls: 'btn-3d-violet', iconCls: 'text-purple-500' },
    { id: 'collection' as NavigationTab, label: t.navCollection, icon: Receipt, badge: 'Live', activeCls: 'btn-3d-orange', iconCls: 'text-orange-500' },
    { id: 'calculator' as NavigationTab, label: t.navCalculator, icon: Calculator, badge: null, activeCls: 'btn-3d-teal', iconCls: 'text-teal-500' },
    { id: 'documents' as NavigationTab, label: t.navDocuments, icon: FileText, badge: '10+', activeCls: 'btn-3d-amber', iconCls: 'text-amber-500' },
    { id: 'accounting' as NavigationTab, label: t.navAccounting, icon: BookOpenCheck, badge: null, activeCls: 'btn-3d-indigo', iconCls: 'text-indigo-500' },
    { id: 'overdue' as NavigationTab, label: t.navOverdue, icon: AlertTriangle, badge: 'PAR', activeCls: 'btn-3d-rose', iconCls: 'text-rose-500' },
    { id: 'reports' as NavigationTab, label: t.navReports, icon: BarChart3, badge: 'CSV', activeCls: 'btn-3d-pink', iconCls: 'text-pink-500' },
    { id: 'staff' as NavigationTab, label: t.navStaff, icon: Building2, badge: null, activeCls: 'btn-3d-cyan', iconCls: 'text-sky-500' },
    { id: 'qr' as NavigationTab, label: 'UPI QR Generator', icon: QrCode, badge: 'Pay', activeCls: 'btn-3d-violet', iconCls: 'text-violet-500' },
    { id: 'settings' as NavigationTab, label: t.navSettings, icon: SettingsIcon, badge: null, activeCls: 'btn-3d-emerald', iconCls: 'text-emerald-600' }
  ];

  return (
    <aside 
      className={`sticky top-0 z-20 flex flex-col justify-between h-full min-h-0 bg-slate-900 dark:bg-slate-950 border-r border-slate-800 transition-all duration-300 ease-in-out shrink-0 select-none ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              title={collapsed ? item.label : undefined}
              className={`no-3d w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-xl transition-all text-left whitespace-nowrap cursor-pointer ${
                isActive
                  ? item.activeCls
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : item.iconCls}`} />
              
              {!collapsed && (
                <div className="flex items-center justify-between w-full overflow-hidden">
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${
                      isActive 
                        ? 'bg-white/25 border-white/40 text-white' 
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom Profile / Quick Info & Collapse Switch */}
      <div className="p-2 border-t border-slate-800 bg-slate-900/50">
        {!collapsed && (
          <div className="flex items-center justify-between p-2 rounded-lg bg-slate-800/70 border border-slate-700/60 mb-2">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full overflow-hidden border border-blue-400/30 shrink-0 bg-blue-900/50 flex items-center justify-center">
                <img 
                  src={currentUser?.avatarUrl || "/src/assets/images/manager_portrait_1798364377194.jpg"} 
                  alt={currentUser?.name || "Vijay Kumar"}
                  className="w-full h-full object-cover" 
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-white truncate">{currentUser?.name || 'Vijay Kumar'}</p>
                <div className="flex items-center gap-1 text-[10px] text-slate-400 truncate">
                  <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span className="capitalize">{(currentUser?.role || activeRole).replace('_', ' ')}</span>
                </div>
              </div>
            </div>

            {onLogout && (
              <button
                onClick={onLogout}
                title="Log Out"
                className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-700/60 rounded-md transition-colors shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <button
          onClick={onToggleCollapse}
          className="w-full flex items-center justify-center p-1.5 text-xs text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
          title={collapsed ? 'Expand Menu' : 'Collapse Menu'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {!collapsed && <span className="ml-2 text-[11px] font-medium">Collapse Sidebar</span>}
        </button>
      </div>
    </aside>
  );
};
