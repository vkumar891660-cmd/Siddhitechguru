import React, { useState } from 'react';
import { 
  FileSpreadsheet, 
  Plus, 
  Search, 
  CheckCircle, 
  X, 
  Printer, 
  BadgeIndianRupee, 
  Users, 
  Building, 
  ShieldCheck,
  FileText,
  Camera,
  Trash2
} from 'lucide-react';
import { Customer, Loan, Center, Group, AppSettings } from '../types';
import { formatINR, formatDateIndian } from '../utils/finance';
import { resizeImageFileToDataUrl } from '../utils/image';
import { triggerInstantPrint } from '../utils/print';
import siddhiEmblem from '../assets/images/siddhi_finance_emblem_1798364379375.jpg';

export interface LoanProposal {
  id: string;
  proposalNo: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  village: string;
  centerId: string;
  centerName: string;
  loanProduct: string;
  requestedAmount: number;
  tenure: number;
  frequency: 'weekly' | 'monthly';
  purpose: string;
  monthlyIncome: number;
  monthlyExpenses: number;
  existingLiabilities: number;
  netDisposable: number;
  recommendation: 'strongly_recommended' | 'recommended' | 'hold' | 'rejected';
  fieldOfficerName: string;
  status: 'pending_review' | 'approved' | 'converted_to_loan' | 'rejected';
  submissionDate: string;
  notes: string;
  photoUrl?: string;
}

interface ProposalFormViewProps {
  customers: Customer[];
  centers: Center[];
  groups: Group[];
  loans: Loan[];
  settings: AppSettings;
  onSaveLoan: (loan: Loan) => void;
  onSaveCustomer?: (customer: Customer) => void;
}

