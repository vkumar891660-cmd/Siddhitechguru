import React, { useState } from 'react';
import { 
  Settings as SettingsIcon, 
  Building, 
  Palette, 
  ShieldCheck, 
  Database, 
  Download, 
  Upload, 
  RotateCcw, 
  CheckCircle, 
  Globe, 
  UserCheck,
  Monitor,
  Smartphone,
  Sun,
  Moon
} from 'lucide-react';
import { AppSettings, UserRole } from '../types';
import { StorageService } from '../services/storage';
import { translations } from '../utils/translations';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
  activeRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  onResetData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  activeRole,
  onChangeRole,
  onResetData
}) => {
  const t = translations[settings.language || 'en'];
  const [formData, setFormData] = useState<AppSettings>(settings);
  const [saveToast, setSaveToast] = useState(false);
  const [importStatus, setImportStatus] = useState('');

  const themes: { id: AppSettings['theme']; name: string; bg: string }[] = [
    { id: 'navy', name: 'Royal Navy Blue', bg: 'bg-blue-600' },
    { id: 'emerald', name: 'Emerald Prosperity', bg: 'bg-emerald-600' },
    { id: 'indigo', name: 'Midnight Indigo', bg: 'bg-indigo-600' },
    { id: 'burgundy', name: 'Burgundy Wealth', bg: 'bg-rose-700' },
    { id: 'slate', name: 'Corporate Slate', bg: 'bg-slate-600' }
  ];

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(formData);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2500);
  };

  const handleExportBackup = () => {
    const jsonStr = StorageService.exportAllDataJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Siddhi_Finance_DB_Backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = StorageService.importDataJSON(content);
      if (success) {
        setImportStatus('Database successfully restored! Reloading...');
        setTimeout(() => window.location.reload(), 1500);
      } else {
        setImportStatus('Invalid JSON backup file format.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-blue-400" />
            <span>Master Settings & Enterprise Configuration</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure company legal profile, regulatory credentials, color themes, user roles, and data backup.
          </p>
        </div>

        {saveToast && (
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1.5 animate-fadeIn">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>Settings saved successfully!</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Company Profile & Regulatory Credentials */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-5 text-xs">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
            <Building className="w-4 h-4 text-amber-400" />
            <span>Company Legal Profile & RBI Registration</span>
          </h3>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Company Legal Name</label>
                <input
                  type="text"
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-semibold"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Company Tagline</label>
                <input
                  type="text"
                  value={formData.tagline}
                  onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Corporate Identity Number (CIN)</label>
                <input
                  type="text"
                  value={formData.cin}
                  onChange={(e) => setFormData({ ...formData, cin: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">RBI NBFC-MFI Registration No</label>
                <input
                  type="text"
                  value={formData.rbiMfiReg}
                  onChange={(e) => setFormData({ ...formData, rbiMfiReg: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Income Tax PAN</label>
                <input
                  type="text"
                  value={formData.pan}
                  onChange={(e) => setFormData({ ...formData, pan: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono uppercase"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Current Financial Year</label>
                <input
                  type="text"
                  value={formData.financialYear}
                  onChange={(e) => setFormData({ ...formData, financialYear: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-300 font-semibold mb-1">Head Office Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Official Contact Phone</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Official Support Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-md shadow-blue-900/30 transition-all"
              >
                Save Legal Profile
              </button>
            </div>
          </form>
        </div>

        {/* Right 5 Cols: Themes, Super Admin Master Panel & Database Tools */}
        <div className="lg:col-span-5 space-y-5 text-xs">
          {/* Appearance & Color Themes */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-2 border-b border-slate-800">
              <Palette className="w-4 h-4 text-emerald-400" />
              <span>Theme & Visual Styling</span>
            </h3>

            <div>
              <label className="block text-slate-300 font-semibold mb-2">Color Palette Accents (5 Themes)</label>
              <div className="grid grid-cols-2 gap-2">
                {themes.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, theme: t.id })}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                      settings.theme === t.id
                        ? 'bg-slate-800 border-blue-500 shadow-sm ring-1 ring-blue-500/50 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className={`w-3.5 h-3.5 rounded-full ${t.bg}`}></span>
                    <span className="font-semibold text-[11px] truncate">{t.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-slate-300 font-semibold">Display View Mode:</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, viewMode: 'desktop' })}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg font-bold transition-colors ${
                    (settings.viewMode || 'desktop') === 'desktop'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, viewMode: 'mobile' })}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg font-bold transition-colors ${
                    settings.viewMode === 'mobile'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-slate-300 font-semibold">Color Mode:</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, darkMode: false })}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg font-bold transition-colors ${
                    !settings.darkMode
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, darkMode: true })}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg font-bold transition-colors ${
                    settings.darkMode
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-slate-300 font-semibold">Language Interface:</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, language: 'en' })}
                  className={`px-3 py-1 rounded-lg font-bold ${settings.language === 'en' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, language: 'hi' })}
                  className={`px-3 py-1 rounded-lg font-bold ${settings.language === 'hi' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                >
                  हिन्दी
                </button>
              </div>
            </div>
          </div>

          {/* Super Admin Master Panel & Role Switcher */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-2 border-b border-slate-800">
              <UserCheck className="w-4 h-4 text-blue-400" />
              <span>Super Admin Master Panel & Role Access</span>
            </h3>

            <p className="text-slate-400 text-[11px]">
              Switch role view to test role-specific workflows (Admin, Branch Manager, Loan Officer, Collection Executive, Auditor).
            </p>

            <div className="grid grid-cols-2 gap-2">
              {[
                { role: 'super_admin' as UserRole, label: 'Super Admin' },
                { role: 'branch_manager' as UserRole, label: 'Branch Manager' },
                { role: 'loan_officer' as UserRole, label: 'Loan Officer' },
                { role: 'collection_officer' as UserRole, label: 'Collection Executive' },
                { role: 'accountant' as UserRole, label: 'Accountant' },
                { role: 'auditor' as UserRole, label: 'Internal Auditor' }
              ].map(item => (
                <button
                  key={item.role}
                  onClick={() => onChangeRole(item.role)}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all text-center ${
                    activeRole === item.role
                      ? 'bg-blue-600 border-blue-500 text-white shadow-md'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Database Backup, Restore & Demo Reset */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-2 border-b border-slate-800">
              <Database className="w-4 h-4 text-amber-400" />
              <span>Database Backup & Restoration</span>
            </h3>

            {importStatus && (
              <p className="p-2 bg-blue-500/10 border border-blue-500/20 text-blue-300 rounded-lg text-[11px]">
                {importStatus}
              </p>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <button
                onClick={handleExportBackup}
                className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold flex items-center justify-center gap-2"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Export Full Database Backup (JSON)</span>
              </button>

              <label className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-blue-400" />
                <span>Restore Database from File</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>

              <button
                onClick={onResetData}
                className="w-full py-2 bg-red-950/40 hover:bg-red-900/60 border border-red-800/60 text-red-300 rounded-xl font-bold flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5 text-red-400" />
                <span>Reset to Fresh Realistic Demo Data</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
