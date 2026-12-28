import React, { useState } from 'react';
import { 
  BadgeIndianRupee, 
  Plus, 
  Search, 
  Filter, 
  CheckCircle, 
  XCircle, 
  Send, 
  Eye, 
  Printer, 
  Calendar, 
  FileText, 
  AlertCircle,
  Building,
  ArrowRight,
  X
} from 'lucide-react';
import { Customer, Loan, LoanStatus, PaymentFrequency, InterestType, AppSettings } from '../types';
import { calculateLoanSchedule, formatINR, formatDateIndian } from '../utils/finance';
import { translations } from '../utils/translations';
import { triggerInstantPrint } from '../utils/print';

interface LoanManagementViewProps {
  loans: Loan[];
  customers: Customer[];
  settings: AppSettings;
  onSaveLoan: (loan: Loan) => void;
  onUpdateLoanStatus: (loanId: string, status: LoanStatus) => void;
  onDisburseLoan: (loanId: string, mode: 'cash' | 'bank_transfer' | 'imps', refNo: string) => void;
  onSelectLoanForDocs: (loan: Loan) => void;
  initialCustomerId?: string;
}

export const LoanManagementView: React.FC<LoanManagementViewProps> = ({
  loans,
  customers,
  settings,
  onSaveLoan,
  onUpdateLoanStatus,
  onDisburseLoan,
  onSelectLoanForDocs,
  initialCustomerId
}) => {
  const t = translations[settings.language || 'en'];
  const [activeTab, setActiveTab] = useState<LoanStatus | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [showDisburseModal, setShowDisburseModal] = useState<Loan | null>(null);
  const [disburseMode, setDisburseMode] = useState<'bank_transfer' | 'imps' | 'cash'>('bank_transfer');
  const [disburseRefNo, setDisburseRefNo] = useState(`NEFT-${Date.now().toString().slice(-8)}`);

  // Application Form State
  const [formCustId, setFormCustId] = useState(initialCustomerId || customers[0]?.id || '');
  const [formProduct, setFormProduct] = useState<Loan['loanProduct']>('JLG Micro Loan');
  const [formPrincipal, setFormPrincipal] = useState<number>(40000);
  const [formRate, setFormRate] = useState<number>(18);
  const [formType, setFormType] = useState<InterestType>('reducing');
  const [formTenure, setFormTenure] = useState<number>(26);
  const [formFreq, setFormFreq] = useState<PaymentFrequency>('weekly');
  const [formPurpose, setFormPurpose] = useState('Kirana Store Stock Expansion');
  const [formGuarantorName, setFormGuarantorName] = useState('Ramcharan Yadav');
  const [formGuarantorRel, setFormGuarantorRel] = useState('Husband');
  const [formGuarantorMobile, setFormGuarantorMobile] = useState('9838123401');
  const [formGuarantorAadhaar, setFormGuarantorAadhaar] = useState('5824-9182-4819');

  // Real-time calculation preview
  const previewCalc = calculateLoanSchedule({
    principal: formPrincipal,
    annualRate: formRate,
    tenure: formTenure,
    frequency: formFreq,
    interestType: formType
  });

  const handleOpenApply = (prefillCustId?: string) => {
    if (prefillCustId) setFormCustId(prefillCustId);
    setShowApplyModal(true);
  };

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find(c => c.id === formCustId);
    if (!cust) return;

    const nextLoanNo = `LN-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const calc = calculateLoanSchedule({
      principal: formPrincipal,
      annualRate: formRate,
      tenure: formTenure,
      frequency: formFreq,
      interestType: formType
    });

    const newLoan: Loan = {
      id: 'ln-' + Date.now(),
      loanNo: nextLoanNo,
      customerId: cust.id,
      customerName: cust.name,
      customerMobile: cust.mobile,
      customerVillage: cust.village,
      groupId: cust.groupId,
      centerId: cust.centerId,
      branchId: cust.branchId,
      branchName: 'Kushinagar Main Branch',
      loanProduct: formProduct,
      principal: formPrincipal,
      interestRate: formRate,
      interestType: formType,
      tenure: formTenure,
      frequency: formFreq,
      processingFeePercent: 1.5,
      processingFeeAmount: calc.processingFee,
      gstAmount: calc.gstAmount,
      insuranceAmount: calc.insuranceAmount,
      netDisbursedAmount: calc.netDisbursedAmount,
      totalInterest: calc.totalInterest,
      totalRepayable: calc.totalRepayable,
      emiAmount: calc.emiAmount,
      remainingPrincipal: formPrincipal,
      totalPaidAmount: 0,
      emiSchedule: calc.schedule,
      status: 'under_verification',
      appliedDate: new Date().toISOString().split('T')[0],
      purpose: formPurpose,
      guarantorName: formGuarantorName,
      guarantorMobile: formGuarantorMobile,
      guarantorRelation: formGuarantorRel,
      guarantorAadhaar: formGuarantorAadhaar,
      loanOfficerName: 'Pooja Verma'
    };

    onSaveLoan(newLoan);
    setShowApplyModal(false);
  };

  const handleConfirmDisburse = () => {
    if (!showDisburseModal) return;
    onDisburseLoan(showDisburseModal.id, disburseMode, disburseRefNo);
    setShowDisburseModal(null);
  };

  // Filtered Loans
  const filteredLoans = loans.filter(l => {
    const matchesTab = activeTab === 'all' || l.status === activeTab;
    const matchesSearch = 
      l.loanNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.customerMobile.includes(searchTerm) ||
      (l.centerName && l.centerName.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  return (
    <div className="space-y-5">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BadgeIndianRupee className="w-5 h-5 text-amber-400" />
            <span>Loans</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Credit assessment, manager approvals, agreement execution, and electronic fund transfers.
          </p>
        </div>

        <button
          onClick={() => handleOpenApply()}
          className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-lg shadow-blue-900/30 transition-all hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Loan Application</span>
        </button>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-900/90 border border-slate-800 rounded-xl text-xs font-medium overflow-x-auto">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              activeTab === 'all' ? 'bg-blue-600 text-white font-bold shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            All Loans ({loans.length})
          </button>
          <button
            onClick={() => setActiveTab('under_verification')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              activeTab === 'under_verification' ? 'bg-amber-600 text-white font-bold shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Verification ({loans.filter(l => l.status === 'under_verification').length})
          </button>
          <button
            onClick={() => setActiveTab('credit_approved')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              activeTab === 'credit_approved' ? 'bg-emerald-600 text-white font-bold shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Ready for Disburse ({loans.filter(l => l.status === 'credit_approved').length})
          </button>
          <button
            onClick={() => setActiveTab('active')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              activeTab === 'active' ? 'bg-indigo-600 text-white font-bold shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Active ({loans.filter(l => l.status === 'active').length})
          </button>
          <button
            onClick={() => setActiveTab('closed')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              activeTab === 'closed' ? 'bg-slate-700 text-white font-bold shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Closed ({loans.filter(l => l.status === 'closed').length})
          </button>
        </div>

        <div className="relative min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search loan #, customer, mobile..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Loans Table */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px] bg-slate-950/40">
                <th className="py-3 px-3 font-semibold">Loan Account</th>
                <th className="py-3 px-3 font-semibold">Borrower & Village</th>
                <th className="py-3 px-3 font-semibold">Product</th>
                <th className="py-3 px-3 font-semibold text-right">Principal</th>
                <th className="py-3 px-3 font-semibold text-right">EMI (Weekly/M)</th>
                <th className="py-3 px-3 font-semibold text-right">Outstanding</th>
                <th className="py-3 px-3 font-semibold">Status</th>
                <th className="py-3 px-3 font-semibold text-center">Workflow Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredLoans.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No loan applications found in this view.
                  </td>
                </tr>
              ) : (
                filteredLoans.map(loan => {
                  return (
                    <tr key={loan.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-3">
                        <div className="font-mono font-bold text-blue-400 tabular-nums">{loan.loanNo}</div>
                        <div className="text-[10px] text-slate-500">{formatDateIndian(loan.appliedDate)}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-white">{loan.customerName}</div>
                        <div className="text-[11px] text-slate-400">{loan.customerVillage} · +91 {loan.customerMobile}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-slate-200">{loan.loanProduct}</div>
                        <div className="text-[10px] text-slate-400">{loan.interestRate}% {loan.interestType} · {loan.tenure} {loan.frequency}</div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-white tabular-nums">
                        {formatINR(loan.principal)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-amber-400 tabular-nums">
                        {formatINR(loan.emiAmount)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-emerald-400 tabular-nums">
                        {formatINR(loan.remainingPrincipal)}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border capitalize ${
                          loan.status === 'active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                          loan.status === 'credit_approved' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                          loan.status === 'under_verification' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                          loan.status === 'closed' ? 'bg-slate-800 text-slate-400 border-slate-700' :
                          'bg-red-500/10 text-red-400 border-red-500/20'
                        }`}>
                          {loan.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {loan.status === 'under_verification' && (
                            <button
                              onClick={() => onUpdateLoanStatus(loan.id, 'credit_approved')}
                              className="px-2.5 py-1 text-[11px] font-bold text-emerald-300 bg-emerald-600/20 hover:bg-emerald-600 hover:text-white border border-emerald-500/30 rounded-md transition-colors"
                            >
                              Approve
                            </button>
                          )}

                          {loan.status === 'credit_approved' && (
                            <button
                              onClick={() => setShowDisburseModal(loan)}
                              className="px-2.5 py-1 text-[11px] font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-md shadow-sm transition-colors"
                            >
                              Disburse Payout
                            </button>
                          )}

                          <button
                            onClick={() => setSelectedLoan(loan)}
                            className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                            title="View Passbook & Installments"
                          >
                            <Eye className="w-4 h-4 text-blue-400" />
                          </button>

                          <button
                            onClick={() => onSelectLoanForDocs(loan)}
                            className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                            title="Generate Legal Documents & Agreement"
                          >
                            <FileText className="w-4 h-4 text-amber-400" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Loan Application Modal with Instant Calculator */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-800/80 border-b border-slate-700/60">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <BadgeIndianRupee className="w-5 h-5 text-amber-400" />
                <span>New Microfinance Loan Origination</span>
              </h3>
              <button onClick={() => setShowApplyModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplySubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Select Customer */}
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">Select Borrower Customer *</label>
                  <select
                    value={formCustId}
                    onChange={(e) => setFormCustId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-semibold focus:outline-none focus:border-blue-500"
                  >
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.customerId}) - {c.village} - Mobile: {c.mobile}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Loan Product</label>
                  <select
                    value={formProduct}
                    onChange={(e) => setFormProduct(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none"
                  >
                    <option value="JLG Micro Loan">JLG Micro Loan (Group Guarantee)</option>
                    <option value="Individual Business Loan">Individual Business Loan</option>
                    <option value="Livestock / Dairy Loan">Livestock / Dairy Buffalo Loan</option>
                    <option value="Small Enterprise Loan">Small Enterprise Loan</option>
                    <option value="Emergency Quick Loan">Emergency Quick Loan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Principal Amount (₹) *</label>
                  <input
                    type="number"
                    min={5000}
                    max={200000}
                    step={1000}
                    value={formPrincipal}
                    onChange={(e) => setFormPrincipal(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono font-bold text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Annual Interest Rate (% p.a.)</label>
                  <input
                    type="number"
                    step={0.5}
                    value={formRate}
                    onChange={(e) => setFormRate(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Interest Calculation Type</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFormType('reducing')}
                      className={`flex-1 py-2 rounded-lg font-bold border transition-colors ${
                        formType === 'reducing' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      Reducing Balance
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormType('flat')}
                      className={`flex-1 py-2 rounded-lg font-bold border transition-colors ${
                        formType === 'flat' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      Flat Interest
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Repayment Frequency</label>
                  <select
                    value={formFreq}
                    onChange={(e) => setFormFreq(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                  >
                    <option value="weekly">Weekly Installments</option>
                    <option value="fortnightly">Fortnightly (15 Days)</option>
                    <option value="monthly">Monthly Installments</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Tenure (No. of Installments)</label>
                  <input
                    type="number"
                    min={4}
                    max={104}
                    value={formTenure}
                    onChange={(e) => setFormTenure(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">Loan End Use / Purpose</label>
                  <input
                    type="text"
                    value={formPurpose}
                    onChange={(e) => setFormPurpose(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Guarantor Name</label>
                  <input
                    type="text"
                    value={formGuarantorName}
                    onChange={(e) => setFormGuarantorName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Guarantor Relation & Mobile</label>
                  <input
                    type="text"
                    value={`${formGuarantorRel} - ${formGuarantorMobile}`}
                    onChange={(e) => {
                      const parts = e.target.value.split('-');
                      setFormGuarantorRel(parts[0]?.trim() || 'Husband');
                      setFormGuarantorMobile(parts[1]?.trim() || '');
                    }}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                  />
                </div>
              </div>

              {/* Real-time Calculation Summary Card */}
              <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-800/60 space-y-2">
                <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">EMI Breakdown & Payout Preview</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div>
                    <span className="text-slate-400">Regular EMI:</span>
                    <p className="text-base font-bold text-white font-mono tabular-nums">{formatINR(previewCalc.emiAmount)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Total Interest:</span>
                    <p className="text-base font-bold text-slate-200 font-mono tabular-nums">{formatINR(previewCalc.totalInterest)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Processing + GST:</span>
                    <p className="text-base font-bold text-slate-200 font-mono tabular-nums">{formatINR(previewCalc.processingFee + previewCalc.gstAmount)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Net Borrower Payout:</span>
                    <p className="text-base font-bold text-emerald-400 font-mono tabular-nums">{formatINR(previewCalc.netDisbursedAmount)}</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow-lg shadow-blue-900/30"
                >
                  Submit for Credit Assessment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Disburse Modal */}
      {showDisburseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6">
            <h3 className="text-base font-bold text-white mb-2">Confirm Loan Disbursement Payout</h3>
            <p className="text-xs text-slate-400 mb-4">
              Disbursing loan <strong>{showDisburseModal.loanNo}</strong> for <strong>{showDisburseModal.customerName}</strong>.
            </p>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-1 mb-4">
              <div className="flex justify-between">
                <span className="text-slate-400">Principal Sanctioned:</span>
                <span className="font-mono text-white tabular-nums">{formatINR(showDisburseModal.principal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Deductions (Fee + GST):</span>
                <span className="font-mono text-red-400 tabular-nums">-{formatINR(showDisburseModal.processingFeeAmount + showDisburseModal.gstAmount)}</span>
              </div>
              <div className="flex justify-between font-bold pt-1 border-t border-slate-800 text-emerald-400">
                <span>Net Transfer Amount:</span>
                <span className="font-mono text-sm tabular-nums">{formatINR(showDisburseModal.netDisbursedAmount)}</span>
              </div>
            </div>

            <div className="space-y-3 text-xs mb-6">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Disbursement Mode</label>
                <select
                  value={disburseMode}
                  onChange={(e) => setDisburseMode(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                >
                  <option value="bank_transfer">Direct Bank Transfer (NEFT/RTGS)</option>
                  <option value="imps">Instant IMPS to Account</option>
                  <option value="cash">Cash Payout from Vault</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Bank Reference / UTR Number</label>
                <input
                  type="text"
                  value={disburseRefNo}
                  onChange={(e) => setDisburseRefNo(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowDisburseModal(null)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDisburse}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-900/30"
              >
                Authorize & Disburse
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loan Details & Passbook Modal */}
      {selectedLoan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div id="printable-loan-passbook" className="print-modal-light relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-800/80 border-b border-slate-700/60">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span>Passbook & Repayment Ledger</span>
                  <span className="font-mono text-blue-400">({selectedLoan.loanNo})</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Borrower: <strong>{selectedLoan.customerName}</strong> · Sanctioned: {formatINR(selectedLoan.principal)}
                </p>
              </div>
              <button onClick={() => setSelectedLoan(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-300">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Total Paid</span>
                  <p className="text-base font-bold text-emerald-400 font-mono tabular-nums">{formatINR(selectedLoan.totalPaidAmount || 0)}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Remaining Principal</span>
                  <p className="text-base font-bold text-white font-mono tabular-nums">{formatINR(selectedLoan.remainingPrincipal)}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Installments</span>
                  <p className="text-base font-bold text-slate-200 font-mono tabular-nums">{selectedLoan.emiSchedule.filter(i => i.status === 'paid').length} / {selectedLoan.tenure}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Status</span>
                  <p className="text-base font-bold text-blue-400 capitalize">{selectedLoan.status}</p>
                </div>
              </div>

              {/* Installment Schedule Table */}
              <div className="overflow-x-auto border border-slate-800 rounded-xl">
                <table className="w-full text-left">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="p-2.5">#</th>
                      <th className="p-2.5">Due Date</th>
                      <th className="p-2.5 text-right">Principal</th>
                      <th className="p-2.5 text-right">Interest</th>
                      <th className="p-2.5 text-right">EMI Total</th>
                      <th className="p-2.5 text-right">Balance</th>
                      <th className="p-2.5 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300">
                    {selectedLoan.emiSchedule.map((inst) => (
                      <tr key={inst.installmentNo} className="hover:bg-slate-800/40">
                        <td className="p-2.5 font-mono font-bold text-blue-400">#{inst.installmentNo}</td>
                        <td className="p-2.5">{formatDateIndian(inst.dueDate)}</td>
                        <td className="p-2.5 text-right font-mono tabular-nums">₹{inst.principalComponent.toLocaleString('en-IN')}</td>
                        <td className="p-2.5 text-right font-mono tabular-nums">₹{inst.interestComponent.toLocaleString('en-IN')}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-white tabular-nums">₹{inst.emiAmount.toLocaleString('en-IN')}</td>
                        <td className="p-2.5 text-right font-mono text-slate-400 tabular-nums">₹{inst.remainingBalance.toLocaleString('en-IN')}</td>
                        <td className="p-2.5 text-center">
                          <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded capitalize ${
                            inst.status === 'paid' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                            inst.status === 'overdue' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                            'bg-slate-800 text-slate-300'
                          }`}>
                            {inst.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-between p-4 bg-slate-900 border-t border-slate-800">
              <button
                onClick={() =>
                  triggerInstantPrint('#printable-loan-passbook', {
                    title: `Passbook_${selectedLoan.loanNo}`,
                    pageSize: 'a4-full',
                    withGoldBorder: true
                  })
                }
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-blue-400" />
                <span>Print Passbook</span>
              </button>
              <button
                onClick={() => setSelectedLoan(null)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
