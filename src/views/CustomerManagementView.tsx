import React, { useRef, useState } from 'react';
import {
  Users,
  Search,
  Plus,
  Filter,
  Eye,
  Edit,
  Trash2,
  X,
  Phone,
  MapPin,
  UserCheck,
  ShieldCheck,
  Camera,
  Download,
  FileSpreadsheet,
  BadgeIndianRupee,
  CheckCircle
} from 'lucide-react';
import { Customer, Loan, Center, Group, AppSettings, PaymentFrequency } from '../types';
import { formatINR, formatDateIndian } from '../utils/finance';
import { translations } from '../utils/translations';
import { resizeImageFileToDataUrl } from '../utils/image';
import { triggerInstantPrint } from '../utils/print';
import siddhiEmblem from '../assets/images/siddhi_finance_emblem_1798364379375.jpg';

interface CustomerManagementViewProps {
  customers: Customer[];
  loans: Loan[];
  centers: Center[];
  groups: Group[];
  settings: AppSettings;
  onSaveCustomer: (customer: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  onOpenNewLoanForCustomer: (customerId: string) => void;
}

export const CustomerManagementView: React.FC<CustomerManagementViewProps> = ({
  customers,
  loans,
  centers,
  settings,
  onSaveCustomer,
  onOpenNewLoanForCustomer
}) => {
  const t = translations[settings.language || 'en'];
  const isHi = settings.language === 'hi';
  const todayStr = new Date().toISOString().split('T')[0];

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCenter, setSelectedCenter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [viewCustomer, setViewCustomer] = useState<Customer | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [pdfTargetCustomer, setPdfTargetCustomer] = useState<Customer | null>(null);
  const [successNotice, setSuccessNotice] = useState('');

  const proposalPdfRef = useRef<HTMLDivElement | null>(null);

  // Unified Form State: Client KYC + Loan Proposal & Household Appraisal
  const [formData, setFormData] = useState<Partial<Customer>>({
    name: '',
    fatherOrHusbandName: '',
    mobile: '',
    alternateMobile: '',
    dob: '1990-01-01',
    gender: 'female',
    address: '',
    village: '',
    postOffice: '',
    district: 'Kushinagar',
    state: 'Uttar Pradesh',
    pinCode: '274402',
    occupation: 'Micro Business / General Store',
    monthlyIncome: 22000,
    familyMembersCount: 4,
    nomineeName: '',
    nomineeRelation: 'Husband',
    nomineeMobile: '',
    bankAccountNo: '',
    ifscCode: 'SBIN0001248',
    bankName: 'State Bank of India',
    aadhaarNo: '',
    panNo: '',
    status: 'active',
    branchId: 'br-1',
    centerId: centers[0]?.id || '',
    // Proposal fields
    proposalNo: '',
    loanProduct: 'JLG Micro Loan',
    requestedAmount: 40000,
    requestedTenure: 52,
    requestedFrequency: 'weekly',
    loanPurpose: 'Retail / Kirana Expansion',
    monthlyExpenses: 11000,
    existingLiabilities: 0,
    officerRecommendation: 'recommended',
    fieldOfficerName: 'Pooja Verma',
    proposalNotes: ''
  });

  const handleOpenAdd = () => {
    const nextIdx = customers.length + 1;
    const nextId = `CUST-2026-${String(nextIdx).padStart(3, '0')}`;
    const nextPropNo = `PROP-2026-${String(nextIdx).padStart(3, '0')}`;
    setFormData({
      customerId: nextId,
      proposalNo: nextPropNo,
      name: '',
      fatherOrHusbandName: '',
      mobile: '',
      alternateMobile: '',
      dob: '1990-01-01',
      gender: 'female',
      address: '',
      village: 'Rampur Bujurg',
      postOffice: 'Kasia',
      district: 'Kushinagar',
      state: 'Uttar Pradesh',
      pinCode: '274402',
      occupation: 'Retail & Grocery Shop',
      monthlyIncome: 22000,
      familyMembersCount: 4,
      nomineeName: '',
      nomineeRelation: 'Husband',
      nomineeMobile: '',
      bankAccountNo: '',
      ifscCode: 'SBIN0001248',
      bankName: 'State Bank of India',
      aadhaarNo: '',
      panNo: '',
      photoUrl: '',
      status: 'active',
      branchId: 'br-1',
      centerId: centers[0]?.id || '',
      loanProduct: 'JLG Micro Loan',
      requestedAmount: 40000,
      requestedTenure: 52,
      requestedFrequency: 'weekly',
      loanPurpose: 'Kirana Store / Dairy / Micro Business',
      monthlyExpenses: 11000,
      existingLiabilities: 0,
      officerRecommendation: 'recommended',
      fieldOfficerName: 'Pooja Verma',
      proposalNotes: 'Verified household income and KYC originals at center visit.'
    });
    setEditingCustomer(null);
    setShowAddModal(true);
  };

  const handleOpenEdit = (customer: Customer) => {
    setFormData({
      ...customer,
      proposalNo: customer.proposalNo || `PROP-${customer.customerId}`,
      loanProduct: customer.loanProduct || 'JLG Micro Loan',
      requestedAmount: customer.requestedAmount ?? 40000,
      requestedTenure: customer.requestedTenure ?? 52,
      requestedFrequency: customer.requestedFrequency || 'weekly',
      loanPurpose: customer.loanPurpose || customer.occupation || '',
      monthlyExpenses: customer.monthlyExpenses ?? 10000,
      existingLiabilities: customer.existingLiabilities ?? 0,
      officerRecommendation: customer.officerRecommendation || 'recommended',
      fieldOfficerName: customer.fieldOfficerName || 'Pooja Verma',
      proposalNotes: customer.proposalNotes || ''
    });
    setEditingCustomer(customer);
    setShowAddModal(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 320, 0.82);
      setFormData(prev => ({ ...prev, photoUrl: dataUrl }));
    } catch (err) {
      console.error('Failed to process client photo:', err);
    }
  };

