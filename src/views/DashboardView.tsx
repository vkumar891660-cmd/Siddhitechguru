import React from 'react';
import { 
  Users, 
  BadgeIndianRupee, 
  Receipt, 
  Wallet, 
  Building2, 
  AlertTriangle,
  Calendar,
  ChevronRight,
  Printer,
  Percent
} from 'lucide-react';
import { 
  Customer, 
  Loan, 
  CollectionTransaction, 
  Branch, 
  Center,
  AppSettings 
} from '../types';
import { formatINR, formatDateIndian } from '../utils/finance';
import { translations } from '../utils/translations';

interface DashboardViewProps {
  customers: Customer[];
  loans: Loan[];
  collections: CollectionTransaction[];
  branches: Branch[];
  centers: Center[];
  settings: AppSettings;
  onNavigate: (tab: any) => void;
  onOpenQuickCollection: () => void;
  onOpenNewCustomer: () => void;
  onOpenNewLoan: () => void;
  onViewReceipt: (receipt: CollectionTransaction) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  customers,
  loans,
  collections,
  branches,
  centers,
  settings,
  onNavigate,
  onOpenQuickCollection,
  onOpenNewCustomer,
  onOpenNewLoan,
  onViewReceipt
}) => {
  const t = translations[settings.language || 'en'];

  // Compute live metrics
  const totalCustomersCount = customers.length;
  const activeLoans = loans.filter(l => l.status === 'active' || l.status === 'disbursed');
  const totalOutstanding = activeLoans.reduce((acc, l) => acc + (l.remainingPrincipal || 0), 0);

  // Branch Principal & Interest Coming
  const totalBranchPrincipal = activeLoans.reduce((acc, l) => acc + (l.principal || 0), 0);
  const totalInterestComing = activeLoans.reduce((acc, l) => acc + (l.totalInterest || 0), 0);

  // Today's collections (live sum for today)
  const todayStr = new Date().toISOString().split('T')[0];
  const todayCollections = collections.filter(c => c.date === todayStr);
  const todayCollectedAmount = todayCollections.reduce((acc, c) => acc + c.totalAmount, 0);

  // Cash in vault and bank balance across branches
  const totalCashVault = branches.reduce((acc, b) => acc + b.cashVaultBalance, 0);
  const totalBankBalance = branches.reduce((acc, b) => acc + b.bankBalance, 0);

  // Overdue loans (both count of overdue clients & exact overdue amount)
  const overdueLoans = loans.filter(l =>
    l.status === 'active' && l.emiSchedule.some(i => i.status === 'overdue')
  );
  const overdueClientIds = new Set(overdueLoans.map(l => l.customerId));
  const overdueCount = overdueClientIds.size;
  const overdueAmount = overdueLoans.reduce((sum, loan) => {
    const loanOverdue = loan.emiSchedule
      .filter(i => i.status === 'overdue')
      .reduce((s, i) => s + (i.emiAmount || 0), 0);
    return sum + loanOverdue;
  }, 0);

  return (
    <div className="space-y-6 pb-12">
      {/* Welcome Banner & Quick Action Bar */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 border border-blue-500/40 p-6 shadow-xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-1/3 -mb-20 w-56 h-56 bg-amber-300/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="text-[11px] uppercase font-extrabold tracking-wider text-amber-300 bg-amber-400/15 px-2.5 py-0.5 rounded-lg border border-amber-300/40 shadow-sm">
                Kushinagar Hub · BR-KSN
              </span>
              <span className="text-xs font-semibold text-blue-100">FY 2026-27</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight drop-shadow-sm">
              {t.brandName} – Live Financial Command Center
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 mt-1 max-w-2xl">
              Real-time portfolio management, daily Kendra collections, loan approval queue, and cashless disbursements.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={onOpenNewCustomer}
              className="btn-3d-cyan no-3d flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{t.newCustomer}</span>
            </button>
            <button
              onClick={onOpenNewLoan}
              className="btn-3d-emerald no-3d flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-xl whitespace-nowrap cursor-pointer"
            >
              <BadgeIndianRupee className="w-3.5 h-3.5" />
              <span>{t.newLoan}</span>
            </button>
            <button
              onClick={onOpenQuickCollection}
              className="btn-3d-orange no-3d flex items-center gap-1.5 px-4 py-2 text-xs rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>{t.quickCollection}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Primary KPI Summary: Vibrant 3D Unified Portfolio Card (3 merged into 1) + 3D Today's Collection */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Merged 3D Card: Customers & Outstanding + Principal & Interest + Pending Overdue */}
        <div className="lg:col-span-9 card-3d-shell no-3d overflow-hidden">
          <div className="card-3d-header-ribbon px-5 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]"></span>
              <span className="text-xs font-extrabold uppercase tracking-wider text-white">
                {settings.language === 'hi' ? 'शाखा पोर्टफोलियो सारांश' : 'Branch Portfolio Summary'}
              </span>
            </div>
            <span className="card-3d-pill-gold text-[11px] font-extrabold text-amber-200 bg-amber-400/20 border border-amber-300/50 px-2.5 py-0.5 rounded-lg tabular-nums">
              {activeLoans.length} {settings.language === 'hi' ? 'सक्रिय ऋण' : 'Active Loans'}
            </span>
          </div>

          <div className="p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Section 1: Customers & Outstanding (3D Sapphire Tile) */}
            <div
              onClick={() => onNavigate('customers')}
              className="card-3d-subtile card-3d-blue no-3d cursor-pointer group p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-300">
                    {settings.language === 'hi' ? 'ग्राहक एवं कुल बकाया' : 'Customers & Outstanding'}
                  </span>
                  <div className="card-3d-icon-blue p-2 rounded-xl text-white shrink-0">
                    <Users className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wide">
                      {settings.language === 'hi' ? 'कुल ग्राहक' : 'Total Customers'}
                    </span>
                    <span className="text-2xl font-black text-white tracking-tight tabular-nums">
                      {totalCustomersCount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="border-l border-blue-400/40 pl-3">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wide">
                      {settings.language === 'hi' ? 'कुल बकाया' : 'Total Outstanding'}
                    </span>
                    <span className="text-lg font-black text-emerald-400 tracking-tight tabular-nums break-words">
                      {formatINR(totalOutstanding)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] font-bold mt-3.5 pt-2.5 border-t border-blue-400/30">
                <span className="text-slate-300">{activeLoans.length} {settings.language === 'hi' ? 'सक्रिय ऋण' : 'Active Loans'}</span>
                <span className="text-blue-400 flex items-center gap-0.5">
                  <span>{settings.language === 'hi' ? 'देखें' : 'View'}</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </div>

            {/* Section 2: Principal & Interest (3D Emerald Tile) */}
            <div
              onClick={() => onNavigate('loans')}
              className="card-3d-subtile card-3d-emerald no-3d cursor-pointer group p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                    {settings.language === 'hi' ? 'मूलधन एवं ब्याज' : 'Principal & Interest'}
                  </span>
                  <div className="card-3d-icon-emerald p-2 rounded-xl text-white shrink-0">
                    <Percent className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wide">
                      {settings.language === 'hi' ? 'शाखा मूलधन' : 'Branch Principal'}
                    </span>
                    <span className="text-lg font-black text-white tracking-tight tabular-nums break-words">
                      {formatINR(totalBranchPrincipal)}
                    </span>
                  </div>
                  <div className="border-l border-emerald-400/40 pl-3">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wide">
                      {settings.language === 'hi' ? 'आने वाला ब्याज' : 'Interest Income'}
                    </span>
                    <span className="text-lg font-black text-amber-400 tracking-tight tabular-nums break-words">
                      {formatINR(totalInterestComing)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] font-bold mt-3.5 pt-2.5 border-t border-emerald-400/30">
                <span className="text-slate-300">{settings.language === 'hi' ? 'कुल वसूली योग्य' : 'Total Receivable'}</span>
                <span className="font-mono font-black text-emerald-400 tabular-nums">
                  {formatINR(totalBranchPrincipal + totalInterestComing)}
                </span>
              </div>
            </div>

            {/* Section 3: Pending Overdue (3D Rose/Crimson Tile) */}
            <div
              onClick={() => onNavigate('overdue')}
              className="card-3d-subtile card-3d-rose no-3d cursor-pointer group p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-300">
                    {settings.language === 'hi' ? 'लंबित बकाया (Overdue)' : 'Pending Overdue'}
                  </span>
                  <div className="card-3d-icon-rose p-2 rounded-xl text-white shrink-0">
                    <AlertTriangle className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wide">
                      {settings.language === 'hi' ? 'बकाया ग्राहक' : 'Overdue Clients'}
                    </span>
                    <span className="text-2xl font-black text-red-400 tracking-tight tabular-nums">
                      {overdueCount}
                    </span>
                  </div>
                  <div className="border-l border-rose-400/40 pl-3">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wide">
                      {settings.language === 'hi' ? 'बकाया राशि' : 'Overdue Amount'}
                    </span>
                    <span className="text-lg font-black text-white tracking-tight tabular-nums break-words">
                      {formatINR(overdueAmount)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] text-red-400 font-extrabold mt-3.5 pt-2.5 border-t border-rose-400/30">
                <span>{settings.language === 'hi' ? 'रिकवरी डेस्क खोलें' : 'Open Recovery Desk'}</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </div>
        </div>

        {/* Vibrant 3D Amber-Orange Card: Today's Collection */}
        <div
          onClick={() => onNavigate('collection')}
          className="lg:col-span-3 card-3d-amber-hero no-3d relative overflow-hidden cursor-pointer group p-5 rounded-2xl transition-all flex flex-col justify-between"
        >
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/20 rounded-full blur-2xl pointer-events-none"></div>
          <div className="relative z-10 flex items-center justify-between mb-3">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-white">
              {t.todayCollection}
            </span>
            <div className="card-3d-icon-box p-2.5 rounded-xl bg-white/20 border border-white/40 text-white shadow-inner">
              <Receipt className="w-4.5 h-4.5 text-white" />
            </div>
          </div>
          <div className="relative z-10 text-3xl font-black text-white tracking-tight tabular-nums drop-shadow-sm">
            {formatINR(todayCollectedAmount)}
          </div>
          <div className="relative z-10 flex items-center justify-between text-[11px] font-bold text-white/95 mt-4 pt-2.5 border-t border-white/30">
            <span>
              {todayCollections.length} {settings.language === 'hi' ? 'रसीदें आज' : 'Receipts Today'}
            </span>
            <span className="flex items-center gap-0.5 font-extrabold">
              <span>{settings.language === 'hi' ? 'कलेक्शन देखें' : 'Open Desk'}</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </div>
      </div>

      {/* Secondary 3D Metrics Strip: Cash in Hand & Bank Balance */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="card-3d-subtile card-3d-blue no-3d p-4 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="card-3d-icon-blue p-3 rounded-xl text-white">
              <Wallet className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold text-blue-400 uppercase tracking-wider">{t.cashInHand}</p>
              <p className="text-xl font-black text-white tabular-nums">{formatINR(totalCashVault)}</p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('accounting')}
            className="btn-3d-sapphire no-3d px-3.5 py-2 rounded-xl text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>Cash Book</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="card-3d-subtile card-3d-emerald no-3d p-4 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="card-3d-icon-emerald p-3 rounded-xl text-white">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold text-emerald-400 uppercase tracking-wider">{t.bankBalance}</p>
              <p className="text-xl font-black text-white tabular-nums">{formatINR(totalBankBalance)}</p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('reports')}
            className="btn-3d-teal no-3d px-3.5 py-2 rounded-xl text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>Branch Closing</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Today's Kendra / Center Meeting Schedule (Full-Width after removing Daily Recovery vs Target chart) */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-400" />
            <span>{t.todayKendraMeetings}</span>
          </h3>
          <button
            onClick={() => onNavigate('groups')}
            className="btn-3d-violet no-3d px-3 py-1.5 rounded-xl text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>View All Kendras</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {centers.slice(0, 3).map((center) => (
            <div
              key={center.id}
              className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 hover:border-slate-600 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white">{center.name}</h4>
                  <p className="text-[11px] text-slate-400">{center.village} · {center.meetingTime}</p>
                </div>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  {center.meetingDay}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-300 mt-2.5 pt-2 border-t border-slate-700/40">
                <span className="text-slate-400">Officer: <strong className="text-white">{center.loanOfficerName}</strong></span>
                <button
                  onClick={onOpenQuickCollection}
                  className="btn-3d-amber no-3d px-2.5 py-1 rounded-lg text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <span>Demand Sheet</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Recent Collections Table with Direct Receipt Printing */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-400" />
              <span>{t.recentTransactions}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Instant thermal & A4 printable vouchers generated for field repayments
            </p>
          </div>

          <button
            onClick={() => onNavigate('collection')}
            className="btn-3d-indigo no-3d px-3.5 py-1.5 rounded-xl text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <span>View Full Collection Register</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px] bg-slate-950/40">
                <th className="py-2.5 px-3 font-semibold">Receipt No</th>
                <th className="py-2.5 px-3 font-semibold">Customer / Loan A/c</th>
                <th className="py-2.5 px-3 font-semibold">Kendra / Village</th>
                <th className="py-2.5 px-3 font-semibold">Mode</th>
                <th className="py-2.5 px-3 font-semibold text-right">Amount Paid</th>
                <th className="py-2.5 px-3 font-semibold text-right">Remaining Bal</th>
                <th className="py-2.5 px-3 font-semibold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {collections.slice(0, 5).map((col) => (
                <tr key={col.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-blue-400 tabular-nums">
                    {col.receiptNo}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-bold text-white">{col.customerName}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{col.loanNo}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-400">
                    <div>{col.centerName || 'Rampur Kendra'}</div>
                    <div className="text-[10px] text-slate-500">{formatDateIndian(col.date)} · {col.time}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className={`inline-block uppercase text-[10px] font-bold px-2 py-0.5 rounded border ${
                      col.paymentMode === 'cash'
                        ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                        : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    }`}>
                      {col.paymentMode}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400 tabular-nums">
                    {formatINR(col.totalAmount)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-300 tabular-nums">
                    {formatINR(col.remainingBalance)}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <button
                      onClick={() => onViewReceipt(col)}
                      className="btn-3d-pink no-3d inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-lg cursor-pointer whitespace-nowrap"
                      title="View / Print Receipt"
                    >
                      <Printer className="w-3 h-3" />
                      <span>Receipt</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