export const ProposalFormView: React.FC<ProposalFormViewProps> = ({
  customers,
  centers,
  settings,
  onSaveLoan,
  onSaveCustomer
}) => {
  const [proposals, setProposals] = useState<LoanProposal[]>(() => {
    const saved = localStorage.getItem('siddhi_loan_proposals');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* fallback */ }
    }
    return [
      {
        id: 'prop-1',
        proposalNo: 'PROP-2026-001',
        customerId: customers[0]?.customerId || 'CUST-2026-001',
        customerName: customers[0]?.name || 'Sunita Devi',
        customerMobile: customers[0]?.mobile || '9876543210',
        village: customers[0]?.village || 'Rampur Bujurg',
        centerId: centers[0]?.id || 'c-1',
        centerName: centers[0]?.name || 'Kendra 01 - Ramgarh',
        loanProduct: 'JLG Micro Loan',
        requestedAmount: 50000,
        tenure: 50,
        frequency: 'weekly',
        purpose: 'Dairy Buffalo Purchase & Fodder',
        monthlyIncome: 25000,
        monthlyExpenses: 9000,
        existingLiabilities: 2000,
        netDisposable: 14000,
        recommendation: 'strongly_recommended',
        fieldOfficerName: 'Pooja Verma',
        status: 'pending_review',
        submissionDate: new Date().toISOString().split('T')[0],
        notes: 'Borrower has good moral character and active dairy business.'
      }
    ];
  });

  const [showModal, setShowModal] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState<LoanProposal | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'pending_review' | 'approved' | 'converted_to_loan'>('all');

  // Form State
  const [formCustId, setFormCustId] = useState(customers[0]?.id || '');
  const [formProduct, setFormProduct] = useState('JLG Micro Loan');
  const [formAmount, setFormAmount] = useState(40000);
  const [formTenure, setFormTenure] = useState(50);
  const [formFreq, setFormFreq] = useState<'weekly' | 'monthly'>('weekly');
  const [formPurpose, setFormPurpose] = useState('Grocery Store Expansion');
  const [formIncome, setFormIncome] = useState(24000);
  const [formExpenses, setFormExpenses] = useState(8500);
  const [formLiabilities, setFormLiabilities] = useState(1500);
  const [formRecommendation, setFormRecommendation] = useState<'strongly_recommended' | 'recommended' | 'hold' | 'rejected'>('strongly_recommended');
  const [formNotes, setFormNotes] = useState('Verified residence and business setup. Fully eligible.');
  const [formPhotoUrl, setFormPhotoUrl] = useState<string>(customers[0]?.photoUrl || '');

  const handleProposalPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 320, 0.82);
      setFormPhotoUrl(dataUrl);
    } catch (err) {
      console.error('Failed to process applicant photo:', err);
    }
  };

  const handleSaveProposal = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find(c => c.id === formCustId) || customers[0];
    if (!cust) return;

    const netDisp = Number(formIncome) - Number(formExpenses) - Number(formLiabilities);

    // Sync uploaded photo onto the Customer record so it automatically prints on the Loan Passbook
    if (formPhotoUrl && onSaveCustomer && formPhotoUrl !== cust.photoUrl) {
      onSaveCustomer({ ...cust, photoUrl: formPhotoUrl });
    }

    const newProp: LoanProposal = {
      id: 'prop-' + Date.now(),
      proposalNo: `PROP-2026-${String(proposals.length + 1).padStart(3, '0')}`,
      customerId: cust.customerId,
      customerName: cust.name,
      customerMobile: cust.mobile,
      village: cust.village,
      centerId: cust.centerId || centers[0]?.id || '',
      centerName: centers.find(c => c.id === cust.centerId)?.name || 'Kendra 01',
      loanProduct: formProduct,
      requestedAmount: Number(formAmount),
      tenure: Number(formTenure),
      frequency: formFreq,
      purpose: formPurpose,
      monthlyIncome: Number(formIncome),
      monthlyExpenses: Number(formExpenses),
      existingLiabilities: Number(formLiabilities),
      netDisposable: netDisp,
      recommendation: formRecommendation,
      fieldOfficerName: 'Pooja Verma',
      status: 'pending_review',
      submissionDate: new Date().toISOString().split('T')[0],
      notes: formNotes,
      photoUrl: formPhotoUrl || cust.photoUrl
    };

    const updated = [newProp, ...proposals];
    setProposals(updated);
    localStorage.setItem('siddhi_loan_proposals', JSON.stringify(updated));
    setShowModal(false);
  };

  const handleApproveProposal = (propId: string) => {
    const updated = proposals.map(p => p.id === propId ? { ...p, status: 'approved' as const } : p);
    setProposals(updated);
    localStorage.setItem('siddhi_loan_proposals', JSON.stringify(updated));
  };

  const handleConvertToLoan = (prop: LoanProposal) => {
    const cust = customers.find(c => c.customerId === prop.customerId) || customers[0];
    const principal = prop.requestedAmount;
    const rate = 18; // 18% p.a.
    const tenure = prop.tenure;
    const isWeekly = prop.frequency === 'weekly';
    const totalInterest = Math.round((principal * (rate / 100) * (tenure / (isWeekly ? 52 : 12))));
    const totalRepayable = principal + totalInterest;
    const emiAmount = Math.round(totalRepayable / tenure);

    const newLoan: Loan = {
      id: 'loan-' + Date.now(),
      loanNo: `LN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      customerId: cust?.id || 'cust-1',
      customerName: prop.customerName,
      customerMobile: prop.customerMobile,
      customerVillage: prop.village,
      branchId: 'br-1',
      branchName: 'Kushinagar Main Branch',
      loanProduct: prop.loanProduct as any,
      principal: principal,
      interestRate: rate,
      interestType: 'reducing',
      tenure: tenure,
      frequency: prop.frequency,
      processingFeePercent: 1.5,
      processingFeeAmount: Math.round(principal * 0.015),
      gstAmount: Math.round(principal * 0.015 * 0.18),
      insuranceAmount: 250,
      netDisbursedAmount: principal - Math.round(principal * 0.015) - Math.round(principal * 0.015 * 0.18) - 250,
      totalInterest: totalInterest,
      totalRepayable: totalRepayable,
      emiAmount: emiAmount,
      remainingPrincipal: principal,
      totalPaidAmount: 0,
      emiSchedule: [],
      status: 'under_verification',
      appliedDate: new Date().toISOString().split('T')[0],
      purpose: prop.purpose,
      guarantorName: cust?.nomineeName || 'Spouse',
      guarantorMobile: cust?.nomineeMobile || prop.customerMobile,
      guarantorRelation: cust?.nomineeRelation || 'Spouse',
      guarantorAadhaar: '987654321012',
      loanOfficerName: prop.fieldOfficerName
    };

    onSaveLoan(newLoan);

    const updated = proposals.map(p => p.id === prop.id ? { ...p, status: 'converted_to_loan' as const } : p);
    setProposals(updated);
    localStorage.setItem('siddhi_loan_proposals', JSON.stringify(updated));
    alert(`Proposal ${prop.proposalNo} successfully converted into active loan application ${newLoan.loanNo}!`);
  };

  const filteredProposals = proposals.filter(p => activeTab === 'all' || p.status === activeTab);

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-amber-400" />
            <span>Loan Proposal Form Entry & Appraisal Hub</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Record pre-approval loan proposals, household budget appraisals, field officer recommendations, and convert approved proposals into active loan accounts.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-900/30 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Proposal Form Entry</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl text-xs font-semibold overflow-x-auto w-fit">
        {[
          { id: 'all', label: `All Proposals (${proposals.length})` },
          { id: 'pending_review', label: `Pending Review (${proposals.filter(p => p.status === 'pending_review').length})` },
          { id: 'approved', label: `Approved (${proposals.filter(p => p.status === 'approved').length})` },
          { id: 'converted_to_loan', label: `Converted to Loans (${proposals.filter(p => p.status === 'converted_to_loan').length})` }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
              activeTab === tab.id ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Proposals Table */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px] bg-slate-950/50">
                <th className="py-3 px-3 font-semibold">Proposal #</th>
                <th className="py-3 px-3 font-semibold">Borrower Name</th>
                <th className="py-3 px-3 font-semibold">Product & Purpose</th>
                <th className="py-3 px-3 font-semibold text-right">Requested (₹)</th>
                <th className="py-3 px-3 font-semibold text-right">Net Disposable</th>
                <th className="py-3 px-3 font-semibold">Recommendation</th>
                <th className="py-3 px-3 font-semibold">Status</th>
                <th className="py-3 px-3 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredProposals.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No loan proposals found in this category.
                  </td>
                </tr>
              ) : (
                filteredProposals.map(prop => (
                  <tr key={prop.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-amber-400">{prop.proposalNo}</td>
                    <td className="py-3 px-3 font-semibold text-white">
                      {prop.customerName}
                      <span className="block text-[10px] text-slate-400">{prop.village} · {prop.customerMobile}</span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-bold text-slate-200">{prop.loanProduct}</span>
                      <span className="block text-[10px] text-slate-400">{prop.purpose}</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-white tabular-nums">
                      {formatINR(prop.requestedAmount)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400 tabular-nums">
                      {formatINR(prop.netDisposable)}/m
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        prop.recommendation === 'strongly_recommended' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                        prop.recommendation === 'recommended' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                        'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}>
                        {prop.recommendation.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold capitalize ${
                        prop.status === 'approved' ? 'bg-emerald-500/20 text-emerald-300' :
                        prop.status === 'converted_to_loan' ? 'bg-indigo-500/20 text-indigo-300' :
                        'bg-amber-500/20 text-amber-300'
                      }`}>
                        {prop.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setSelectedProposal(prop)}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[11px] font-bold"
                        >
                          View Form
                        </button>
                        {prop.status === 'pending_review' && (
                          <button
                            onClick={() => handleApproveProposal(prop.id)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold"
                          >
                            Approve
                          </button>
                        )}
                        {prop.status === 'approved' && (
                          <button
                            onClick={() => handleConvertToLoan(prop)}
                            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[11px] font-bold"
                          >
                            Convert to Loan
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Proposal Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-800/80 border-b border-slate-700">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-amber-400" />
                <span>New Loan Proposal Form Entry</span>
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProposal} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Select Customer / Applicant *</label>
                <select
                  value={formCustId}
                  onChange={(e) => {
                    setFormCustId(e.target.value);
                    const c = customers.find(item => item.id === e.target.value);
                    if (c) {
                      if (c.monthlyIncome) {
                        setFormIncome(c.monthlyIncome);
                        setFormExpenses(Math.round(c.monthlyIncome * 0.35));
                      }
                      setFormPhotoUrl(c.photoUrl || '');
                    }
                  }}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-semibold"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.customerId}) - {c.village} - Income: {formatINR(c.monthlyIncome)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Client Photo Upload inside Proposal Form (auto-syncs to Customer & Loan Passbook) */}
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center gap-4">
                <div className="w-16 h-20 rounded-lg border-2 border-dashed border-slate-700 bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center">
                  {formPhotoUrl ? (
                    <img src={formPhotoUrl} alt="Applicant" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-5 h-5 text-slate-600" />
                  )}
                </div>
                <div className="flex-1 space-y-1.5">
                  <h4 className="text-xs font-bold text-white">Attach Client Photo (Auto-prints on Passbook)</h4>
                  <p className="text-[10px] text-slate-400">
                    Uploading here saves automatically to the customer profile and prints on the Client Loan Passbook.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[11px] font-bold cursor-pointer">
                      <Camera className="w-3.5 h-3.5" />
                      <span>{formPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                      <input type="file" accept="image/*" onChange={handleProposalPhotoUpload} className="hidden" />
                    </label>
                    {formPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setFormPhotoUrl('')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white rounded-lg text-[11px] font-bold border border-rose-500/30 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Loan Product Type</label>
                  <select
                    value={formProduct}
                    onChange={(e) => setFormProduct(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                  >
                    <option value="JLG Micro Loan">JLG Micro Loan</option>
                    <option value="Individual Business Loan">Individual Business Loan</option>
                    <option value="Livestock / Dairy Loan">Livestock / Dairy Loan</option>
                    <option value="Small Enterprise Loan">Small Enterprise Loan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Requested Loan Amount (₹) *</label>
                  <input
                    type="number"
                    min={5000}
                    max={200000}
                    step={1000}
                    value={formAmount}
                    onChange={(e) => setFormAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Tenure (No. of Installments)</label>
                  <input
                    type="number"
                    value={formTenure}
                    onChange={(e) => setFormTenure(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Repayment Frequency</label>
                  <select
                    value={formFreq}
                    onChange={(e) => setFormFreq(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                  >
                    <option value="weekly">Weekly Installments</option>
                    <option value="monthly">Monthly Installments</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">Loan Purpose / Business Activity</label>
                  <input
                    type="text"
                    value={formPurpose}
                    onChange={(e) => setFormPurpose(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Gross Monthly Household Income (₹)</label>
                  <input
                    type="number"
                    value={formIncome}
                    onChange={(e) => setFormIncome(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Household Living Expenses (₹)</label>
                  <input
                    type="number"
                    value={formExpenses}
                    onChange={(e) => setFormExpenses(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Existing MFI / Loan Installments (₹)</label>
                  <input
                    type="number"
                    value={formLiabilities}
                    onChange={(e) => setFormLiabilities(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Field Officer Recommendation</label>
                  <select
                    value={formRecommendation}
                    onChange={(e) => setFormRecommendation(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-semibold"
                  >
                    <option value="strongly_recommended">Strongly Recommended</option>
                    <option value="recommended">Recommended</option>
                    <option value="hold">Hold for Further Verification</option>
                    <option value="rejected">Reject</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">Field Appraisal Notes</label>
                  <textarea
                    rows={2}
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow-md shadow-blue-900/30"
                >
                  Save Proposal Form
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Proposal Modal / Printable Form */}
      {selectedProposal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div id="printable-proposal-sheet" className="relative w-full max-w-2xl bg-white text-slate-900 rounded-3xl shadow-2xl p-8 space-y-4 border-[6px] border-double border-amber-600 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-900">
                  <img 
                    src={siddhiEmblem} 
                    alt="Logo" 
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h3 className="text-base font-black uppercase text-slate-950">{settings.companyName}</h3>
                  <p className="text-xs font-bold text-slate-600">Official Loan Proposal & Household Appraisal Form</p>
                </div>
              </div>
              <button onClick={() => setSelectedProposal(null)} className="no-print p-2 text-slate-500 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between font-mono font-bold border-b border-slate-200 pb-2">
                <span>PROPOSAL REF: {selectedProposal.proposalNo}</span>
                <span>DATE: {formatDateIndian(selectedProposal.submissionDate)}</span>
              </div>

              <div className="flex items-stretch justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex-1 grid grid-cols-2 gap-2">
                  <div><span className="font-semibold text-slate-600">Applicant Name:</span> <span className="font-bold text-slate-950">{selectedProposal.customerName}</span></div>
                  <div><span className="font-semibold text-slate-600">Customer ID:</span> <span className="font-mono">{selectedProposal.customerId}</span></div>
                  <div><span className="font-semibold text-slate-600">Mobile Number:</span> <span className="font-mono">+91 {selectedProposal.customerMobile}</span></div>
                  <div><span className="font-semibold text-slate-600">Village / Center:</span> <span>{selectedProposal.village} ({selectedProposal.centerName})</span></div>
                </div>
                {(selectedProposal.photoUrl || customers.find(c => c.customerId === selectedProposal.customerId)?.photoUrl) && (
                  <div className="w-16 h-20 rounded border border-slate-400 bg-white overflow-hidden shrink-0">
                    <img
                      src={selectedProposal.photoUrl || customers.find(c => c.customerId === selectedProposal.customerId)?.photoUrl}
                      alt={selectedProposal.customerName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div><span className="font-semibold text-slate-600">Loan Product:</span> <span className="font-bold">{selectedProposal.loanProduct}</span></div>
                <div><span className="font-semibold text-slate-600">Requested Amount:</span> <span className="font-mono font-bold text-blue-900">{formatINR(selectedProposal.requestedAmount)}</span></div>
                <div><span className="font-semibold text-slate-600">Tenure & Frequency:</span> <span className="capitalize">{selectedProposal.tenure} {selectedProposal.frequency}</span></div>
                <div><span className="font-semibold text-slate-600">Business Purpose:</span> <span>{selectedProposal.purpose}</span></div>
              </div>

              <table className="w-full border border-slate-300 text-left text-xs">
                <tbody className="divide-y divide-slate-300">
                  <tr className="bg-slate-50">
                    <td className="p-2 border-r border-slate-300 font-semibold w-2/3">Gross Monthly Household Income</td>
                    <td className="p-2 font-bold font-mono text-emerald-900">{formatINR(selectedProposal.monthlyIncome)}</td>
                  </tr>
                  <tr>
                    <td className="p-2 border-r border-slate-300 font-semibold">Less: Monthly Living Expenses</td>
                    <td className="p-2 font-mono text-rose-700">-{formatINR(selectedProposal.monthlyExpenses)}</td>
                  </tr>
                  <tr className="bg-slate-50">
                    <td className="p-2 border-r border-slate-300 font-semibold">Less: Existing MFI Installments</td>
                    <td className="p-2 font-mono text-rose-700">-{formatINR(selectedProposal.existingLiabilities)}</td>
                  </tr>
                  <tr className="bg-blue-50 font-bold">
                    <td className="p-2 border-r border-slate-300">Net Disposable Monthly Income</td>
                    <td className="p-2 font-mono text-blue-950">{formatINR(selectedProposal.netDisposable)}</td>
                  </tr>
                </tbody>
              </table>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <p className="font-semibold text-slate-700">Field Officer Appraisal & Recommendation:</p>
                <p className="font-bold uppercase text-emerald-800">{selectedProposal.recommendation.replace('_', ' ')}</p>
                <p className="text-slate-600 italic">"{selectedProposal.notes}"</p>
              </div>

              <div className="flex justify-between items-end pt-12 border-t border-slate-300 mt-6">
                <div className="text-center">
                  <div className="w-36 border-b border-slate-400 mb-1"></div>
                  <p className="font-bold text-[11px]">Field Officer Signature</p>
                </div>
                <div className="text-center">
                  <div className="w-36 border-b border-slate-400 mb-1"></div>
                  <p className="font-bold text-[11px]">Branch Manager Approval</p>
                </div>
              </div>
            </div>

            <div className="no-print flex justify-end gap-2 pt-4 border-t border-slate-200">
              <button
                onClick={() =>
                  triggerInstantPrint('#printable-proposal-sheet', {
                    title: `Proposal_${selectedProposal.proposalNo}`,
                    pageSize: 'a4-full',
                    withGoldBorder: true
                  })
                }
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Proposal Form</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
