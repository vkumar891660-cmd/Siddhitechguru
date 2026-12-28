import React, { useRef, useState } from 'react';
import { 
  BarChart3, 
  Download, 
  Printer, 
  Calendar, 
  Filter, 
  FileSpreadsheet, 
  Building2,
  TrendingUp,
  Receipt,
  Users
} from 'lucide-react';
import { Loan, Customer, CollectionTransaction, Branch, AccountingEntry, AppSettings } from '../types';
import { formatINR, formatDateIndian } from '../utils/finance';
import { triggerInstantPrint } from '../utils/print';
import siddhiEmblem from '../assets/images/siddhi_finance_emblem_1798364379375.jpg';

interface ReportsViewProps {
  loans: Loan[];
  customers: Customer[];
  collections: CollectionTransaction[];
  branches: Branch[];
  accountingEntries?: AccountingEntry[];
  settings: AppSettings;
}

type ReportType = 
  | 'branch_closing'
  | 'daily_collection'
  | 'loan_disbursement'
  | 'outstanding_portfolio'
  | 'defaulters_list'
  | 'branch_performance';

export const ReportsView: React.FC<ReportsViewProps> = ({
  loans,
  collections,
  branches,
  accountingEntries = [],
  settings
}) => {
  const isHi = settings.language === 'hi';
  const todayStr = new Date().toISOString().split('T')[0];
  const [reportType, setReportType] = useState<ReportType>('branch_closing');
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const reportPrintRef = useRef<HTMLDivElement | null>(null);
  const [fromDate, setFromDate] = useState<string>(todayStr);
  const [toDate, setToDate] = useState<string>(todayStr);

  // Export CSV
  const handleExportCSV = () => {
    let csv = '';
    let filename = `Siddhi_Finance_${reportType}_${new Date().toISOString().split('T')[0]}.csv`;

    if (reportType === 'daily_collection') {
      csv = 'Receipt No,Date,Time,Borrower,Loan A/c,Center,Mode,Amount (INR),Remaining Balance (INR)\n';
      collections.forEach(c => {
        csv += `${c.receiptNo},${c.date},${c.time},"${c.customerName}",${c.loanNo},"${c.centerName || ''}",${c.paymentMode},${c.totalAmount},${c.remainingBalance}\n`;
      });
    } else if (reportType === 'loan_disbursement') {
      csv = 'Loan No,Disbursed Date,Borrower,Product,Principal (INR),Tenure,EMI (INR),Mode,Ref No\n';
      loans.forEach(l => {
        csv += `${l.loanNo},${l.disbursedDate || l.appliedDate},"${l.customerName}","${l.loanProduct}",${l.principal},${l.tenure},${l.emiAmount},${l.disbursementMode || 'bank'},${l.disbursementRefNo || ''}\n`;
      });
    } else {
      csv = 'Account,Borrower,Village,Mobile,Principal (INR),Remaining Balance (INR),Status\n';
      loans.forEach(l => {
        csv += `${l.loanNo},"${l.customerName}","${l.customerVillage}",${l.customerMobile},${l.principal},${l.remainingPrincipal},${l.status}\n`;
      });
    }

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  };

  const reportOptions = [
    { id: 'branch_closing' as ReportType, title: isHi ? 'ब्रांच क्लोजिंग रिपोर्ट (Day Closing)' : 'Branch Closing Report (1-Page Day Sheet)', desc: 'Money In, Money Out, Remaining Cash Vault & Bank Balance' },
    { id: 'daily_collection' as ReportType, title: 'Daily EMI Collection Register', desc: 'Itemized receipts with payment mode and balance' },
    { id: 'loan_disbursement' as ReportType, title: 'Loan Disbursement Register', desc: 'Principal disbursed, deductions, and bank payouts' },
    { id: 'outstanding_portfolio' as ReportType, title: 'Outstanding Portfolio & PAR Report', desc: 'Borrower-wise active loan balances and maturity' },
    { id: 'defaulters_list' as ReportType, title: 'Overdue Borrowers & DPD Aging', desc: 'Accounts with missed installments and recovery notes' },
    { id: 'branch_performance' as ReportType, title: 'Branch Comparison & Recovery Targets', desc: 'Collection efficiency and vault balances across hubs' }
  ];

  // Filtered Branch Closing Figures
  const filteredBranches = selectedBranch === 'all' ? branches : branches.filter(b => b.id === selectedBranch);
  const inRange = (d?: string) => !d || (d >= fromDate && d <= toDate);

  const periodCollections = collections.filter(c => (selectedBranch === 'all' || c.branchId === selectedBranch) && inRange(c.date));
  const periodDisbursements = loans.filter(l => (selectedBranch === 'all' || l.branchId === selectedBranch) && l.disbursedDate && inRange(l.disbursedDate));
  const periodEntries = accountingEntries.filter(e => (selectedBranch === 'all' || e.branchId === selectedBranch) && inRange(e.date));

  const inflowCashEmi = periodCollections.filter(c => c.paymentMode === 'cash').reduce((s, c) => s + c.totalAmount, 0);
  const inflowDigitalEmi = periodCollections.filter(c => c.paymentMode !== 'cash').reduce((s, c) => s + c.totalAmount, 0);
  const inflowFees = periodEntries
    .filter(e => e.category === 'processing_fee_income' || e.category === 'other_income' || e.category === 'late_fee_income')
    .reduce((s, e) => s + e.debit, 0);
  const totalInflow = inflowCashEmi + inflowDigitalEmi + inflowFees;

  const outflowDisbCash = periodDisbursements.filter(l => l.disbursementMode === 'cash').reduce((s, l) => s + l.netDisbursedAmount, 0);
  const outflowDisbBank = periodDisbursements.filter(l => l.disbursementMode !== 'cash').reduce((s, l) => s + l.netDisbursedAmount, 0);
  const outflowExpenses = periodEntries
    .filter(e => e.type === 'payment' || e.category === 'office_rent' || e.category === 'staff_salary' || e.category === 'travel_expense' || e.category === 'stationery_printing')
    .reduce((s, e) => s + e.credit, 0);
  const totalOutflow = outflowDisbCash + outflowDisbBank + outflowExpenses;

  const netDayFlow = totalInflow - totalOutflow;
  const closingCashVault = filteredBranches.reduce((s, b) => s + b.cashVaultBalance, 0);
  const closingBankBalance = filteredBranches.reduce((s, b) => s + b.bankBalance, 0);

  return (
    <div className="space-y-6">
      {/* Top Banner (No-Print) */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-400" />
            <span>Financial Reports & Institutional Analytics</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Audit-ready MFI registers, disbursement schedules, portfolio quality, and branch comparison sheets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Download CSV / Excel</span>
          </button>
          <button
            onClick={() =>
              triggerInstantPrint(reportPrintRef.current, {
                title: `Siddhi_Finance_Report_${reportType}_${todayStr}`,
                pageSize: 'a4-full',
                withGoldBorder: true
              })
            }
            className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-900/30 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report (A4)</span>
          </button>
        </div>
      </div>

      {/* Filter and Report Selector Strip (No-Print) */}
      <div className="no-print p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div>
          <label className="block text-slate-400 font-bold mb-1">Select Report Type</label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportType)}
            className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white font-semibold focus:outline-none focus:border-blue-500"
          >
            {reportOptions.map(r => (
              <option key={r.id} value={r.id}>{r.title}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-slate-400 font-bold mb-1">Filter by Branch</label>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Branches (Consolidated)</option>
            {branches.map(b => (
              <option key={b.id} value={b.id}>{b.name} ({b.code})</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-slate-400 font-bold mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white"
            />
          </div>
          <div>
            <label className="block text-slate-400 font-bold mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white"
            />
          </div>
        </div>
      </div>

      {/* Generated Report Sheet */}
      <div ref={reportPrintRef} className="print-page print-page-full p-6 sm:p-8 rounded-2xl bg-white text-slate-900 border-[6px] border-double border-amber-600 shadow-2xl select-text flex flex-col justify-between">
        <div>
          {/* Report Header */}
          <div className="flex justify-between items-center pb-4 border-b-2 border-slate-900 mb-5 gap-4">
            <div className="flex items-center gap-3">
              <img src={siddhiEmblem} alt="Siddhi Communication & Finance Services" className="w-12 h-12 rounded-lg border border-slate-900 object-cover" />
              <div>
                <h3 className="text-base font-black uppercase text-slate-950">{settings.companyName}</h3>
                <p className="text-xs font-bold text-slate-700">
                  {reportOptions.find(r => r.id === reportType)?.title}
                </p>
                <p className="text-[11px] text-slate-500">
                  Period: {formatDateIndian(fromDate)} to {formatDateIndian(toDate)} · Branch: {selectedBranch === 'all' ? 'All Branches' : (branches.find(b => b.id === selectedBranch)?.name || 'Branch')}
                </p>
              </div>
            </div>
            <div className="text-right text-[11px] font-mono text-slate-600 shrink-0">
              <p className="font-bold text-slate-900">Generated: {formatDateIndian(todayStr)}</p>
              <p>Audited By: Siddhi MIS Engine</p>
            </div>
          </div>

        {/* Report Content Table */}
        <div className="overflow-x-auto">
          {reportType === 'branch_closing' && (
            <div className="space-y-5 text-xs">
              <div className="text-center py-2 bg-amber-50 border border-amber-400 rounded-md">
                <h4 className="text-sm font-black uppercase tracking-wide text-slate-950">
                  {isHi ? 'ब्रांच क्लोजिंग रिपोर्ट (कितना पैसा आया / कितना गया)' : 'BRANCH CLOSING SUMMARY (MONEY IN vs MONEY OUT)'}
                </h4>
              </div>

              {/* Money In vs Money Out 2-Column Ledger */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Money In (Inflow) */}
                <div className="border-2 border-emerald-700 rounded-lg overflow-hidden">
                  <div className="bg-emerald-700 text-white px-3 py-2 font-extrabold uppercase text-[11px] flex justify-between">
                    <span>{isHi ? 'कुल आया (Money In)' : 'Total Money In (Inflow)'}</span>
                    <span className="font-mono">{formatINR(totalInflow)}</span>
                  </div>
                  <table className="w-full text-xs">
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="p-2.5 text-slate-700 font-semibold">{isHi ? 'नकद EMI कलेक्शन' : 'Cash EMI Collection'}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-slate-950">{formatINR(inflowCashEmi)}</td>
                      </tr>
                      <tr className="bg-slate-50">
                        <td className="p-2.5 text-slate-700 font-semibold">{isHi ? 'UPI / बैंक EMI कलेक्शन' : 'UPI / Bank EMI Collection'}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-slate-950">{formatINR(inflowDigitalEmi)}</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 text-slate-700 font-semibold">{isHi ? 'प्रोसेसिंग शुल्क / अन्य आय' : 'Processing Fee / Other Income'}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-slate-950">{formatINR(inflowFees)}</td>
                      </tr>
                      <tr className="bg-emerald-50 font-black">
                        <td className="p-2.5 text-emerald-950 uppercase">{isHi ? 'कुल आमदनी (Total In)' : 'Total Inflow'}</td>
                        <td className="p-2.5 text-right font-mono text-emerald-900">{formatINR(totalInflow)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Money Out (Outflow) */}
                <div className="border-2 border-rose-700 rounded-lg overflow-hidden">
                  <div className="bg-rose-700 text-white px-3 py-2 font-extrabold uppercase text-[11px] flex justify-between">
                    <span>{isHi ? 'कुल गया (Money Out)' : 'Total Money Out (Outflow)'}</span>
                    <span className="font-mono">{formatINR(totalOutflow)}</span>
                  </div>
                  <table className="w-full text-xs">
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="p-2.5 text-slate-700 font-semibold">{isHi ? 'नकद ऋण वितरण' : 'Loan Disbursement (Cash)'}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-slate-950">{formatINR(outflowDisbCash)}</td>
                      </tr>
                      <tr className="bg-slate-50">
                        <td className="p-2.5 text-slate-700 font-semibold">{isHi ? 'बैंक / IMPS ऋण वितरण' : 'Loan Disbursement (Bank)'}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-slate-950">{formatINR(outflowDisbBank)}</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 text-slate-700 font-semibold">{isHi ? 'ब्रांच खर्च (वेतन, किराया आदि)' : 'Branch Expenses (Rent, Salary, etc.)'}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-slate-950">{formatINR(outflowExpenses)}</td>
                      </tr>
                      <tr className="bg-rose-50 font-black">
                        <td className="p-2.5 text-rose-950 uppercase">{isHi ? 'कुल निकासी (Total Out)' : 'Total Outflow'}</td>
                        <td className="p-2.5 text-right font-mono text-rose-900">{formatINR(totalOutflow)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Net Day Summary */}
              <div className="p-3.5 rounded-lg border-2 border-slate-800 bg-slate-50 flex items-center justify-between">
                <span className="font-black uppercase text-slate-900">
                  {isHi ? 'शुद्ध दिन का अंतर (आया - गया)' : 'Net Period Movement (Inflow - Outflow)'}
                </span>
                <span className={`text-lg font-black font-mono ${netDayFlow >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
                  {netDayFlow >= 0 ? '+' : ''}{formatINR(netDayFlow)}
                </span>
              </div>

              {/* Itemized Activity Count */}
              <table className="w-full border border-slate-300 text-xs">
                <thead className="bg-slate-100 text-slate-800 uppercase text-[10px]">
                  <tr>
                    <th className="p-2 border border-slate-300 text-left">Particulars</th>
                    <th className="p-2 border border-slate-300 text-center">Entries / Count</th>
                    <th className="p-2 border border-slate-300 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="p-2 border border-slate-300 font-semibold">{isHi ? 'कुल EMI रसीदें' : 'Total EMI Receipts Collected'}</td>
                    <td className="p-2 border border-slate-300 text-center font-mono">{periodCollections.length}</td>
                    <td className="p-2 border border-slate-300 text-right font-mono font-bold text-emerald-800">+{formatINR(inflowCashEmi + inflowDigitalEmi)}</td>
                  </tr>
                  <tr className="bg-slate-50">
                    <td className="p-2 border border-slate-300 font-semibold">{isHi ? 'कुल वितरित ऋण' : 'Total Loans Disbursed'}</td>
                    <td className="p-2 border border-slate-300 text-center font-mono">{periodDisbursements.length}</td>
                    <td className="p-2 border border-slate-300 text-right font-mono font-bold text-rose-700">-{formatINR(outflowDisbCash + outflowDisbBank)}</td>
                  </tr>
                  <tr>
                    <td className="p-2 border border-slate-300 font-semibold">{isHi ? 'ब्रांच वाउचर खर्च' : 'Branch Expense Vouchers'}</td>
                    <td className="p-2 border border-slate-300 text-center font-mono">{periodEntries.filter(e => e.type === 'payment').length}</td>
                    <td className="p-2 border border-slate-300 text-right font-mono font-bold text-rose-700">-{formatINR(outflowExpenses)}</td>
                  </tr>
                </tbody>
              </table>

              {/* Prominent Bottom Closing Balances: Cash Vault & Bank Balance */}
              <div className="pt-2">
                <h5 className="text-[11px] font-black uppercase tracking-wider text-slate-800 mb-2">
                  {isHi ? 'अंतिम शेष राशि (Closing Balances)' : 'Final Closing Balances'}
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl border-2 border-blue-700 bg-blue-50 text-center">
                    <span className="text-[10px] font-extrabold text-blue-900 uppercase block">
                      {isHi ? 'कैश वॉल्ट में शेष (Cash Vault)' : 'Remaining Cash in Vault'}
                    </span>
                    <span className="text-xl font-black font-mono text-slate-950 block mt-1">
                      {formatINR(closingCashVault)}
                    </span>
                  </div>
                  <div className="p-4 rounded-xl border-2 border-emerald-700 bg-emerald-50 text-center">
                    <span className="text-[10px] font-extrabold text-emerald-900 uppercase block">
                      {isHi ? 'बैंक बैलेंस शेष (Bank Balance)' : 'Remaining Bank Balance'}
                    </span>
                    <span className="text-xl font-black font-mono text-slate-950 block mt-1">
                      {formatINR(closingBankBalance)}
                    </span>
                  </div>
                  <div className="p-4 rounded-xl border-2 border-slate-900 bg-amber-50 text-center">
                    <span className="text-[10px] font-extrabold text-amber-950 uppercase block">
                      {isHi ? 'कुल उपलब्ध राशि' : 'Total Closing Liquidity'}
                    </span>
                    <span className="text-xl font-black font-mono text-slate-950 block mt-1">
                      {formatINR(closingCashVault + closingBankBalance)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {reportType === 'daily_collection' && (
            <table className="w-full text-left text-xs border border-slate-200">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[10px]">
                <tr>
                  <th className="p-2 border-b">Receipt #</th>
                  <th className="p-2 border-b">Date & Time</th>
                  <th className="p-2 border-b">Borrower</th>
                  <th className="p-2 border-b">Loan A/c</th>
                  <th className="p-2 border-b">Mode</th>
                  <th className="p-2 border-b text-right">Principal</th>
                  <th className="p-2 border-b text-right">Interest</th>
                  <th className="p-2 border-b text-right">Total Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {collections.map(c => (
                  <tr key={c.id}>
                    <td className="p-2 font-mono font-bold text-blue-900">{c.receiptNo}</td>
                    <td className="p-2">{formatDateIndian(c.date)} {c.time}</td>
                    <td className="p-2 font-bold">{c.customerName}</td>
                    <td className="p-2 font-mono">{c.loanNo}</td>
                    <td className="p-2 uppercase font-semibold">{c.paymentMode}</td>
                    <td className="p-2 text-right font-mono tabular-nums">₹{c.principalPaid.toLocaleString('en-IN')}</td>
                    <td className="p-2 text-right font-mono tabular-nums">₹{c.interestPaid.toLocaleString('en-IN')}</td>
                    <td className="p-2 text-right font-mono font-bold text-slate-950 tabular-nums">₹{c.totalAmount.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'loan_disbursement' && (
            <table className="w-full text-left text-xs border border-slate-200">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[10px]">
                <tr>
                  <th className="p-2 border-b">Loan #</th>
                  <th className="p-2 border-b">Date</th>
                  <th className="p-2 border-b">Borrower</th>
                  <th className="p-2 border-b">Product</th>
                  <th className="p-2 border-b text-right">Principal</th>
                  <th className="p-2 border-b text-right">Tenure</th>
                  <th className="p-2 border-b text-right">Fee + GST</th>
                  <th className="p-2 border-b text-right">Net Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {loans.map(l => (
                  <tr key={l.id}>
                    <td className="p-2 font-mono font-bold text-blue-900">{l.loanNo}</td>
                    <td className="p-2">{formatDateIndian(l.disbursedDate || l.appliedDate)}</td>
                    <td className="p-2 font-bold">{l.customerName}</td>
                    <td className="p-2">{l.loanProduct}</td>
                    <td className="p-2 text-right font-mono font-bold tabular-nums">₹{l.principal.toLocaleString('en-IN')}</td>
                    <td className="p-2 text-right">{l.tenure} ({l.frequency})</td>
                    <td className="p-2 text-right font-mono tabular-nums">₹{(l.processingFeeAmount + l.gstAmount).toLocaleString('en-IN')}</td>
                    <td className="p-2 text-right font-mono font-bold text-emerald-800 tabular-nums">₹{l.netDisbursedAmount.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {(reportType === 'outstanding_portfolio' || reportType === 'defaulters_list') && (
            <table className="w-full text-left text-xs border border-slate-200">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[10px]">
                <tr>
                  <th className="p-2 border-b">Loan #</th>
                  <th className="p-2 border-b">Borrower</th>
                  <th className="p-2 border-b">Village</th>
                  <th className="p-2 border-b">Mobile</th>
                  <th className="p-2 border-b text-right">Principal</th>
                  <th className="p-2 border-b text-right">Total Repaid</th>
                  <th className="p-2 border-b text-right">Outstanding Bal</th>
                  <th className="p-2 border-b text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {loans.map(l => (
                  <tr key={l.id}>
                    <td className="p-2 font-mono font-bold text-blue-900">{l.loanNo}</td>
                    <td className="p-2 font-bold">{l.customerName}</td>
                    <td className="p-2">{l.customerVillage}</td>
                    <td className="p-2 font-mono">+91 {l.customerMobile}</td>
                    <td className="p-2 text-right font-mono tabular-nums">₹{l.principal.toLocaleString('en-IN')}</td>
                    <td className="p-2 text-right font-mono tabular-nums">₹{(l.totalPaidAmount || 0).toLocaleString('en-IN')}</td>
                    <td className="p-2 text-right font-mono font-bold text-slate-950 tabular-nums">₹{l.remainingPrincipal.toLocaleString('en-IN')}</td>
                    <td className="p-2 text-center uppercase font-bold text-[10px]">{l.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'branch_performance' && (
            <table className="w-full text-left text-xs border border-slate-200">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[10px]">
                <tr>
                  <th className="p-2 border-b">Branch Hub</th>
                  <th className="p-2 border-b">Manager</th>
                  <th className="p-2 border-b text-right">Active Borrowers</th>
                  <th className="p-2 border-b text-right">Disbursed (P.A.)</th>
                  <th className="p-2 border-b text-right">Outstanding</th>
                  <th className="p-2 border-b text-right">Vault Cash</th>
                  <th className="p-2 border-b text-right">Bank Bal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {branches.map(b => (
                  <tr key={b.id}>
                    <td className="p-2 font-bold text-blue-900">{b.name} ({b.code})</td>
                    <td className="p-2">{b.managerName}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{b.activeBorrowers}</td>
                    <td className="p-2 text-right font-mono tabular-nums">₹{b.totalDisbursed.toLocaleString('en-IN')}</td>
                    <td className="p-2 text-right font-mono font-bold tabular-nums">₹{b.totalOutstanding.toLocaleString('en-IN')}</td>
                    <td className="p-2 text-right font-mono tabular-nums">₹{b.cashVaultBalance.toLocaleString('en-IN')}</td>
                    <td className="p-2 text-right font-mono tabular-nums">₹{b.bankBalance.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        </div>

        <div className="flex justify-between items-end pt-8 mt-auto border-t border-slate-300 text-[11px] text-slate-700">
          <div className="text-center">
            <div className="w-40 border-b border-slate-600 mb-1 h-6"></div>
            <p className="font-bold">{isHi ? 'कैशियर / लेखाकार हस्ताक्षर' : 'Cashier / Accountant Sign'}</p>
          </div>
          <div className="text-center">
            <div className="w-40 border-b border-slate-600 mb-1 h-6"></div>
            <p className="font-bold text-slate-900">{isHi ? 'शाखा प्रबंधक मुहर एवं हस्ताक्षर' : 'Branch Manager Seal & Sign'}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
