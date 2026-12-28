import React, { useState } from 'react';
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Building2, 
  CheckCircle2, 
  AlertCircle, 
  Globe, 
  ArrowRight, 
  UserCheck, 
  Smartphone,
  KeyRound,
  X,
  RotateCcw
} from 'lucide-react';
import { Employee, AppSettings } from '../types';
import { translations, Language } from '../utils/translations';
import { StorageService } from '../services/storage';

interface LoginScreenProps {
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
  onLoginSuccess: (user: Employee) => void;
  onAttemptLogin: (identifier: string, pass: string) => Employee | null;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  settings,
  onUpdateSettings,
  onLoginSuccess,
  onAttemptLogin
}) => {
  const isHindi = settings.language === 'hi';
  const [identifier, setIdentifier] = useState('vk891660@gmail.com');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Forgot Password Modal State
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [recoveryIdentifier, setRecoveryIdentifier] = useState('vk891660@gmail.com');
  const [verifiedEmployee, setVerifiedEmployee] = useState<Employee | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [recoverySuccess, setRecoverySuccess] = useState('');

  const handleVerifyAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError('');
    setRecoverySuccess('');
    const employees = StorageService.getEmployees();
    const cleanId = recoveryIdentifier.trim().toLowerCase();
    const found = employees.find(emp => 
      emp.email.toLowerCase() === cleanId ||
      emp.phone.replace(/[^0-9]/g, '').includes(cleanId.replace(/[^0-9]/g, '')) ||
      emp.empId.toLowerCase() === cleanId
    );

    if (found) {
      setVerifiedEmployee(found);
    } else {
      setRecoveryError(
        isHindi
          ? 'कोई पंजीकृत कर्मचारी खाता नहीं मिला। कृपया ईमेल या मोबाइल नंबर जांचें।'
          : 'No registered staff account found. Please check email or phone number.'
      );
    }
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedEmployee) return;
    if (newPassword.length < 4) {
      setRecoveryError(
        isHindi
          ? 'पासवर्ड कम से कम 4 अक्षरों का होना चाहिए।'
          : 'Password must be at least 4 characters long.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setRecoveryError(
        isHindi
          ? 'नया पासवर्ड और पुष्टि पासवर्ड मेल नहीं खाते हैं।'
          : 'New password and confirmation do not match.'
      );
      return;
    }

    const success = StorageService.updateEmployeePassword(verifiedEmployee.email, newPassword);
    if (success) {
      setRecoverySuccess(
        isHindi
          ? 'पासवर्ड सफलतापूर्वक बदल दिया गया! अब आप नए पासवर्ड से लॉगिन कर सकते हैं।'
          : 'Password successfully updated! You can now sign in with your new password.'
      );
      setPassword(newPassword);
      setIdentifier(verifiedEmployee.email);
      setTimeout(() => {
        setShowForgotPassword(false);
        setVerifiedEmployee(null);
        setNewPassword('');
        setConfirmPassword('');
        setRecoverySuccess('');
      }, 2000);
    }
  };

  const handleQuickResetDefault = () => {
    if (!verifiedEmployee) return;
    StorageService.updateEmployeePassword(verifiedEmployee.email, 'admin123');
    setRecoverySuccess(
      isHindi
        ? 'पासवर्ड "admin123" पर रीसेट हो गया है!'
        : 'Password reset to default "admin123"!'
    );
    setPassword('admin123');
    setIdentifier(verifiedEmployee.email);
    setTimeout(() => {
      setShowForgotPassword(false);
      setVerifiedEmployee(null);
      setRecoverySuccess('');
    }, 1500);
  };

  const toggleLanguage = () => {
    const nextLang: Language = settings.language === 'en' ? 'hi' : 'en';
    onUpdateSettings({ ...settings, language: nextLang });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    setTimeout(() => {
      const user = onAttemptLogin(identifier, password);
      if (user) {
        onLoginSuccess(user);
      } else {
        setErrorMsg(
          isHindi
            ? 'अमान्य ईमेल/मोबाइल या पासवर्ड। कृपया पुनः प्रयास करें।'
            : 'Invalid Email/Mobile or Password. Please try again or use Quick Login.'
        );
      }
      setIsSubmitting(false);
    }, 300);
  };

  const handleQuickLogin = (email: string, pass: string) => {
    setIdentifier(email);
    setPassword(pass);
    setErrorMsg('');
    const user = onAttemptLogin(email, pass);
    if (user) {
      onLoginSuccess(user);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      {/* Top Bar for Language & Brand */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-slate-900 bg-slate-950/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl overflow-hidden border border-amber-400/40 shadow-sm shrink-0 bg-slate-900">
            <img 
              src="/src/assets/images/siddhi_finance_emblem_1798364379375.jpg" 
              alt="Siddhi Communication & Finance Services Logo" 
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-white tracking-tight flex items-center gap-2">
              <span>{isHindi ? 'सिद्धि कम्युनिकेशन एंड फाइनेंस सर्विसेज' : 'Siddhi Communication & Finance Services'}</span>
              <span className="text-[10px] uppercase font-bold text-amber-400 bg-amber-400/10 px-1.5 py-0.2 rounded border border-amber-400/20">
                MFI
              </span>
            </h1>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              {isHindi ? 'स्मार्ट फाइनेंस, सरल प्रबंधन' : 'Smart Finance, Simple Management'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-blue-400" />
            <span>{settings.language === 'en' ? 'हिन्दी में बदलें' : 'Switch to EN'}</span>
          </button>
        </div>
      </header>

      {/* Main Login Card Center Viewport */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-md space-y-6">
          {/* Card Wrapper */}
          <div className="relative rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
            {/* Ambient Glow */}
            <div className="absolute top-0 right-0 -mr-12 -mt-12 w-48 h-48 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
            
            {/* Brand Header Inside Card */}
            <div className="text-center pb-6 border-b border-slate-800/80">
              <div className="w-16 h-16 mx-auto mb-3 rounded-2xl overflow-hidden border-2 border-amber-400/50 shadow-xl bg-slate-950 p-1">
                <img 
                  src="/src/assets/images/siddhi_finance_emblem_1798364379375.jpg" 
                  alt="Emblem"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <h2 className="text-xl font-black text-white tracking-tight">
                {isHindi ? 'पोर्टल लॉगिन' : 'Fintech Portal Sign In'}
              </h2>
              <div className="flex items-center justify-center gap-1.5 text-xs text-blue-400 font-semibold mt-1">
                <Building2 className="w-3.5 h-3.5" />
                <span>{isHindi ? 'कुशीनगर मुख्य शाखा (BR-KSN)' : 'Kushinagar Main Branch (BR-KSN)'}</span>
              </div>
            </div>

            {/* Error Message if Any */}
            {errorMsg && (
              <div className="p-3 my-4 bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl text-xs font-semibold flex items-center gap-2 animate-fadeIn">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4 pt-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">
                  {isHindi ? 'ईमेल आईडी / मोबाइल नंबर / कर्मचारी आईडी' : 'Email, Mobile No, or Employee ID'}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. vk891660@gmail.com"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">
                  {isHindi ? 'पासवर्ड (Password)' : 'Secure Password'}
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500 transition-colors font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded bg-slate-950 border-slate-800 text-blue-600 focus:ring-0"
                  />
                  <span>{isHindi ? 'सत्र याद रखें' : 'Remember Session'}</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(true);
                    setRecoveryIdentifier(identifier);
                    setRecoveryError('');
                    setRecoverySuccess('');
                  }}
                  className="text-[11px] text-blue-400 hover:text-blue-300 hover:underline cursor-pointer font-medium"
                >
                  {isHindi ? 'पासवर्ड भूल गए?' : 'Forgot Password?'}
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] text-white rounded-xl font-bold text-xs shadow-lg shadow-blue-900/30 transition-all flex items-center justify-center gap-2 mt-2"
              >
                <span>{isSubmitting ? 'Verifying Credentials...' : (isHindi ? 'सुरक्षित लॉगिन करें' : 'Sign In to Dashboard')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick Demo Role Logins */}
            <div className="mt-6 pt-5 border-t border-slate-800/80 space-y-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block text-center">
                {isHindi ? 'त्वरित डेमो लॉगिन (One-Click Sign In)' : 'Quick Demo One-Click Sign In'}
              </span>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickLogin('vk891660@gmail.com', 'admin123')}
                  className="w-full p-2.5 rounded-xl bg-blue-950/40 hover:bg-blue-900/50 border border-blue-800/50 flex items-center justify-between transition-all group"
                >
                  <div className="flex items-center gap-2.5 text-left">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                      👑
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors">
                        Vijay Kumar (Super Admin)
                      </p>
                      <p className="text-[10px] text-slate-400">vk891660@gmail.com · Kushinagar Main Branch</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                    Sign In
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('rajesh.sharma@siddhifinance.in', 'manager123')}
                    className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800/80 text-left transition-colors"
                  >
                    <p className="text-[11px] font-bold text-white truncate">Rajesh Sharma</p>
                    <p className="text-[10px] text-slate-500 truncate">Branch Manager</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('pooja.verma@siddhifinance.in', 'officer123')}
                    className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800/80 text-left transition-colors"
                  >
                    <p className="text-[11px] font-bold text-white truncate">Pooja Verma</p>
                    <p className="text-[10px] text-slate-500 truncate">Loan Officer (Kendra)</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('amit.kumar@siddhifinance.in', 'collect123')}
                    className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800/80 text-left transition-colors"
                  >
                    <p className="text-[11px] font-bold text-white truncate">Amit Kumar</p>
                    <p className="text-[10px] text-slate-500 truncate">Collection Officer</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('sangeeta.y@siddhifinance.in', 'account123')}
                    className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800/80 text-left transition-colors"
                  >
                    <p className="text-[11px] font-bold text-white truncate">Sangeeta Yadav</p>
                    <p className="text-[10px] text-slate-500 truncate">Accountant</p>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Security & Regulatory Compliance Footer */}
          <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 text-center">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>256-Bit Encrypted Session · RBI NBFC-MFI Fair Lending Compliant</span>
          </div>
        </div>

        {/* Forgot Password Modal */}
        {showForgotPassword && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
            <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {isHindi ? 'पासवर्ड पुनःप्राप्ति (Recovery)' : 'Reset Account Password'}
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      {isHindi ? 'कुशीनगर मुख्य शाखा क्रेडेंशियल रीसेट' : 'Kushinagar Main Branch Security Desk'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(false)}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {recoveryError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{recoveryError}</span>
                </div>
              )}

              {recoverySuccess && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{recoverySuccess}</span>
                </div>
              )}

              {!verifiedEmployee ? (
                /* Step 1: Verify Identifier */
                <form onSubmit={handleVerifyAccount} className="space-y-3.5 text-xs">
                  <p className="text-slate-400 leading-relaxed text-[11px]">
                    {isHindi
                      ? 'कृपया अपना पंजीकृत ईमेल, मोबाइल नंबर या कर्मचारी आईडी दर्ज करें:'
                      : 'Enter your registered email, mobile number, or employee ID to verify your staff account:'}
                  </p>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      {isHindi ? 'पंजीकृत पहचान (Identifier)' : 'Registered Identifier'}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. vk891660@gmail.com"
                      value={recoveryIdentifier}
                      onChange={(e) => setRecoveryIdentifier(e.target.value)}
                      className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword(false)}
                      className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold transition-colors"
                    >
                      {isHindi ? 'रद्द करें' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow-md shadow-blue-900/30 transition-all"
                    >
                      {isHindi ? 'खाता सत्यापित करें' : 'Verify Account'}
                    </button>
                  </div>
                </form>
              ) : (
                /* Step 2: Set New Password */
                <form onSubmit={handleResetPasswordSubmit} className="space-y-3.5 text-xs">
                  {/* Verified Card */}
                  <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/30 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="font-bold text-white">{verifiedEmployee.name}</span>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        {verifiedEmployee.email} · <span className="capitalize">{verifiedEmployee.role.replace('_', ' ')}</span>
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Verified
                    </span>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      {isHindi ? 'नया पासवर्ड (New Password)' : 'New Secure Password'}
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      {isHindi ? 'पासवर्ड की पुष्टि करें' : 'Confirm New Password'}
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={handleQuickResetDefault}
                      className="text-[11px] text-amber-400 hover:text-amber-300 hover:underline flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isHindi ? 'डिफ़ॉल्ट पर रीसेट करें (admin123)' : 'Quick Reset to default (admin123)'}</span>
                    </button>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setVerifiedEmployee(null)}
                      className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold"
                    >
                      {isHindi ? 'पीछे' : 'Back'}
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-md shadow-emerald-900/30 transition-all"
                    >
                      {isHindi ? 'पासवर्ड सहेजें व लॉगिन करें' : 'Save & Update Password'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="px-6 py-3 border-t border-slate-900 bg-slate-950 text-center text-xs text-slate-600">
        <p>© 2026 {settings.companyName}. Kushinagar Main Branch, Uttar Pradesh. All Rights Reserved.</p>
      </footer>
    </div>
  );
};