  const downloadCustomerProposalPdf = (cust: Customer) => {
    setPdfTargetCustomer(cust);
    // Allow React one render cycle to populate the hidden A4 sheet with this customer's full data
    window.setTimeout(() => {
      triggerInstantPrint(proposalPdfRef.current, {
        title: `Proposal_Registration_${cust.customerId}_${cust.name}`,
        pageSize: 'a4-full',
        withGoldBorder: true
      });
    }, 80);
  };

  const saveAndOptionallyPdf = (downloadPdfAfterSave: boolean) => {
    if (!formData.name || !formData.mobile) return;

    const customerToSave: Customer = {
      id: editingCustomer?.id || 'cust-' + Date.now(),
      customerId: formData.customerId || `CUST-2026-${String(customers.length + 1).padStart(3, '0')}`,
      name: formData.name,
      fatherOrHusbandName: formData.fatherOrHusbandName || '',
      mobile: formData.mobile,
      alternateMobile: formData.alternateMobile || '',
      dob: formData.dob || '1990-01-01',
      gender: (formData.gender as 'female' | 'male' | 'other') || 'female',
      address: formData.address || '',
      village: formData.village || 'Kushinagar',
      postOffice: formData.postOffice || 'Kasia',
      district: formData.district || 'Kushinagar',
      state: formData.state || 'Uttar Pradesh',
      pinCode: formData.pinCode || '274402',
      occupation: formData.occupation || 'Micro Business',
      monthlyIncome: Number(formData.monthlyIncome) || 0,
      familyMembersCount: Number(formData.familyMembersCount) || 4,
      nomineeName: formData.nomineeName || '',
      nomineeRelation: formData.nomineeRelation || 'Husband',
      nomineeMobile: formData.nomineeMobile || '',
      bankAccountNo: formData.bankAccountNo || '',
      ifscCode: formData.ifscCode || 'SBIN0001248',
      bankName: formData.bankName || 'State Bank of India',
      aadhaarNo: formData.aadhaarNo || 'XXXX-XXXX-1234',
      panNo: formData.panNo || '',
      photoUrl: formData.photoUrl !== undefined ? formData.photoUrl : editingCustomer?.photoUrl,
      status: (formData.status as 'active' | 'inactive' | 'blocked') || 'active',
      createdAt: editingCustomer?.createdAt || todayStr,
      branchId: formData.branchId || 'br-1',
      centerId: formData.centerId,
      groupId: formData.groupId,
      // Integrated Loan Proposal fields
      proposalNo: formData.proposalNo || `PROP-2026-${String(customers.length + 1).padStart(3, '0')}`,
      loanProduct: formData.loanProduct || 'JLG Micro Loan',
      requestedAmount: Number(formData.requestedAmount) || 0,
      requestedTenure: Number(formData.requestedTenure) || 52,
      requestedFrequency: (formData.requestedFrequency as PaymentFrequency) || 'weekly',
      loanPurpose: formData.loanPurpose || formData.occupation || '',
      monthlyExpenses: Number(formData.monthlyExpenses) || 0,
      existingLiabilities: Number(formData.existingLiabilities) || 0,
      officerRecommendation: formData.officerRecommendation || 'recommended',
      fieldOfficerName: formData.fieldOfficerName || 'Pooja Verma',
      proposalNotes: formData.proposalNotes || ''
    };

    onSaveCustomer(customerToSave);
    setShowAddModal(false);
    setSuccessNotice(
      isHi
        ? `${customerToSave.name} का पंजीकरण एवं प्रस्ताव फॉर्म (${customerToSave.proposalNo}) सफलतापूर्वक सहेजा गया!`
        : `Client ${customerToSave.name} & Proposal (${customerToSave.proposalNo}) saved successfully!`
    );
    window.setTimeout(() => setSuccessNotice(''), 4500);

    if (downloadPdfAfterSave) {
      downloadCustomerProposalPdf(customerToSave);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveAndOptionallyPdf(true);
  };

  // Auto-calculated disposable income inside form
  const formNetDisposable =
    Number(formData.monthlyIncome || 0) -
    Number(formData.monthlyExpenses || 0) -
    Number(formData.existingLiabilities || 0);

  // Filtered customers
  const filteredCustomers = customers.filter(c => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.customerId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.mobile.includes(searchTerm) ||
      c.village.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.aadhaarNo.includes(searchTerm);

    const matchesCenter = selectedCenter === 'all' || c.centerId === selectedCenter;
    return matchesSearch && matchesCenter;
  });

