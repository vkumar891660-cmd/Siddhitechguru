import React, { useState } from 'react';
import { 
  BookOpenCheck, 
  Wallet, 
  Building2, 
  ArrowUpRight, 
  ArrowDownRight, 
  Plus, 
  Filter, 
  Calendar, 
  FileSpreadsheet,
  X,
  Printer,
  PieChart
} from 'lucide-react';
import { AccountingEntry, Branch, AppSettings } from '../types';
import { formatINR, formatDateIndian } from '../utils/finance';
import { translations } from '../utils/translations';

interface AccountingViewProps {
  entries: AccountingEntry[];
  branches: Branch[];
  settings: AppSettings;
  onRecordEntry: (entry: AccountingEntry) => void;
}

export const AccountingView: React.FC<AccountingViewProps> = ({
  entries,
  branches,
  settings,
  onRecordEntry
}) => {
  const t = translations[settings.language || 'en'];
  const [activeAccountTab, setActiveAccountTab] = useState<'cash_book' | 'bank_book' | 'all' | 'pnl'>('cash_book');
  const [showVoucherModal, setShowVoucherModal] = useState(false);

  // Form state for new voucher
  const [voucherType, setVoucherType] = useState<AccountingEntry['type']>('payment');
  const [category, setCategory] = useState<AccountingEntry['category']>('travel_expense');
  const [amount, setAmount] = useState<number>(1500);
  const [particulars, setParticulars] = useState('');
  const [payMode, setPayMode] = useState<'cash' | 'bank' | 'upi'>('cash');

  // Balances
  const totalCashVault = branches.reduce((acc, b) => acc + b.cashVaultBalance, 0);
  const totalBank = branches.reduce((acc, b) => acc + b.bankBalance, 0);

  // Total Inflow vs Outflow
  const totalInflows = entries.reduce((acc, e) => acc + e.debit, 0);
  const totalOutflows = entries.reduce((acc, e) => acc + e.credit, 0);

  // Income vs Expense for P&L
  const interestIncome = entries.filter(e => e.category === 'interest_income' || e.category === 'principal_recovery').reduce((acc, e) => acc + e.debit, 0);
  const feeIncome = entries.filter(e => e.category === 'processing_fee_income').reduce((acc, e) => acc + e.debit, 0);
  const totalIncome = interestIncome + feeIncome + 48200; // Realistic demo operating income
  const totalExpenses = entries.filter(e => e.type === 'payment').reduce((acc, e) => acc + e.credit, 0) + 26800;
  const netProfit = totalIncome - totalExpenses;

  const handleVoucherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newVch: AccountingEntry = {
      id: 'vch-' + Date.now(),
      voucherNo: `VCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().split('T')[0],
      type: voucherType,
      category: category,
      particulars: particulars || `${category.replace('_', ' ').toUpperCase()} voucher`,
      debit: voucherType === 'receipt' ? amount : 0,
      credit: voucherType === 'payment' ? amount : 0,
      paymentMode: payMode,
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      createdBy: 'Sangeeta Yadav'
    };

    onRecordEntry(newVch);
    setShowVoucherModal(false);
    setParticulars('');
    setAmount(1000);
  };

  const filteredEntries = entries.filter(e => {
    if (activeAccountTab === 'cash_book') return e.paymentMode === 'cash';
    if (activeAccountTab === 'bank_book') return e.paymentMode === 'bank' || e.paymentMode === 'upi';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BookOpenCheck className="w-5 h-5 text-blue-400" />
            <span>Accounting, Cash Book & General Ledger</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Double-entry bookkeeping, cash vault tracking, bank reconciliations, and real-time Profit & Loss.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowVoucherModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-md transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Voucher Entry</span>
          </button>
        </div>
      </div>

      {/* Balance Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="flex justify-between items-center text-xs text-slate-400 mb-1">
            <span className="font-bold uppercase tracking-wider">Cash Vault Balance</span>
            <Wallet className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-white font-mono tabular-nums">
            {formatINR(totalCashVault)}
          </div>
          <span className="text-[11px] text-slate-500">In physical branch lockers</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="flex justify-between items-center text-xs text-slate-400 mb-1">
            <span className="font-bold uppercase tracking-wider">Bank Accounts (Current)</span>
            <Building2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-white font-mono tabular-nums">
            {formatINR(totalBank)}
          </div>
          <span className="text-[11px] text-emerald-400">SBI & PNB Institutional A/cs</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="flex justify-between items-center text-xs text-slate-400 mb-1">
            <span className="font-bold uppercase tracking-wider">Monthly Income</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400 font-mono tabular-nums">
            {formatINR(totalIncome)}
          </div>
          <span className="text-[11px] text-slate-500">Interest & processing fees</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="flex justify-between items-center text-xs text-slate-400 mb-1">
            <span className="font-bold uppercase tracking-wider">Net Operating Profit</span>
            <PieChart className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-extrabold text-white font-mono tabular-nums">
            {formatINR(netProfit)}
          </div>
          <span className="text-[11px] text-emerald-400 font-bold">Surplus after OPEX</span>
        </div>
      </div>

      {/* Tabs: Cash Book, Bank Book, P&L Statement */}
      <div className="flex items-center gap-2 p-1 bg-slate-900 border border-slate-800 rounded-xl text-xs font-semibold w-fit">
        <button
          onClick={() => setActiveAccountTab('cash_book')}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            activeAccountTab === 'cash_book' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
          }`}
        >
          Cash Book (रोकड़ बही)
        </button>
        <button
          onClick={() => setActiveAccountTab('bank_book')}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            activeAccountTab === 'bank_book' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
          }`}
        >
          Bank Book (बैंक खाता)
        </button>
        <button
          onClick={() => setActiveAccountTab('all')}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            activeAccountTab === 'all' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
          }`}
        >
          All Journal Vouchers
        </button>
        <button
          onClick={() => setActiveAccountTab('pnl')}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            activeAccountTab === 'pnl' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
          }`}
        >
          Profit & Loss Statement
        </button>
      </div>

      {activeAccountTab === 'pnl' ? (
        /* Real-time Profit and Loss View */
        <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-6 text-xs text-slate-300">
          <div className="text-center pb-4 border-b border-slate-800">
            <h3 className="text-base font-bold text-white uppercase">{settings.companyName}</h3>
            <p className="text-slate-400">Statement of Profit and Loss for the Period Ending {formatDateIndian(new Date().toISOString().split('T')[0])}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Income Side */}
            <div className="space-y-3">
              <h4 className="font-bold text-emerald-400 text-sm uppercase tracking-wider pb-2 border-b border-emerald-500/30">
                Operating Income (Revenue)
              </h4>
              <div className="flex justify-between py-1">
                <span>Interest Income on Micro Loans:</span>
                <span className="font-mono font-bold text-white tabular-nums">{formatINR(interestIncome)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Loan Processing Fee & Documentation:</span>
                <span className="font-mono font-bold text-white tabular-nums">{formatINR(feeIncome)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Late Payment Charges & Sundry Income:</span>
                <span className="font-mono font-bold text-white tabular-nums">₹4,200</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-800 font-bold text-sm text-emerald-400">
                <span>Total Revenue (A):</span>
                <span className="font-mono tabular-nums">{formatINR(totalIncome)}</span>
              </div>
            </div>

            {/* Expense Side */}
            <div className="space-y-3">
              <h4 className="font-bold text-amber-400 text-sm uppercase tracking-wider pb-2 border-b border-amber-500/30">
                Operating Expenses (OPEX)
              </h4>
              <div className="flex justify-between py-1">
                <span>Branch Office Leases & Rent:</span>
                <span className="font-mono font-bold text-white tabular-nums">₹25,000</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Field Collection Conveyance & Travel:</span>
                <span className="font-mono font-bold text-white tabular-nums">₹1,800</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Stationery, Printing & Digital Connectivity:</span>
                <span className="font-mono font-bold text-white tabular-nums">₹2,400</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-800 font-bold text-sm text-amber-400">
                <span>Total Expenses (B):</span>
                <span className="font-mono tabular-nums">{formatINR(totalExpenses)}</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-800/60 flex items-center justify-between text-sm font-extrabold text-white">
            <span>Net Operating Surplus / Profit Before Tax (A - B):</span>
            <span className="text-xl font-mono text-emerald-400 tabular-nums">{formatINR(netProfit)}</span>
          </div>
        </div>
      ) : (
        /* Voucher Table View */
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px] bg-slate-950/40">
                  <th className="py-3 px-3">Voucher #</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Particulars & Category</th>
                  <th className="py-3 px-3">Mode</th>
                  <th className="py-3 px-3 text-right">Debit (Inflow)</th>
                  <th className="py-3 px-3 text-right">Credit (Outflow)</th>
                  <th className="py-3 px-3 text-center">Entry By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {filteredEntries.map(entry => (
                  <tr key={entry.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-blue-400">{entry.voucherNo}</td>
                    <td className="py-3 px-3">{formatDateIndian(entry.date)}</td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-white">{entry.particulars}</div>
                      <div className="text-[10px] text-slate-500 uppercase">{entry.category.replace('_', ' ')}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-block uppercase text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                        {entry.paymentMode}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400 tabular-nums">
                      {entry.debit > 0 ? formatINR(entry.debit) : '-'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-amber-400 tabular-nums">
                      {entry.credit > 0 ? formatINR(entry.credit) : '-'}
                    </td>
                    <td className="py-3 px-3 text-center text-[11px] text-slate-400">
                      {entry.createdBy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Voucher Modal */}
      {showVoucherModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Record Accounting Voucher</h3>
              <button onClick={() => setShowVoucherModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleVoucherSubmit} className="space-y-3 py-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Voucher Type</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setVoucherType('payment')}
                    className={`flex-1 py-1.5 rounded-lg font-bold border transition-colors ${
                      voucherType === 'payment' ? 'bg-amber-600 border-amber-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    Payment (Expense)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoucherType('receipt')}
                    className={`flex-1 py-1.5 rounded-lg font-bold border transition-colors ${
                      voucherType === 'receipt' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    Receipt (Income)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Account Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                >
                  <option value="travel_expense">Field Travel / Fuel Allowance</option>
                  <option value="office_rent">Branch Office Rent</option>
                  <option value="stationery_printing">Printing, Passbooks & Stationery</option>
                  <option value="staff_salary">Staff Salary & Incentive</option>
                  <option value="processing_fee_income">Processing Fee Income</option>
                  <option value="other_income">Sundry / Penalty Income</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Amount (₹) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Payment Mode</label>
                <select
                  value={payMode}
                  onChange={(e) => setPayMode(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                >
                  <option value="cash">Cash from Vault</option>
                  <option value="bank">Bank Current Account (Cheque/NEFT)</option>
                  <option value="upi">UPI / Instant Digital</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Particulars / Narration</label>
                <textarea
                  rows={2}
                  placeholder="Detailed description of expenditure or receipt..."
                  value={particulars}
                  onChange={(e) => setParticulars(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                ></textarea>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowVoucherModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold"
                >
                  Record Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
