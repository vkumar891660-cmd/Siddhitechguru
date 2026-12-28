import React, { useMemo, useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Lock,
  Unlock,
  SlidersHorizontal,
  ChevronUp,
  ChevronDown,
  Search,
  Printer,
  QrCode,
  Coins,
  CheckCircle,
  X,
  Trash2,
  Receipt,
  RefreshCw,
  Calendar,
  Copy,
  Check,
  ShieldAlert
} from 'lucide-react';
import {
  Customer,
  Center,
  Group,
  Loan,
  CollectionTransaction,
  PaymentMode,
  AppSettings,
  UserRole
} from '../types';
import { formatINR, formatDateIndian } from '../utils/finance';
import { triggerInstantPrint } from '../utils/print';
import siddhiEmblem from '../assets/images/siddhi_finance_emblem_1798364379375.jpg';

interface CollectionModuleViewProps {
  loans: Loan[];
  customers: Customer[];
  centers?: Center[];
  groups?: Group[];
  collections: CollectionTransaction[];
  settings: AppSettings;
  activeRole: UserRole;
  isOffline: boolean;
  onToggleOffline: () => void;
  offlineQueueCount: number;
  onSyncOffline: () => void;
  onRecordCollection: (entry: any) => CollectionTransaction;
  onDeleteCollection: (id: string) => boolean;
  onVerifySupervisorPassword: (password: string) => boolean;
  onViewReceipt: (receipt: CollectionTransaction) => void;
}

interface CenterBucket {
  key: string;
  centerCode: string;
  centerName: string;
  meetingDay: string;
  loans: Loan[];
  collectedToday: number;
  totalDue: number;
}

function getDaysLate(dueDateStr?: string, todayStr?: string): number {
  if (!dueDateStr) return 0;
  const due = new Date(`${dueDateStr}T00:00:00`);
  const ref = new Date(`${todayStr || new Date().toISOString().split('T')[0]}T00:00:00`);
  if (Number.isNaN(due.getTime()) || Number.isNaN(ref.getTime())) return 0;
  const diffMs = ref.getTime() - due.getTime();
  return diffMs > 0 ? Math.floor(diffMs / 86400000) : 0;
}

function getInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/);
  if (parts.length === 0) return 'C';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const CollectionModuleView: React.FC<CollectionModuleViewProps> = ({
  loans,
  customers,
  centers = [],
  groups = [],
  collections,
  settings,
  activeRole,
  isOffline,
  onToggleOffline,
  offlineQueueCount,
  onSyncOffline,
  onRecordCollection,
  onDeleteCollection,
  onVerifySupervisorPassword,
  onViewReceipt
}) => {
  const isHi = settings.language === 'hi';
  const todayStr = new Date().toISOString().split('T')[0];

  const collectionPrintRef = useRef<HTMLDivElement | null>(null);
  const qrPrintRef = useRef<HTMLDivElement | null>(null);

  // Filter / Drawer state
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [collectionDateFilter, setCollectionDateFilter] = useState<string>(todayStr);
  const [showAllDates, setShowAllDates] = useState<boolean>(false);
  const [showAllPaymentsList, setShowAllPaymentsList] = useState<boolean>(false);

  // Toast & Record Collected confirmation popup (not slip preview)
  const [toastMsg, setToastMsg] = useState('');
  const [collectedPopup, setCollectedPopup] = useState<CollectionTransaction | null>(null);

  // Supervisor unlock state (for one-tap removal via password)
  const isRoleSupervisor = activeRole === 'super_admin' || activeRole === 'branch_manager';
  const [supervisorUnlocked, setSupervisorUnlocked] = useState<boolean>(false);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlockError, setUnlockError] = useState('');

  // Password-gated delete target modal
  const [deleteTarget, setDeleteTarget] = useState<CollectionTransaction | null>(null);
  const [adminPassword, setAdminPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Edit Amount / Custom Collection Modal
  const [editLoan, setEditLoan] = useState<Loan | null>(null);
  const [editAmount, setEditAmount] = useState<number>(0);
  const [editLateFee, setEditLateFee] = useState<number>(0);
  const [editMode, setEditMode] = useState<PaymentMode>('cash');
  const [editRefNo, setEditRefNo] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [showDenoms, setShowDenoms] = useState(false);
  const [notes500, setNotes500] = useState(0);
  const [notes200, setNotes200] = useState(0);
  const [notes100, setNotes100] = useState(0);
  const [notes50, setNotes50] = useState(0);

  // Make QR Modal
  const [qrLoan, setQrLoan] = useState<Loan | null>(null);
  const [qrAmount, setQrAmount] = useState<number>(0);
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Track which center accordions are expanded (undefined = auto expand first 2)
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});

  const customerById = useMemo(() => {
    const map = new Map<string, Customer>();
    customers.forEach(c => map.set(c.id, c));
    return map;
  }, [customers]);

  const centerById = useMemo(() => {
    const map = new Map<string, Center>();
    centers.forEach(c => map.set(c.id, c));
    return map;
  }, [centers]);

  const groupById = useMemo(() => {
    const map = new Map<string, Group>();
    groups.forEach(g => map.set(g.id, g));
    return map;
  }, [groups]);

  // Displayed collections for selected date (or all dates)
  const displayedCollections = useMemo(
    () => (showAllDates ? collections : collections.filter(c => c.date === collectionDateFilter)),
    [collections, showAllDates, collectionDateFilter]
  );

  const cashlessCollections = useMemo(
    () => displayedCollections.filter(c => c.paymentMode === 'upi' || c.paymentMode === 'bank_transfer'),
    [displayedCollections]
  );

  const totalCashCollected = useMemo(
    () => displayedCollections.filter(c => c.paymentMode === 'cash').reduce((s, c) => s + c.totalAmount, 0),
    [displayedCollections]
  );
  const totalUpiCollected = useMemo(
    () => displayedCollections.filter(c => c.paymentMode === 'upi').reduce((s, c) => s + c.totalAmount, 0),
    [displayedCollections]
  );
  const totalBankCollected = useMemo(
    () => displayedCollections.filter(c => c.paymentMode === 'bank_transfer').reduce((s, c) => s + c.totalAmount, 0),
    [displayedCollections]
  );
  const totalGrandCollected = totalCashCollected + totalUpiCollected + totalBankCollected;
  const totalPrincipalCollected = useMemo(
    () => displayedCollections.reduce((s, c) => s + c.principalPaid, 0),
    [displayedCollections]
  );
  const totalInterestCollected = useMemo(
    () => displayedCollections.reduce((s, c) => s + c.interestPaid, 0),
    [displayedCollections]
  );

  // Build center buckets of active loans matching search
  const activeLoans = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return loans.filter(l => {
      if (l.status !== 'active') return false;
      if (!term) return true;
      return (
        l.customerName.toLowerCase().includes(term) ||
        l.loanNo.toLowerCase().includes(term) ||
        l.customerMobile.includes(term) ||
        (l.centerName || '').toLowerCase().includes(term)
      );
    });
  }, [loans, searchTerm]);

  const paidByLoanOnDate = useMemo(() => {
    const map = new Map<string, number>();
    displayedCollections.forEach(tx => {
      map.set(tx.loanId, (map.get(tx.loanId) || 0) + tx.totalAmount);
    });
    return map;
  }, [displayedCollections]);

  const centerBuckets: CenterBucket[] = useMemo(() => {
    const map = new Map<string, CenterBucket>();

    activeLoans.forEach(loan => {
      const center = loan.centerId ? centerById.get(loan.centerId) : undefined;
      const group = loan.groupId ? groupById.get(loan.groupId) : undefined;
      const key = loan.centerId || loan.centerName || 'direct';
      const centerCode = center?.centerCode || (key === 'direct' ? 'IND' : 'KND');
      const centerName = center?.name || loan.centerName || (isHi ? 'व्यक्तिगत ऋण' : 'Individual Loans');
      const meetingDay = center?.meetingDay || group?.meetingDay || 'Daily';

      if (!map.has(key)) {
        map.set(key, {
          key,
          centerCode,
          centerName,
          meetingDay,
          loans: [],
          collectedToday: 0,
          totalDue: 0
        });
      }

      const bucket = map.get(key)!;
      bucket.loans.push(loan);
      const dueInst =
        loan.emiSchedule.find(i => i.status === 'overdue' || i.status === 'due') || loan.emiSchedule[0];
      bucket.totalDue += dueInst?.emiAmount || loan.emiAmount || 0;
      bucket.collectedToday += paidByLoanOnDate.get(loan.id) || 0;
    });

    return Array.from(map.values()).sort((a, b) => b.loans.length - a.loans.length);
  }, [activeLoans, centerById, groupById, paidByLoanOnDate, isHi]);

  const isBucketExpanded = (bucketKey: string, idx: number): boolean => {
    if (Object.prototype.hasOwnProperty.call(expandedMap, bucketKey)) {
      return expandedMap[bucketKey];
    }
    return searchTerm.trim().length > 0 ? true : idx < 2;
  };

  const toggleBucket = (bucketKey: string, currentVal: boolean) => {
    setExpandedMap(prev => ({ ...prev, [bucketKey]: !currentVal }));
  };

  const getLoanInstallmentStats = (loan: Loan) => {
    const paidCount = loan.emiSchedule.filter(i => i.status === 'paid').length;
    const dueInst =
      loan.emiSchedule.find(i => i.status === 'overdue') ||
      loan.emiSchedule.find(i => i.status === 'due') ||
      loan.emiSchedule[0];
    const daysLate = dueInst && dueInst.status !== 'paid' ? getDaysLate(dueInst.dueDate, collectionDateFilter) : 0;
    const paidToday = paidByLoanOnDate.get(loan.id) || 0;
    return {
      paidCount,
      dueInst,
      dueAmount: dueInst?.emiAmount || loan.emiAmount || 0,
      daysLate,
      paidToday
    };
  };

  // Record a collection entry (used by 1-tap Cash/UPI, Edit Amount modal, and QR modal)
  const submitCollection = (
    loan: Loan,
    amount: number,
    mode: PaymentMode,
    extra?: { lateFee?: number; refNo?: string; notes?: string }
  ) => {
    const { dueInst } = getLoanInstallmentStats(loan);
    if (!dueInst) return;
    const lateFeeVal = Number(extra?.lateFee || 0);
    const totalAmt = Number(amount) + lateFeeVal;
    const principalPart = Math.min(dueInst.principalComponent, Number(amount));
    const interestPart = Math.max(0, Number(amount) - principalPart);

    const receipt = onRecordCollection({
      loanId: loan.id,
      loanNo: loan.loanNo,
      customerId: loan.customerId,
      customerName: loan.customerName,
      groupId: loan.groupId,
      centerId: loan.centerId,
      centerName: loan.centerName,
      branchId: loan.branchId,
      branchName: loan.branchName,
      date: collectionDateFilter || todayStr,
      installmentNo: dueInst.installmentNo,
      principalPaid: principalPart,
      interestPaid: interestPart,
      lateFee: lateFeeVal,
      totalAmount: totalAmt,
      paymentMode: mode,
      referenceNo: extra?.refNo || (mode === 'upi' ? `UPI-${Date.now().toString().slice(-6)}` : undefined),
      collectorId: 'emp-2',
      collectorName: 'Pooja Verma',
      notes: extra?.notes || `${mode.toUpperCase()} center collection`,
      remainingBalance: Math.max(0, loan.remainingPrincipal - principalPart)
    });

    setCollectedPopup(receipt);
    setToastMsg(
      isHi
        ? `रिकॉर्ड सबमिट हुआ! ${loan.customerName} से ₹${totalAmt.toLocaleString('en-IN')} (${mode.toUpperCase()}) प्राप्त · रसीद: ${receipt.receiptNo}`
        : `Record Submitted! ₹${totalAmt.toLocaleString('en-IN')} received from ${loan.customerName} (${mode.toUpperCase()}) · Receipt ${receipt.receiptNo}`
    );
  };

  const handleOpenEditModal = (loan: Loan) => {
    const { dueAmount } = getLoanInstallmentStats(loan);
    setEditLoan(loan);
    setEditAmount(dueAmount);
    setEditLateFee(0);
    setEditMode('cash');
    setEditRefNo('');
    setEditNotes('');
    setShowDenoms(false);
    setNotes500(0);
    setNotes200(0);
    setNotes100(0);
    setNotes50(0);
  };

  const denomTotal = notes500 * 500 + notes200 * 200 + notes100 * 100 + notes50 * 50;

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editLoan || editAmount <= 0) return;
    submitCollection(editLoan, editAmount, editMode, {
      lateFee: editLateFee,
      refNo: editRefNo.trim() || undefined,
      notes: editNotes.trim() || undefined
    });
    setEditLoan(null);
  };

  const handleOpenQrModal = (loan: Loan) => {
    const { dueAmount } = getLoanInstallmentStats(loan);
    setQrLoan(loan);
    setQrAmount(dueAmount);
    setCopiedUpi(false);
  };

  const upiId = 'siddhifinance.kasia@oksbi';
  const qrUpiString = qrLoan
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
        settings.companyName
      )}&am=${qrAmount}&cu=INR&tn=${encodeURIComponent(`${qrLoan.loanNo} ${qrLoan.customerName}`)}`
    : '';
  const qrImageUrl = qrLoan
    ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(qrUpiString)}`
    : '';

  const handlePrintCollectionList = () => {
    triggerInstantPrint(collectionPrintRef.current, {
      title: `Siddhi_Finance_Collection_${collectionDateFilter}`,
      pageSize: 'a4-full',
      withGoldBorder: true
    });
  };

  const handleLockClick = () => {
    if (supervisorUnlocked) {
      setSupervisorUnlocked(false);
      setToastMsg(isHi ? 'सुपरवाइजर मोड लॉक हो गया।' : 'Supervisor Admin mode locked.');
      return;
    }
    setUnlockPassword('');
    setUnlockError('');
    setShowUnlockModal(true);
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onVerifySupervisorPassword(unlockPassword)) {
      setUnlockError(
        isHi ? 'गलत पासवर्ड! सही सुपरवाइजर पासवर्ड डालें।' : 'Invalid Supervisor Admin password.'
      );
      return;
    }
    setSupervisorUnlocked(true);
    setShowUnlockModal(false);
    setUnlockPassword('');
    setUnlockError('');
    setToastMsg(
      isHi
        ? 'सुपरवाइजर मोड अनलॉक — अब आप गलत एंट्री हटा सकते हैं।'
        : 'Supervisor Admin unlocked — you can now remove wrong entries.'
    );
  };

  const handleOpenDeleteModal = (tx: CollectionTransaction) => {
    setDeleteTarget(tx);
    setAdminPassword('');
    setPasswordError('');
  };

  const handleConfirmDelete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;
    if (!supervisorUnlocked && !onVerifySupervisorPassword(adminPassword)) {
      setPasswordError(
        isHi
          ? 'गलत पासवर्ड! केवल सुपरवाइजर एडमिन पासवर्ड से ही हटाया जा सकता है।'
          : 'Invalid password! Only Supervisor Admin password can remove an entry.'
      );
      return;
    }
    const ok = onDeleteCollection(deleteTarget.id);
    if (ok) {
      setToastMsg(
        isHi
          ? `गलत प्रविष्टि (${deleteTarget.receiptNo}) सफलतापूर्वक हटा दी गई।`
          : `Collection entry (${deleteTarget.receiptNo}) removed & ledger reverted.`
      );
      setDeleteTarget(null);
      setAdminPassword('');
      setPasswordError('');
    } else {
      setPasswordError(isHi ? 'प्रविष्टि नहीं मिली।' : 'Entry not found.');
    }
  };

  const canRemove = isRoleSupervisor || supervisorUnlocked;

  return (
    <div className="space-y-4 pb-6">
      {/* Top Bar matching screenshot: Collection title + circular Cloud, Lock, Filter icon buttons */}
      <div className="no-print flex items-center justify-between gap-3 px-1">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {isHi ? 'कलेक्शन' : 'Collection'}
          </h1>
          <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
            {showAllDates
              ? isHi
                ? `सभी तिथियाँ · कुल ${formatINR(totalGrandCollected)}`
                : `All dates · Total ${formatINR(totalGrandCollected)}`
              : `${formatDateIndian(collectionDateFilter)} · ${formatINR(totalGrandCollected)} ${
                  isHi ? 'जमा' : 'collected'
                }`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Instant A4 Print List button - Amber */}
          <button
            type="button"
            onClick={handlePrintCollectionList}
            title={isHi ? 'A4 लिस्ट प्रिंट करें' : 'Print Collection List (A4)'}
            className="btn-3d-amber no-3d h-10 px-3.5 rounded-full flex items-center gap-1.5 text-xs cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">{isHi ? 'प्रिंट' : 'Print'}</span>
          </button>

          {/* Cloud Sync / Offline Toggle Circle - Emerald / Cyan / Orange */}
          <button
            type="button"
            onClick={offlineQueueCount > 0 ? onSyncOffline : onToggleOffline}
            title={
              offlineQueueCount > 0
                ? `Sync ${offlineQueueCount} offline entries`
                : isOffline
                ? 'Offline Mode — click to go online'
                : 'Online & Synced'
            }
            className={`no-3d relative w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
              offlineQueueCount > 0
                ? 'btn-3d-cyan'
                : isOffline
                ? 'btn-3d-orange'
                : 'btn-3d-emerald'
            }`}
          >
            {offlineQueueCount > 0 ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : isOffline ? (
              <CloudOff className="w-4 h-4" />
            ) : (
              <Cloud className="w-4 h-4" />
            )}
            {offlineQueueCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black flex items-center justify-center shadow">
                {offlineQueueCount}
              </span>
            )}
          </button>

          {/* Supervisor Lock Circle - Teal (unlocked) / Rose (locked) */}
          <button
            type="button"
            onClick={handleLockClick}
            title={
              supervisorUnlocked
                ? isHi
                  ? 'सुपरवाइजर मोड अनलॉक (लॉक करने के लिए दबाएं)'
                  : 'Supervisor unlocked (tap to lock)'
                : isHi
                ? 'सुपरवाइजर एडमिन पासवर्ड अनलॉक'
                : 'Unlock Supervisor Admin'
            }
            className={`no-3d w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
              supervisorUnlocked ? 'btn-3d-teal' : 'btn-3d-rose'
            }`}
          >
            {supervisorUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          </button>

          {/* Filter / Date / Search Drawer Circle - Violet */}
          <button
            type="button"
            onClick={() => setShowFilters(prev => !prev)}
            title={isHi ? 'खोजें और दिनांक फ़िल्टर' : 'Search & Date Filters'}
            className={`no-3d w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
              showFilters ? 'btn-3d-pink' : 'btn-3d-violet'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Prominent Record Submitted Toast Notice (No Auto Slip Popup) */}
      {toastMsg && (
        <div className="no-print px-4 py-3 rounded-xl bg-emerald-600/20 border-2 border-emerald-500/60 text-emerald-200 text-xs font-extrabold flex items-center justify-between gap-2 shadow-lg">
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="leading-snug">{toastMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMsg('')}
            className="text-emerald-200 hover:text-white shrink-0 p-1 rounded-lg hover:bg-emerald-500/20 cursor-pointer"
            aria-label="Close notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Expandable Search & Date Filter Strip */}
      {showFilters && (
        <div className="no-print p-3.5 rounded-2xl bg-slate-900/90 border border-slate-700/80 shadow-xl space-y-3 text-xs">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder={isHi ? 'नाम, लोन नंबर, केंद्र या मोबाइल खोजें...' : 'Search borrower, loan #, center or mobile...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="date"
                value={collectionDateFilter}
                onChange={(e) => {
                  setCollectionDateFilter(e.target.value);
                  setShowAllDates(false);
                }}
                className="px-2.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
              />
              <button
                type="button"
                onClick={() => setShowAllDates(!showAllDates)}
                className={`px-3 py-2 rounded-xl font-bold border whitespace-nowrap cursor-pointer ${
                  showAllDates
                    ? 'bg-[#5b52e8] border-indigo-400 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:text-white'
                }`}
              >
                {showAllDates ? (isHi ? 'सिर्फ आज' : 'Today Only') : (isHi ? 'सभी तारीख' : 'All Dates')}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div className="px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <span className="text-slate-400 block">{isHi ? 'नकद (Cash)' : 'Cash'}</span>
              <span className="font-mono font-extrabold text-amber-400 tabular-nums">{formatINR(totalCashCollected)}</span>
            </div>
            <div className="px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <span className="text-slate-400 block">UPI</span>
              <span className="font-mono font-extrabold text-emerald-400 tabular-nums">{formatINR(totalUpiCollected)}</span>
            </div>
            <div className="px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <span className="text-slate-400 block">{isHi ? 'बैंक' : 'Bank'}</span>
              <span className="font-mono font-extrabold text-blue-400 tabular-nums">{formatINR(totalBankCollected)}</span>
            </div>
            <div className="px-3 py-2 rounded-lg bg-indigo-950/40 border border-indigo-500/30">
              <span className="text-indigo-200 block">{isHi ? 'कुल जमा' : 'Total Collected'}</span>
              <span className="font-mono font-black text-white tabular-nums">{formatINR(totalGrandCollected)}</span>
            </div>
          </div>
        </div>
      )}

      {/* SIGNATURE DOUBLE-GOLD BORDERED COLLECTION CONTAINER (Exact Screenshot Style) */}
      <div className="no-print collection-gold-frame">
        <div className="collection-gold-frame-inner bg-[#0f1422] p-3.5 sm:p-5 space-y-4">
          {/* Top Section: Cashless payments */}
          <div className="space-y-2 pb-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                {isHi ? 'कैशलेस भुगतान (UPI / बैंक)' : 'Cashless payments'}
              </h2>
              {cashlessCollections.length > 0 && (
                <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                  {formatINR(totalUpiCollected + totalBankCollected)} · {cashlessCollections.length}
                </span>
              )}
            </div>

            {cashlessCollections.length === 0 ? (
              <p className="text-xs sm:text-sm text-slate-400">
                {isHi ? 'इस तारीख पर कोई UPI या बैंक भुगतान नहीं है।' : 'No UPI or bank payments on this date.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-800/80 border-t border-slate-800/80 pt-1">
                {cashlessCollections.map(col => (
                  <div key={col.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate">
                        {col.customerName}{' '}
                        <span className="font-normal text-slate-400">· {col.paymentMode.toUpperCase()}</span>
                      </p>
                      <p className="text-[11px] font-mono text-slate-400 truncate">
                        {col.receiptNo} · {col.loanNo} · {col.time}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono font-extrabold text-emerald-400 tabular-nums mr-1">
                        {formatINR(col.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onViewReceipt(col)}
                        className="px-2 py-1 text-[10px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md border border-slate-700 cursor-pointer"
                      >
                        {isHi ? 'रसीद' : 'Slip'}
                      </button>
                      {canRemove && (
                        <button
                          type="button"
                          onClick={() => handleOpenDeleteModal(col)}
                          className="p-1 text-rose-300 bg-rose-500/15 hover:bg-rose-600 hover:text-white rounded-md border border-rose-500/30 cursor-pointer"
                          title={isHi ? 'गलत एंट्री हटाएं' : 'Remove wrong entry'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* COLLAPSIBLE CENTER ACCORDIONS */}
          <div className="space-y-3">
            {centerBuckets.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-700 rounded-xl">
                {isHi
                  ? 'कोई सक्रिय ऋण खाता नहीं मिला।'
                  : 'No active loans match your search filter.'}
              </div>
            ) : (
              centerBuckets.map((bucket, bIdx) => {
                const expanded = isBucketExpanded(bucket.key, bIdx);

                return (
                  <div key={bucket.key} className="space-y-1">
                    {/* Center Accordion Header Bar */}
                    <button
                      type="button"
                      onClick={() => toggleBucket(bucket.key, expanded)}
                      className="no-3d w-full px-3.5 py-2.5 rounded-xl bg-[#1a2234] hover:bg-[#212b42] border border-slate-700/75 shadow-sm flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 flex-1 text-center sm:text-left leading-snug">
                        <span className="font-extrabold text-[13px] sm:text-sm text-white">
                          {bucket.centerCode} · {bucket.centerName}
                        </span>{' '}
                        <span className="text-[12px] sm:text-[13px] font-medium text-slate-400 tabular-nums">
                          {formatINR(bucket.collectedToday)} of {formatINR(bucket.totalDue)} · meets {bucket.meetingDay}
                        </span>
                      </div>
                      <span className="text-slate-300 shrink-0">
                        {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </span>
                    </button>

                    {/* Expanded Member Loan Cards */}
                    {expanded && (
                      <div className="divide-y divide-slate-800/80 px-1 pt-1">
                        {bucket.loans.map((loan, mIdx) => {
                          const customer = customerById.get(loan.customerId);
                          const { paidCount, dueInst, dueAmount, daysLate, paidToday } = getLoanInstallmentStats(loan);
                          const memberCode = `${bucket.centerCode}:${String(mIdx + 1).padStart(2, '0')}`;
                          const nextInstNo = dueInst?.installmentNo || Math.min(paidCount + 1, loan.tenure);

                          return (
                            <div key={loan.id} className="py-3.5 space-y-3">
                              {/* Member Info + Due Amount Row */}
                              <div className="flex items-start gap-3">
                                {/* Circular Client Photo Avatar */}
                                <div className="w-11 h-11 rounded-full overflow-hidden bg-slate-800 border border-slate-600/70 shrink-0 flex items-center justify-center">
                                  {customer?.photoUrl ? (
                                    <img
                                      src={customer.photoUrl}
                                      alt={loan.customerName}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <span className="text-xs font-extrabold text-indigo-200">
                                      {getInitials(loan.customerName)}
                                    </span>
                                  )}
                                </div>

                                {/* Name / Loan No / Installment Progress */}
                                <div className="min-w-0 flex-1 leading-tight space-y-0.5">
                                  <p className="text-[13px] sm:text-sm font-extrabold text-white truncate">
                                    <span>{memberCode}</span>{' '}
                                    <span>{loan.customerName}</span>{' '}
                                    <span className="font-normal text-slate-400">Loan</span>
                                  </p>
                                  <p className="text-xs font-mono text-slate-300 truncate">{loan.loanNo}</p>
                                  <p className="text-[11px] sm:text-xs text-slate-400 tabular-nums">
                                    Installment {nextInstNo} of {loan.tenure}, {paidCount} paid
                                  </p>
                                </div>

                                {/* Right Column: Amount + Late Status Badge */}
                                <div className="text-right shrink-0 space-y-1">
                                  <p className="text-base sm:text-lg font-black text-white font-mono tabular-nums leading-none">
                                    {formatINR(dueAmount)}
                                  </p>
                                  {paidToday > 0 ? (
                                    <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold whitespace-nowrap">
                                      {isHi ? `जमा ${formatINR(paidToday)}` : `Paid ${formatINR(paidToday)}`}
                                    </span>
                                  ) : daysLate > 0 ? (
                                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#4b271c] text-[#f49d7a] text-[10px] font-bold whitespace-nowrap">
                                      {daysLate} {isHi ? 'दिन लेट' : 'days late'}
                                    </span>
                                  ) : (
                                    <span className="inline-block px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold whitespace-nowrap">
                                      {isHi ? 'आज देय' : 'Due today'}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* 4-Button Unique-Color 3D Tactile Action Row */}
                              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                                <button
                                  type="button"
                                  onClick={() => submitCollection(loan, dueAmount, 'cash')}
                                  className="btn-3d-emerald no-3d py-2 px-1 sm:px-2 rounded-lg text-[10px] sm:text-xs text-center whitespace-nowrap truncate cursor-pointer tabular-nums"
                                >
                                  Cash {formatINR(dueAmount)}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => submitCollection(loan, dueAmount, 'upi')}
                                  className="btn-3d-sapphire no-3d py-2 px-1 sm:px-2 rounded-lg text-[10px] sm:text-xs text-center whitespace-nowrap truncate cursor-pointer tabular-nums"
                                >
                                  UPI {formatINR(dueAmount)}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(loan)}
                                  className="btn-3d-orange no-3d py-2 px-1 sm:px-2 rounded-lg text-[10px] sm:text-xs text-center whitespace-nowrap truncate cursor-pointer"
                                >
                                  {isHi ? 'राशि बदलें' : 'Edit amount'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenQrModal(loan)}
                                  className="btn-3d-violet no-3d py-2 px-1 sm:px-2 rounded-lg text-[10px] sm:text-xs text-center whitespace-nowrap truncate cursor-pointer"
                                >
                                  {isHi ? 'QR बनाएं' : 'Make QR'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Collapsible Today's Complete Collection Register (for viewing slips & Supervisor Remove) */}
          <div className="pt-2 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => setShowAllPaymentsList(prev => !prev)}
              className="no-3d w-full px-3.5 py-2.5 rounded-xl bg-[#161e2e] hover:bg-[#1e273c] border border-slate-800 flex items-center justify-between text-xs font-bold text-slate-200 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-400" />
                <span>
                  {isHi ? 'आज के सभी भुगतान / रसीदें' : "Today's Recorded Payments"} ({displayedCollections.length})
                </span>
              </span>
              <span className="flex items-center gap-2 font-mono text-emerald-400 tabular-nums">
                {formatINR(totalGrandCollected)}
                {showAllPaymentsList ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
              </span>
            </button>

            {showAllPaymentsList && (
              <div className="mt-2.5 space-y-2">
                {displayedCollections.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-4">
                    {isHi ? 'इस तारीख पर अभी कोई भुगतान दर्ज नहीं हुआ है।' : 'No payments recorded for this date yet.'}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-800/70 rounded-xl border border-slate-800 bg-slate-950/50 px-3">
                    {displayedCollections.map(col => (
                      <div key={col.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono font-bold text-indigo-300">{col.receiptNo}</span>
                            <span className="text-[10px] uppercase font-bold text-slate-400">
                              {col.paymentMode.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="font-bold text-white truncate">{col.customerName}</p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            {col.loanNo} · Inst #{col.installmentNo} · {formatDateIndian(col.date)} {col.time}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono font-extrabold text-emerald-400 tabular-nums mr-1">
                            {formatINR(col.totalAmount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onViewReceipt(col)}
                            className="px-2 py-1 text-[10px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md border border-slate-700 cursor-pointer"
                          >
                            {isHi ? 'रसीद' : 'Slip'}
                          </button>
                          {canRemove ? (
                            <button
                              type="button"
                              onClick={() => handleOpenDeleteModal(col)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-rose-300 bg-rose-500/15 hover:bg-rose-600 hover:text-white rounded-md border border-rose-500/30 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>{isHi ? 'हटाएं' : 'Remove'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={handleLockClick}
                              title={isHi ? 'सुपरवाइजर पासवर्ड से अनलॉक करें' : 'Unlock with Supervisor Password'}
                              className="p-1 text-slate-500 bg-slate-900 rounded-md border border-slate-800 cursor-pointer"
                            >
                              <Lock className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!canRemove && (
                  <p className="text-[11px] text-slate-400 flex items-center gap-1.5 px-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>
                      {isHi
                        ? 'गलत एंट्री हटाने के लिए ऊपर Lock आइकन दबाकर सुपरवाइजर पासवर्ड डालें।'
                        : 'Tap the Lock icon at top and enter Supervisor Admin password to remove a wrong entry.'}
                    </span>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* PRINT-ONLY FULL A4 TODAY'S COLLECTION SHEET */}
      <div
        ref={collectionPrintRef}
        className="hidden print:block print-page print-page-full bg-white text-slate-900 p-6 border-[6px] border-double border-amber-600"
      >
        <div className="flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
              <div className="flex items-center gap-3">
                <img src={siddhiEmblem} alt="Logo" className="w-12 h-12 rounded-lg border border-slate-900 object-cover" />
                <div>
                  <h1 className="text-lg font-black uppercase text-slate-950">{settings.companyName}</h1>
                  <p className="text-[10px] font-bold text-slate-600">
                    {settings.address} · {settings.rbiMfiReg}
                  </p>
                </div>
              </div>
              <div className="text-right text-[10px] font-mono">
                <p className="font-bold text-slate-950">DAILY COLLECTION SHEET</p>
                <p>{showAllDates ? 'All Dates Consolidated' : `Date: ${formatDateIndian(collectionDateFilter)}`}</p>
                <p>Printed: {formatDateIndian(todayStr)}</p>
              </div>
            </div>

            <div className="text-center py-1 bg-amber-50 border border-amber-400 rounded">
              <h2 className="text-sm font-black uppercase tracking-wide text-slate-950">
                {isHi ? 'आज का कुल कलेक्शन विवरण (ALL CLIENTS)' : "TODAY'S COLLECTION LIST (ALL CLIENTS)"}
              </h2>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
              <div className="p-2 border border-slate-400 rounded bg-slate-50">
                <span className="text-[9px] font-bold text-slate-600 block uppercase">Cash Collected</span>
                <span className="font-mono font-extrabold text-slate-950">{formatINR(totalCashCollected)}</span>
              </div>
              <div className="p-2 border border-slate-400 rounded bg-slate-50">
                <span className="text-[9px] font-bold text-slate-600 block uppercase">UPI Collected</span>
                <span className="font-mono font-extrabold text-slate-950">{formatINR(totalUpiCollected)}</span>
              </div>
              <div className="p-2 border border-slate-400 rounded bg-slate-50">
                <span className="text-[9px] font-bold text-slate-600 block uppercase">Bank Transfer</span>
                <span className="font-mono font-extrabold text-slate-950">{formatINR(totalBankCollected)}</span>
              </div>
              <div className="p-2 border-2 border-slate-900 rounded bg-emerald-50">
                <span className="text-[9px] font-bold text-emerald-900 block uppercase">
                  Grand Total ({displayedCollections.length})
                </span>
                <span className="font-mono font-black text-emerald-950">{formatINR(totalGrandCollected)}</span>
              </div>
            </div>

            <table className="w-full border border-slate-400 text-[10px] border-collapse">
              <thead className="bg-slate-200 text-slate-950 uppercase">
                <tr>
                  <th className="p-1.5 border border-slate-400 text-center w-8">#</th>
                  <th className="p-1.5 border border-slate-400 text-left">Receipt No</th>
                  <th className="p-1.5 border border-slate-400 text-left">Client Name</th>
                  <th className="p-1.5 border border-slate-400 text-left">Loan A/c</th>
                  <th className="p-1.5 border border-slate-400 text-center">Mode</th>
                  <th className="p-1.5 border border-slate-400 text-right">Principal</th>
                  <th className="p-1.5 border border-slate-400 text-right">Interest</th>
                  <th className="p-1.5 border border-slate-400 text-right">Total Paid</th>
                </tr>
              </thead>
              <tbody>
                {displayedCollections.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-4 text-center text-slate-500 border border-slate-300">
                      No collection entries recorded for this date.
                    </td>
                  </tr>
                ) : (
                  displayedCollections.map((col, idx) => (
                    <tr key={col.id}>
                      <td className="p-1.5 border border-slate-300 text-center font-mono">{idx + 1}</td>
                      <td className="p-1.5 border border-slate-300 font-mono font-bold">{col.receiptNo}</td>
                      <td className="p-1.5 border border-slate-300 font-bold">{col.customerName}</td>
                      <td className="p-1.5 border border-slate-300 font-mono">{col.loanNo}</td>
                      <td className="p-1.5 border border-slate-300 text-center uppercase font-semibold">
                        {col.paymentMode.replace('_', ' ')}
                      </td>
                      <td className="p-1.5 border border-slate-300 text-right font-mono">{formatINR(col.principalPaid)}</td>
                      <td className="p-1.5 border border-slate-300 text-right font-mono">{formatINR(col.interestPaid)}</td>
                      <td className="p-1.5 border border-slate-300 text-right font-mono font-bold">{formatINR(col.totalAmount)}</td>
                    </tr>
                  ))
                )}
                <tr className="bg-slate-100 font-black">
                  <td colSpan={5} className="p-1.5 border border-slate-400 text-right uppercase">Total</td>
                  <td className="p-1.5 border border-slate-400 text-right font-mono">{formatINR(totalPrincipalCollected)}</td>
                  <td className="p-1.5 border border-slate-400 text-right font-mono">{formatINR(totalInterestCollected)}</td>
                  <td className="p-1.5 border border-slate-400 text-right font-mono">{formatINR(totalGrandCollected)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="pt-8 mt-auto border-t border-slate-400 flex items-end justify-between text-[10px]">
            <div className="text-center">
              <div className="w-40 border-b border-slate-700 mb-1 h-6"></div>
              <p className="font-bold">Collection Officer / Cashier</p>
            </div>
            <div className="text-center">
              <div className="w-40 border-b border-slate-700 mb-1 h-6"></div>
              <p className="font-bold">Supervisor / Branch Manager</p>
            </div>
          </div>
        </div>
      </div>

      {/* EDIT AMOUNT / CUSTOM COLLECTION MODAL */}
      {editLoan && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 bg-slate-800/80 border-b border-slate-700">
              <div>
                <h3 className="text-sm font-extrabold text-white">{editLoan.customerName}</h3>
                <p className="text-[11px] font-mono text-slate-400">{editLoan.loanNo} · {editLoan.centerName || 'Kendra'}</p>
              </div>
              <button type="button" onClick={() => setEditLoan(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">{isHi ? 'राशि (₹) *' : 'Amount (₹) *'}</label>
                  <input
                    type="number"
                    required
                    min={1}
                    autoFocus
                    value={editAmount}
                    onChange={(e) => setEditAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white font-mono font-bold text-base focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-bold mb-1">{isHi ? 'लेट चार्ज (₹)' : 'Late Fee (₹)'}</label>
                  <input
                    type="number"
                    min={0}
                    value={editLateFee}
                    onChange={(e) => setEditLateFee(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">{isHi ? 'भुगतान माध्यम' : 'Payment Mode'}</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['cash', 'upi', 'bank_transfer'] as PaymentMode[]).map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setEditMode(m)}
                      className={`py-2 rounded-lg text-[11px] font-bold uppercase border cursor-pointer ${
                        editMode === m
                          ? 'bg-[#5b52e8] border-indigo-400 text-white'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      {m.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {editMode === 'cash' ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowDenoms(prev => !prev)}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>{showDenoms ? 'Hide Note Counter' : 'Open Currency Counter'}</span>
                  </button>

                  {showDenoms && (
                    <div className="mt-2 p-3 rounded-xl bg-slate-950 border border-amber-500/30 space-y-2">
                      <div className="grid grid-cols-4 gap-2 text-center">
                        {[
                          { label: '₹500', val: notes500, set: setNotes500 },
                          { label: '₹200', val: notes200, set: setNotes200 },
                          { label: '₹100', val: notes100, set: setNotes100 },
                          { label: '₹50', val: notes50, set: setNotes50 }
                        ].map(item => (
                          <div key={item.label}>
                            <span className="text-[10px] text-slate-400 block">{item.label}</span>
                            <input
                              type="number"
                              min={0}
                              value={item.val}
                              onChange={(e) => item.set(Math.max(0, Number(e.target.value)))}
                              className="w-full px-1 py-1 bg-slate-900 border border-slate-700 rounded text-white font-mono text-center"
                            />
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => denomTotal > 0 && setEditAmount(denomTotal)}
                        className="w-full py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg font-extrabold cursor-pointer"
                      >
                        Apply {formatINR(denomTotal)}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <label className="block text-slate-300 font-bold mb-1">UTR / Reference No</label>
                  <input
                    type="text"
                    placeholder="e.g. UPI-983812901"
                    value={editRefNo}
                    onChange={(e) => setEditRefNo(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block text-slate-300 font-bold mb-1">{isHi ? 'टिप्पणी (वैकल्पिक)' : 'Notes (optional)'}</label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Partial payment / center remarks"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditLoan(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold cursor-pointer"
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#5b52e8] hover:bg-[#4c44d4] text-white rounded-xl font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Receipt className="w-4 h-4" />
                  <span>{isHi ? 'जमा करें' : 'Collect'} {formatINR(editAmount + editLateFee)}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MAKE QR MODAL */}
      {qrLoan && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-slate-800/80 border-b border-slate-700">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <QrCode className="w-4 h-4 text-indigo-300" />
                <span>UPI QR Payment</span>
              </h3>
              <button type="button" onClick={() => setQrLoan(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-center">
              <div
                ref={qrPrintRef}
                className="bg-white text-slate-950 p-4 rounded-xl border-[4px] border-double border-amber-600 inline-flex flex-col items-center space-y-2 w-full"
              >
                <p className="text-xs font-black uppercase">{settings.companyName}</p>
                <p className="text-[11px] font-bold text-slate-700">
                  {qrLoan.customerName} · {qrLoan.loanNo}
                </p>
                <img
                  src={qrImageUrl}
                  alt="UPI QR Code"
                  className="w-48 h-48 object-contain border border-slate-200 rounded-lg p-1"
                  crossOrigin="anonymous"
                />
                <p className="text-lg font-black font-mono tabular-nums">{formatINR(qrAmount)}</p>
                <p className="text-[10px] font-mono text-slate-600">{upiId}</p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={qrAmount}
                  onChange={(e) => setQrAmount(Math.max(1, Number(e.target.value)))}
                  className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono text-sm text-center"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(upiId);
                    setCopiedUpi(true);
                    setTimeout(() => setCopiedUpi(false), 1800);
                  }}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUpi ? 'Copied' : 'UPI ID'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    triggerInstantPrint(qrPrintRef.current, {
                      title: `UPI_QR_${qrLoan.loanNo}`,
                      pageSize: 'auto',
                      withGoldBorder: true
                    })
                  }
                  className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print QR</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetLoan = qrLoan;
                    const amt = qrAmount;
                    setQrLoan(null);
                    submitCollection(targetLoan, amt, 'upi');
                  }}
                  className="py-2.5 px-3 bg-[#5b52e8] hover:bg-[#4c44d4] text-white rounded-xl text-xs font-extrabold cursor-pointer"
                >
                  Mark UPI Paid
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUPERVISOR ADMIN UNLOCK MODAL */}
      {showUnlockModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-amber-500/40 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 bg-amber-950/40 border-b border-amber-500/30">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400" />
                <span>{isHi ? 'सुपरवाइजर अनलॉक' : 'Supervisor Admin Unlock'}</span>
              </h3>
              <button type="button" onClick={() => setShowUnlockModal(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUnlockSubmit} className="p-5 space-y-4 text-xs">
              <p className="text-slate-300">
                {isHi
                  ? 'गलत कलेक्शन एंट्री हटाने के लिए सुपरवाइजर एडमिन पासवर्ड दर्ज करें।'
                  : 'Enter Supervisor Admin password to unlock removing wrong collection entries.'}
              </p>
              <div>
                <input
                  type="password"
                  required
                  autoFocus
                  placeholder="••••••••"
                  value={unlockPassword}
                  onChange={(e) => {
                    setUnlockPassword(e.target.value);
                    setUnlockError('');
                  }}
                  className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                />
                {unlockError && <p className="text-[11px] font-bold text-rose-400 mt-1.5">{unlockError}</p>}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowUnlockModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold cursor-pointer"
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-extrabold cursor-pointer"
                >
                  {isHi ? 'अनलॉक करें' : 'Unlock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PASSWORD-GATED DELETE COLLECTION MODAL */}
      {deleteTarget && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-rose-500/40 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 bg-rose-950/40 border-b border-rose-500/30">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-400" />
                <span>{isHi ? 'कलेक्शन प्रविष्टि हटाएं' : 'Remove Collection Entry'}</span>
              </h3>
              <button type="button" onClick={() => setDeleteTarget(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmDelete} className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <p className="font-bold text-white text-sm">
                  {deleteTarget.customerName} ({deleteTarget.loanNo})
                </p>
                <p className="font-mono text-rose-400 font-bold">
                  {deleteTarget.receiptNo} · {formatINR(deleteTarget.totalAmount)} ({deleteTarget.paymentMode.toUpperCase()})
                </p>
              </div>

              {!supervisorUnlocked && (
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    {isHi ? 'सुपरवाइजर एडमिन पासवर्ड *' : 'Supervisor Admin Password *'}
                  </label>
                  <input
                    type="password"
                    required
                    autoFocus
                    placeholder="••••••••"
                    value={adminPassword}
                    onChange={(e) => {
                      setAdminPassword(e.target.value);
                      setPasswordError('');
                    }}
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-rose-500"
                  />
                  {passwordError && <p className="text-[11px] font-bold text-rose-400 mt-1.5">{passwordError}</p>}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold cursor-pointer"
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-extrabold cursor-pointer"
                >
                  {isHi ? 'हटाएं' : 'Remove Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD COLLECTED CONFIRMATION POPUP (No Slip Preview) */}
      {collectedPopup && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          onClick={() => setCollectedPopup(null)}
        >
          <div
            className="w-full max-w-sm bg-slate-900 border-2 border-emerald-500/60 rounded-2xl shadow-2xl p-6 text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-emerald-400" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-black text-white">
                {isHi ? 'रिकॉर्ड कलेक्ट हो गया!' : 'Record Collected!'}
              </h3>
              <p className="text-xs text-slate-400">
                {isHi ? 'भुगतान सफलतापूर्वक दर्ज कर लिया गया है।' : 'Payment has been successfully submitted.'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">{isHi ? 'ग्राहक:' : 'Client:'}</span>
                <span className="font-bold text-white truncate">{collectedPopup.customerName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">{isHi ? 'लोन खाता:' : 'Loan A/c:'}</span>
                <span className="font-mono font-semibold text-slate-200">{collectedPopup.loanNo}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">{isHi ? 'माध्यम:' : 'Mode:'}</span>
                <span className="font-bold uppercase text-indigo-300">
                  {collectedPopup.paymentMode.replace('_', ' ')}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">{isHi ? 'रसीद नंबर:' : 'Receipt No:'}</span>
                <span className="font-mono text-amber-300">{collectedPopup.receiptNo}</span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                <span className="text-slate-300 font-bold">{isHi ? 'प्राप्त राशि:' : 'Amount Collected:'}</span>
                <span className="text-base font-black font-mono text-emerald-400 tabular-nums">
                  {formatINR(collectedPopup.totalAmount)}
                </span>
              </div>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => setCollectedPopup(null)}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-extrabold shadow-lg transition-colors cursor-pointer"
            >
              {isHi ? 'ठीक है (OK)' : 'OK'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