  const activePdfCust = pdfTargetCustomer || viewCustomer;
  const activePdfCenter = centers.find(c => c.id === activePdfCust?.centerId);
  const activePdfNetDisposable =
    Number(activePdfCust?.monthlyIncome || 0) -
    Number(activePdfCust?.monthlyExpenses || 0) -
    Number(activePdfCust?.existingLiabilities || 0);

  return (
    <div className="space-y-5">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-400" />
            <span>{isHi ? 'नया ग्राहक पंजीकरण एवं प्रस्ताव फॉर्म' : 'Client Registration, KYC & Proposal Form'}</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {isHi
              ? 'ग्राहक KYC, फोटो और ऋण प्रस्ताव विवरण यहीं भरें और सीधे A4 PDF डाउनलोड करें।'
              : 'Register clients with KYC, photo, and complete Loan Proposal Appraisal — download full A4 PDF in one click.'}
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-lg shadow-blue-900/30 transition-all hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isHi ? 'नया ग्राहक + प्रस्ताव फॉर्म' : 'New Client & Proposal'}</span>
        </button>
      </div>

      {successNotice && (
        <div className="px-4 py-3 rounded-xl bg-emerald-600/20 border border-emerald-500/50 text-emerald-200 text-xs font-bold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successNotice}</span>
          </div>
          <button onClick={() => setSuccessNotice('')} className="text-slate-300 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 shrink-0 hidden sm:inline" />
          <select
            value={selectedCenter}
            onChange={(e) => setSelectedCenter(e.target.value)}
            className="px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="all">All Kendras / Centers</option>
            {centers.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px] bg-slate-950/40">
                <th className="py-3 px-3 font-semibold">ID / Proposal</th>
                <th className="py-3 px-3 font-semibold">Name & Guardian</th>
                <th className="py-3 px-3 font-semibold">Contact & Village</th>
                <th className="py-3 px-3 font-semibold">Requested Loan</th>
                <th className="py-3 px-3 font-semibold">Aadhaar (UID)</th>
                <th className="py-3 px-3 font-semibold">Status</th>
                <th className="py-3 px-3 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No customers found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => {
                  const center = centers.find(c => c.id === cust.centerId);
                  const custLoans = loans.filter(l => l.customerId === cust.id);
                  const activeLoan = custLoans.find(l => l.status === 'active');

                  return (
                    <tr key={cust.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-3 font-mono font-bold text-blue-400 tabular-nums">
                        <div>{cust.customerId}</div>
                        {cust.proposalNo && (
                          <div className="text-[10px] text-amber-400 font-semibold">{cust.proposalNo}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-950 overflow-hidden shrink-0 flex items-center justify-center">
                            {cust.photoUrl ? (
                              <img src={cust.photoUrl} alt={cust.name} className="w-full h-full object-cover" />
                            ) : (
                              <Camera className="w-3.5 h-3.5 text-slate-600" />
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-white flex items-center gap-1.5 flex-wrap">
                              <span>{cust.name}</span>
                              {activeLoan && (
                                <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded font-semibold border border-emerald-500/20">
                                  Active Borrower
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {cust.gender === 'female' ? 'W/o' : 'S/o'}: {cust.fatherOrHusbandName}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1 text-slate-300 font-medium">
                          <Phone className="w-3 h-3 text-slate-500" />
                          <span>+91 {cust.mobile}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-slate-400">
                          <MapPin className="w-3 h-3 text-slate-500" />
                          <span>{cust.village}, {center?.name || cust.district}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        {cust.requestedAmount ? (
                          <div>
                            <div className="font-mono font-bold text-amber-400 tabular-nums">{formatINR(cust.requestedAmount)}</div>
                            <div className="text-[10px] text-slate-400">{cust.loanProduct || 'JLG Micro Loan'}</div>
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-500">{cust.occupation}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-slate-300 tabular-nums">
                        <div className="flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                          <span>{cust.aadhaarNo}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 uppercase">{cust.panNo}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border capitalize ${
                          cust.status === 'active'
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                            : 'bg-slate-800 border-slate-700 text-slate-400'
                        }`}>
                          {cust.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => setViewCustomer(cust)}
                            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                            title="View Full Profile & Proposal"
                          >
                            <Eye className="w-4 h-4 text-blue-400" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(cust)}
                            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                            title="Edit Details & Proposal"
                          >
                            <Edit className="w-4 h-4 text-amber-400" />
                          </button>
                          <button
                            onClick={() => downloadCustomerProposalPdf(cust)}
                            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                            title="Download Full A4 Proposal PDF"
                          >
                            <Download className="w-4 h-4 text-emerald-400" />
                          </button>
                          <button
                            onClick={() => onOpenNewLoanForCustomer(cust.id)}
                            className="px-2 py-1 text-[11px] font-bold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-md transition-colors cursor-pointer"
                            title="Apply Loan for this customer"
                          >
                            + Loan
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

      {/* UNIFIED ADD / EDIT CUSTOMER + LOAN PROPOSAL MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-800/80 border-b border-slate-700/60">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-blue-400" />
                <span>
                  {editingCustomer
                    ? isHi ? 'ग्राहक एवं प्रस्ताव विवरण अपडेट करें' : 'Update Client KYC & Loan Proposal'
                    : isHi ? 'नया ग्राहक पंजीकरण एवं लोन प्रस्ताव फॉर्म' : 'New Client Registration & Loan Proposal Form'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {/* SECTION 1: PHOTO UPLOAD */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center gap-4">
                <div className="w-20 h-24 rounded-lg border-2 border-dashed border-slate-700 bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center">
                  {formData.photoUrl ? (
                    <img src={formData.photoUrl} alt="Client preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center px-1 text-[10px] text-slate-500">
                      <Camera className="w-5 h-5 mx-auto mb-1 text-slate-600" />
                      <span>Photo</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <div>
                    <h4 className="text-xs font-bold text-white">Client Passport Photo (Proposal PDF & Passbook)</h4>
                    <p className="text-[11px] text-slate-400">
                      Upload photo once — it auto-prints on both the A4 Proposal Form PDF and Client Loan Passbook.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[11px] font-bold cursor-pointer">
                      <Camera className="w-3.5 h-3.5" />
                      <span>{formData.photoUrl ? 'Change Photo' : 'Attach Photo'}</span>
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                    </label>
                    {formData.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, photoUrl: '' }))}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white rounded-lg text-[11px] font-bold border border-rose-500/30 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* SECTION 2: KYC & PERSONAL DETAILS */}
              <div className="space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-blue-400 flex items-center gap-1.5 pb-1.5 border-b border-slate-800">
                  <UserCheck className="w-4 h-4" />
                  <span>1. Client KYC, Bank & Nominee Details</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Customer Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sunita Devi"
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Father's / Husband's Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramcharan Yadav"
                      value={formData.fatherOrHusbandName || ''}
                      onChange={(e) => setFormData({ ...formData, fatherOrHusbandName: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Mobile Number (Primary) *</label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      placeholder="e.g. 9838123401"
                      value={formData.mobile || ''}
                      onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Alternate / WhatsApp Mobile</label>
                    <input
                      type="tel"
                      maxLength={10}
                      placeholder="e.g. 9451123401"
                      value={formData.alternateMobile || ''}
                      onChange={(e) => setFormData({ ...formData, alternateMobile: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={formData.dob || '1990-01-01'}
                      onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Gender</label>
                    <select
                      value={formData.gender || 'female'}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value as 'female' | 'male' | 'other' })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    >
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Aadhaar Card UID (12 Digits) *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 5824-9182-4819"
                      value={formData.aadhaarNo || ''}
                      onChange={(e) => setFormData({ ...formData, aadhaarNo: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">PAN Card Number</label>
                    <input
                      type="text"
                      maxLength={10}
                      placeholder="e.g. BKVPK1290F"
                      value={formData.panNo || ''}
                      onChange={(e) => setFormData({ ...formData, panNo: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white uppercase font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Village / Mohalla *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rampur Bujurg"
                      value={formData.village || ''}
                      onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Assigned Kendra / Center</label>
                    <select
                      value={formData.centerId || ''}
                      onChange={(e) => setFormData({ ...formData, centerId: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    >
                      {centers.map(c => (
                        <option key={c.id} value={c.id}>{c.name} ({c.village})</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-semibold mb-1">Full Address (Post / District / State / PIN)</label>
                    <input
                      type="text"
                      placeholder="House / Ward, Post Office, District, UP - 274402"
                      value={formData.address || ''}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Occupation / Livelihood</label>
                    <input
                      type="text"
                      placeholder="e.g. Dairy Buffalo & Milk Sales"
                      value={formData.occupation || ''}
                      onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Family Members Count</label>
                    <input
                      type="number"
                      min={1}
                      value={formData.familyMembersCount || 4}
                      onChange={(e) => setFormData({ ...formData, familyMembersCount: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Bank Name & A/c No</label>
                    <input
                      type="text"
                      placeholder="Bank Name, A/c: 30928172635"
                      value={formData.bankAccountNo || ''}
                      onChange={(e) => setFormData({ ...formData, bankAccountNo: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Bank IFSC Code</label>
                    <input
                      type="text"
                      placeholder="e.g. SBIN0001248"
                      value={formData.ifscCode || ''}
                      onChange={(e) => setFormData({ ...formData, ifscCode: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white uppercase font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Nominee Name & Relation</label>
                    <input
                      type="text"
                      placeholder="e.g. Ramcharan Yadav (Husband)"
                      value={formData.nomineeName || ''}
                      onChange={(e) => setFormData({ ...formData, nomineeName: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Nominee Mobile</label>
                    <input
                      type="tel"
                      placeholder="e.g. 9838123401"
                      value={formData.nomineeMobile || ''}
                      onChange={(e) => setFormData({ ...formData, nomineeMobile: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: INTEGRATED LOAN PROPOSAL & HOUSEHOLD APPRAISAL */}
              <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/30 space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 pb-1.5 border-b border-amber-500/20">
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>2. Loan Proposal & Household Appraisal (प्रस्ताव विवरण)</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Proposal Ref No</label>
                    <input
                      type="text"
                      value={formData.proposalNo || ''}
                      onChange={(e) => setFormData({ ...formData, proposalNo: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-amber-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Loan Product</label>
                    <select
                      value={formData.loanProduct || 'JLG Micro Loan'}
                      onChange={(e) => setFormData({ ...formData, loanProduct: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    >
                      <option value="JLG Micro Loan">JLG Micro Loan</option>
                      <option value="Individual Business Loan">Individual Business Loan</option>
                      <option value="Livestock / Dairy Loan">Livestock / Dairy Loan</option>
                      <option value="Small Enterprise Loan">Small Enterprise Loan</option>
                      <option value="Emergency Quick Loan">Emergency Quick Loan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Requested Loan Amount (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={formData.requestedAmount ?? ''}
                      onChange={(e) => setFormData({ ...formData, requestedAmount: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono font-bold"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">Tenure</label>
                      <input
                        type="number"
                        min={1}
                        value={formData.requestedTenure ?? 52}
                        onChange={(e) => setFormData({ ...formData, requestedTenure: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">Frequency</label>
                      <select
                        value={formData.requestedFrequency || 'weekly'}
                        onChange={(e) => setFormData({ ...formData, requestedFrequency: e.target.value as PaymentFrequency })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                      >
                        <option value="weekly">Weekly</option>
                        <option value="fortnightly">Fortnightly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-semibold mb-1">Loan Purpose (ऋण का उद्देश्य)</label>
                    <input
                      type="text"
                      placeholder="e.g. Buffalo purchase / Kirana stock expansion / Sewing unit"
                      value={formData.loanPurpose || ''}
                      onChange={(e) => setFormData({ ...formData, loanPurpose: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    />
                  </div>

                  {/* Household Cashflow Appraisal */}
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Monthly Household Income (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={formData.monthlyIncome ?? 0}
                      onChange={(e) => setFormData({ ...formData, monthlyIncome: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-emerald-400 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Monthly Household Expenses (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={formData.monthlyExpenses ?? 0}
                      onChange={(e) => setFormData({ ...formData, monthlyExpenses: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-rose-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Existing EMI / Liabilities (₹/month)</label>
                    <input
                      type="number"
                      min={0}
                      value={formData.existingLiabilities ?? 0}
                      onChange={(e) => setFormData({ ...formData, existingLiabilities: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-amber-300 font-mono"
                    />
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-700 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400">Net Disposable Income:</span>
                    <span className={`font-mono font-black text-sm tabular-nums ${formNetDisposable >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {formatINR(formNetDisposable)}/mo
                    </span>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Field Officer Name</label>
                    <input
                      type="text"
                      value={formData.fieldOfficerName || ''}
                      onChange={(e) => setFormData({ ...formData, fieldOfficerName: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Officer Recommendation</label>
                    <select
                      value={formData.officerRecommendation || 'recommended'}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          officerRecommendation: e.target.value as Customer['officerRecommendation']
                        })
                      }
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    >
                      <option value="strongly_recommended">Strongly Recommended</option>
                      <option value="recommended">Recommended</option>
                      <option value="hold">Hold / Re-verify</option>
                      <option value="rejected">Not Recommended / Reject</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-semibold mb-1">Appraisal Remarks / Notes</label>
                    <textarea
                      rows={2}
                      placeholder="House verification remarks, business stability, JLG group feedback..."
                      value={formData.proposalNotes || ''}
                      onChange={(e) => setFormData({ ...formData, proposalNotes: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2.5 pt-4 border-t border-slate-800 mt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => saveAndOptionallyPdf(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold cursor-pointer"
                >
                  {editingCustomer ? 'Save Updates' : 'Save Only'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl shadow-lg font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{editingCustomer ? 'Save & Download Proposal PDF (A4)' : 'Register & Download A4 PDF'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Full Profile & Proposal Dossier Modal */}
      {viewCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-800/80 border-b border-slate-700/60">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-bold text-white">Customer KYC & Proposal Dossier</h3>
              </div>
              <button
                onClick={() => setViewCustomer(null)}
                className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-slate-300">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-20 rounded-lg border-2 border-slate-700 bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center">
                    {viewCustomer.photoUrl ? (
                      <img src={viewCustomer.photoUrl} alt={viewCustomer.name} className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-5 h-5 text-slate-600" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-lg font-bold text-white">{viewCustomer.name}</h4>
                    <p className="text-slate-400 font-mono text-xs">
                      {viewCustomer.customerId} {viewCustomer.proposalNo ? `· ${viewCustomer.proposalNo}` : ''}
                    </p>
                    <p className="text-slate-400 mt-1">
                      {viewCustomer.gender === 'female' ? 'Wife of' : 'Son of'}:{' '}
                      <strong className="text-white">{viewCustomer.fatherOrHusbandName}</strong>
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-block px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold rounded-lg text-xs">
                    KYC Verified
                  </span>
                  <p className="text-[10px] text-slate-500 mt-1">Joined: {formatDateIndian(viewCustomer.createdAt)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">KYC Documents</span>
                  <p className="text-white font-mono mt-1">Aadhaar: {viewCustomer.aadhaarNo}</p>
                  <p className="text-white font-mono">PAN: {viewCustomer.panNo || 'N/A'}</p>
                </div>

                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Bank Details</span>
                  <p className="text-white font-semibold mt-1">{viewCustomer.bankName}</p>
                  <p className="text-slate-400 font-mono text-[11px]">
                    A/c: {viewCustomer.bankAccountNo || 'N/A'} (IFSC: {viewCustomer.ifscCode})
                  </p>
                </div>

                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Address & Location</span>
                  <p className="text-white mt-1">{viewCustomer.address || viewCustomer.village}</p>
                  <p className="text-slate-400">{viewCustomer.village}, {viewCustomer.district} - {viewCustomer.pinCode}</p>
                </div>

                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Nominee Information</span>
                  <p className="text-white mt-1">{viewCustomer.nomineeName || 'N/A'} ({viewCustomer.nomineeRelation})</p>
                  <p className="text-slate-400">Mobile: {viewCustomer.nomineeMobile || viewCustomer.mobile}</p>
                </div>
              </div>

              {/* Integrated Proposal Summary */}
              <div className="p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/25 space-y-2">
                <h5 className="font-bold text-amber-400 text-xs flex items-center gap-1.5">
                  <BadgeIndianRupee className="w-4 h-4" />
                  <span>Loan Proposal & Household Appraisal</span>
                </h5>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-400 block">Requested:</span>
                    <span className="font-mono font-bold text-white">{formatINR(viewCustomer.requestedAmount || 0)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Monthly Income:</span>
                    <span className="font-mono font-bold text-emerald-400">{formatINR(viewCustomer.monthlyIncome || 0)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Expenses + EMI:</span>
                    <span className="font-mono font-bold text-rose-300">
                      {formatINR((viewCustomer.monthlyExpenses || 0) + (viewCustomer.existingLiabilities || 0))}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Recommendation:</span>
                    <span className="font-bold text-amber-300 capitalize">
                      {(viewCustomer.officerRecommendation || 'recommended').replace('_', ' ')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Loans history */}
              <div>
                <h5 className="font-bold text-white text-xs uppercase tracking-wider mb-2">Loan Accounts</h5>
                {loans.filter(l => l.customerId === viewCustomer.id).length === 0 ? (
                  <p className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-slate-500 text-center">
                    No loans issued yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {loans.filter(l => l.customerId === viewCustomer.id).map(loan => (
                      <div key={loan.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                        <div>
                          <p className="font-bold font-mono text-blue-400">{loan.loanNo}</p>
                          <p className="text-white">{loan.loanProduct} · {formatINR(loan.principal)}</p>
                          <p className="text-[11px] text-slate-500">Disbursed on {formatDateIndian(loan.disbursedDate)}</p>
                        </div>
                        <div className="text-right">
                          <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded border capitalize bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                            {loan.status}
                          </span>
                          <p className="text-white font-mono font-bold mt-1 tabular-nums">Bal: {formatINR(loan.remainingPrincipal)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-900 border-t border-slate-800">
              <button
                onClick={() => downloadCustomerProposalPdf(viewCustomer)}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-extrabold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Full Proposal PDF (A4)</span>
              </button>

              <button
                onClick={() => setViewCustomer(null)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HIDDEN DEDICATED FULL A4 REGISTRATION + PROPOSAL PDF TEMPLATE */}
      <div className="fixed -left-[15000px] top-0 pointer-events-none">
        {activePdfCust && (
          <div
            ref={proposalPdfRef}
            className="print-page print-page-full w-[794px] min-h-[1080px] bg-white text-slate-900 p-7 border-[6px] border-double border-amber-600 flex flex-col justify-between text-[11px] leading-snug"
          >
            <div className="space-y-4">
              {/* Official Letterhead */}
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                <div className="flex items-center gap-3">
                  <img
                    src={siddhiEmblem}
                    alt="Siddhi Communication & Finance Services"
                    className="w-12 h-12 rounded-lg border border-slate-900 object-cover"
                  />
                  <div>
                    <h1 className="text-lg font-black uppercase text-slate-950">{settings.companyName}</h1>
                    <p className="text-[10px] font-bold text-slate-600">{settings.address}</p>
                    <p className="text-[9px] text-slate-500">CIN: {settings.cin} | {settings.rbiMfiReg}</p>
                  </div>
                </div>
                <div className="text-right font-mono text-[10px]">
                  <p className="font-bold text-slate-950">ID: {activePdfCust.customerId}</p>
                  <p className="font-bold text-amber-800">REF: {activePdfCust.proposalNo || `PROP-${activePdfCust.customerId}`}</p>
                  <p>Date: {formatDateIndian(activePdfCust.createdAt || todayStr)}</p>
                </div>
              </div>

              <div className="text-center py-1.5 bg-amber-50 border border-amber-500 rounded">
                <h2 className="text-sm font-black uppercase tracking-wide text-slate-950">
                  CLIENT REGISTRATION, KYC & LOAN PROPOSAL APPRAISAL FORM
                </h2>
                <p className="text-[9px] text-slate-600">
                  Under RBI Master Direction – Regulatory Framework for Microfinance Loans
                </p>
              </div>

              {/* Part A: Personal KYC + Client Photo */}
              <div className="flex items-stretch gap-3 p-3 border border-slate-300 rounded bg-slate-50">
                <div className="flex-1 grid grid-cols-2 gap-x-4 gap-y-1.5">
                  <div><strong className="text-slate-600">Applicant Name:</strong> <span className="font-bold text-slate-950">{activePdfCust.name}</span></div>
                  <div><strong className="text-slate-600">Father / Husband:</strong> <span>{activePdfCust.fatherOrHusbandName}</span></div>
                  <div><strong className="text-slate-600">Primary Mobile:</strong> <span className="font-mono">+91 {activePdfCust.mobile}</span></div>
                  <div><strong className="text-slate-600">Alt / WhatsApp:</strong> <span className="font-mono">{activePdfCust.alternateMobile || 'N/A'}</span></div>
                  <div><strong className="text-slate-600">DOB / Gender:</strong> <span>{formatDateIndian(activePdfCust.dob)} / {activePdfCust.gender}</span></div>
                  <div><strong className="text-slate-600">Aadhaar UID:</strong> <span className="font-mono font-bold">{activePdfCust.aadhaarNo}</span></div>
                  <div><strong className="text-slate-600">PAN Number:</strong> <span className="font-mono uppercase">{activePdfCust.panNo || 'N/A'}</span></div>
                  <div><strong className="text-slate-600">Family Size:</strong> <span>{activePdfCust.familyMembersCount} Members</span></div>
                  <div className="col-span-2">
                    <strong className="text-slate-600">Full Address:</strong>{' '}
                    <span>{activePdfCust.address || activePdfCust.village}, {activePdfCust.village}, PO: {activePdfCust.postOffice}, {activePdfCust.district}, {activePdfCust.state} - {activePdfCust.pinCode}</span>
                  </div>
                  <div><strong className="text-slate-600">Kendra / Center:</strong> <span>{activePdfCenter?.name || 'Direct Branch'}</span></div>
                  <div><strong className="text-slate-600">Occupation:</strong> <span>{activePdfCust.occupation}</span></div>
                </div>
                <div className="w-[92px] h-[112px] border-2 border-slate-500 bg-white rounded overflow-hidden shrink-0 flex items-center justify-center">
                  {activePdfCust.photoUrl ? (
                    <img src={activePdfCust.photoUrl} alt={activePdfCust.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[8px] font-bold text-slate-400 text-center px-1">AFFIX PHOTO</span>
                  )}
                </div>
              </div>

              {/* Part B: Bank & Nominee Details */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 border border-slate-300 rounded space-y-1">
                  <p className="font-black uppercase text-[10px] text-slate-900 border-b border-slate-300 pb-1">Bank Account Details (Disbursement)</p>
                  <p><strong>Bank Name:</strong> {activePdfCust.bankName}</p>
                  <p><strong>Account No:</strong> <span className="font-mono font-bold">{activePdfCust.bankAccountNo || 'To be provided'}</span></p>
                  <p><strong>IFSC Code:</strong> <span className="font-mono">{activePdfCust.ifscCode}</span></p>
                </div>
                <div className="p-3 border border-slate-300 rounded space-y-1">
                  <p className="font-black uppercase text-[10px] text-slate-900 border-b border-slate-300 pb-1">Nominee / Co-Borrower Details</p>
                  <p><strong>Nominee Name:</strong> {activePdfCust.nomineeName || 'N/A'}</p>
                  <p><strong>Relationship:</strong> {activePdfCust.nomineeRelation || 'N/A'}</p>
                  <p><strong>Nominee Mobile:</strong> <span className="font-mono">{activePdfCust.nomineeMobile || activePdfCust.mobile}</span></p>
                </div>
              </div>

              {/* Part C: Loan Proposal Request */}
              <div className="border border-slate-400 rounded overflow-hidden">
                <div className="bg-slate-800 text-white px-3 py-1.5 font-black uppercase text-[10px]">
                  Loan Proposal Details (ऋण प्रस्ताव विवरण)
                </div>
                <table className="w-full border-collapse text-[11px]">
                  <tbody>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 font-bold bg-slate-50 w-1/4">Loan Product</td>
                      <td className="p-2 w-1/4">{activePdfCust.loanProduct || 'JLG Micro Loan'}</td>
                      <td className="p-2 font-bold bg-slate-50 w-1/4">Requested Amount</td>
                      <td className="p-2 font-mono font-black text-slate-950 w-1/4">{formatINR(activePdfCust.requestedAmount || 0)}</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 font-bold bg-slate-50">Tenure & Frequency</td>
                      <td className="p-2">{activePdfCust.requestedTenure || 52} ({activePdfCust.requestedFrequency || 'weekly'})</td>
                      <td className="p-2 font-bold bg-slate-50">Field Officer</td>
                      <td className="p-2">{activePdfCust.fieldOfficerName || 'Pooja Verma'}</td>
                    </tr>
                    <tr>
                      <td className="p-2 font-bold bg-slate-50">Loan Purpose</td>
                      <td colSpan={3} className="p-2">{activePdfCust.loanPurpose || activePdfCust.occupation}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Part D: Household Income & FOIR Appraisal */}
              <div className="border border-slate-400 rounded overflow-hidden">
                <div className="bg-emerald-800 text-white px-3 py-1.5 font-black uppercase text-[10px]">
                  Household Cashflow & Repayment Capacity Assessment (RBI Norm: ≤50% FOIR)
                </div>
                <table className="w-full border-collapse text-[11px]">
                  <tbody>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 font-bold bg-slate-50">Monthly Household Income</td>
                      <td className="p-2 text-right font-mono font-bold text-emerald-800">{formatINR(activePdfCust.monthlyIncome || 0)}</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 font-bold bg-slate-50">Less: Monthly Household Expenses</td>
                      <td className="p-2 text-right font-mono text-rose-700">- {formatINR(activePdfCust.monthlyExpenses || 0)}</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="p-2 font-bold bg-slate-50">Less: Existing EMI / Loan Liabilities</td>
                      <td className="p-2 text-right font-mono text-rose-700">- {formatINR(activePdfCust.existingLiabilities || 0)}</td>
                    </tr>
                    <tr className="bg-emerald-50 font-black">
                      <td className="p-2">Net Disposable Monthly Surplus</td>
                      <td className="p-2 text-right font-mono text-emerald-950">{formatINR(activePdfNetDisposable)} / month</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Part E: Recommendation & Notes */}
              <div className="p-3 border border-amber-400 bg-amber-50/70 rounded space-y-1">
                <p>
                  <strong>Field Officer Recommendation:</strong>{' '}
                  <span className="uppercase font-black text-emerald-900">
                    {(activePdfCust.officerRecommendation || 'recommended').replace('_', ' ')}
                  </span>
                </p>
                <p>
                  <strong>Appraisal Remarks:</strong>{' '}
                  <span className="italic text-slate-700">
                    {activePdfCust.proposalNotes || 'Applicant KYC verified in person. Household income & repayment ability checked.'}
                  </span>
                </p>
              </div>

              {/* Part F: RBI KYC & Borrower Declaration */}
              <div className="p-3 border border-slate-300 rounded bg-slate-50 text-[9.5px] leading-relaxed text-slate-700 space-y-1">
                <p className="font-bold text-slate-900 uppercase">Declaration by Applicant & RBI Fair Practices Acknowledgment:</p>
                <p>
                  1. I hereby declare that all personal, KYC, bank, and household income/liability details furnished above are true and complete to the best of my knowledge.
                </p>
                <p>
                  2. I voluntarily consent to KYC/CKYC verification and credit bureau inquiry in accordance with RBI Master Directions on Microfinance Loans. I understand no collateral/security deposit is mandatory for microfinance loans and zero prepayment penalty applies.
                </p>
              </div>
            </div>

            {/* Bottom Signatures */}
            <div className="pt-8 mt-6 border-t border-slate-400 flex items-end justify-between text-[10px]">
              <div className="text-center">
                <div className="w-40 border-b border-slate-800 h-7 mb-1"></div>
                <p className="font-bold">Applicant Signature / Thumb</p>
                <p className="text-[9px] text-slate-500">{activePdfCust.name}</p>
              </div>
              <div className="text-center">
                <div className="w-40 border-b border-slate-800 h-7 mb-1"></div>
                <p className="font-bold">Field Officer Verification</p>
                <p className="text-[9px] text-slate-500">{activePdfCust.fieldOfficerName || 'Loan Officer'}</p>
              </div>
              <div className="text-center">
                <div className="w-40 border-b border-slate-800 h-7 mb-1"></div>
                <p className="font-bold">Branch Manager Approval</p>
                <p className="text-[9px] text-slate-500">Seal & Authorized Sign</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
