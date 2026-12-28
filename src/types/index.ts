export type UserRole = 
  | 'super_admin' 
  | 'branch_manager' 
  | 'loan_officer' 
  | 'collection_officer' 
  | 'accountant' 
  | 'auditor';

export type LoanStatus = 
  | 'draft' 
  | 'submitted' 
  | 'under_verification' 
  | 'credit_approved' 
  | 'disbursed' 
  | 'active' 
  | 'closed' 
  | 'rejected';

export type PaymentFrequency = 'weekly' | 'fortnightly' | 'monthly';
export type InterestType = 'flat' | 'reducing';
export type PaymentMode = 'cash' | 'upi' | 'bank_transfer';

export interface Customer {
  id: string;
  customerId: string; // e.g. CUST-2026-001
  name: string;
  fatherOrHusbandName: string;
  mobile: string;
  alternateMobile?: string;
  dob: string;
  gender: 'female' | 'male' | 'other';
  address: string;
  village: string;
  postOffice: string;
  district: string;
  state: string;
  pinCode: string;
  occupation: string;
  monthlyIncome: number;
  familyMembersCount: number;
  nomineeName: string;
  nomineeRelation: string;
  nomineeMobile: string;
  bankAccountNo: string;
  ifscCode: string;
  bankName: string;
  aadhaarNo: string; // e.g. 5824-9182-3847
  panNo: string; // e.g. ABCDE1234F
  photoUrl?: string;
  status: 'active' | 'inactive' | 'blocked';
  createdAt: string;
  branchId: string;
  centerId?: string;
  groupId?: string;
  // Integrated Loan Proposal & Household Appraisal fields
  proposalNo?: string;
  loanProduct?: string;
  requestedAmount?: number;
  requestedTenure?: number;
  requestedFrequency?: PaymentFrequency;
  loanPurpose?: string;
  monthlyExpenses?: number;
  existingLiabilities?: number;
  officerRecommendation?: 'strongly_recommended' | 'recommended' | 'hold' | 'rejected';
  fieldOfficerName?: string;
  proposalNotes?: string;
}

export interface Group {
  id: string;
  groupId: string; // e.g. GRP-101
  groupName: string;
  centerId: string;
  centerName: string;
  branchId: string;
  leaderCustomerId: string;
  leaderName: string;
  meetingDay: string; // e.g. Monday
  meetingTime: string; // e.g. 10:00 AM
  officerId: string;
  officerName: string;
  memberCustomerIds: string[];
  createdAt: string;
}

export interface Center {
  id: string;
  centerCode: string; // e.g. KND-01
  name: string;
  village: string;
  meetingDay: string;
  meetingTime: string;
  branchId: string;
  branchName: string;
  loanOfficerId: string;
  loanOfficerName: string;
  totalMembers: number;
  activeLoansCount: number;
  totalOutstanding: number;
}

export interface Installment {
  installmentNo: number;
  dueDate: string;
  principalComponent: number;
  interestComponent: number;
  emiAmount: number;
  remainingBalance: number;
  status: 'paid' | 'due' | 'overdue' | 'partial';
  paidDate?: string;
  paidAmount?: number;
  receiptId?: string;
  paymentMode?: PaymentMode;
}

export interface Loan {
  id: string;
  loanNo: string; // e.g. LN-2026-1042
  customerId: string;
  customerName: string;
  customerMobile: string;
  customerVillage: string;
  groupId?: string;
  groupName?: string;
  centerId?: string;
  centerName?: string;
  branchId: string;
  branchName: string;
  loanProduct: 'JLG Micro Loan' | 'Individual Business Loan' | 'Emergency Quick Loan' | 'Small Enterprise Loan' | 'Livestock / Dairy Loan';
  principal: number;
  interestRate: number; // annual percentage e.g. 18
  interestType: InterestType;
  tenure: number; // in installments (e.g. 52 weeks or 12 months)
  frequency: PaymentFrequency;
  processingFeePercent: number;
  processingFeeAmount: number;
  gstAmount: number;
  insuranceAmount: number;
  netDisbursedAmount: number;
  totalInterest: number;
  totalRepayable: number;
  emiAmount: number;
  remainingPrincipal: number;
  totalPaidAmount: number;
  emiSchedule: Installment[];
  status: LoanStatus;
  appliedDate: string;
  approvedDate?: string;
  disbursedDate?: string;
  disbursementMode?: 'cash' | 'bank_transfer' | 'imps';
  disbursementRefNo?: string;
  closedDate?: string;
  purpose: string;
  guarantorName: string;
  guarantorMobile: string;
  guarantorRelation: string;
  guarantorAadhaar: string;
  loanOfficerName: string;
  notes?: string;
}

export interface CollectionTransaction {
  id: string;
  receiptNo: string; // e.g. REC-2026-8941
  loanId: string;
  loanNo: string;
  customerId: string;
  customerName: string;
  groupId?: string;
  centerId?: string;
  centerName?: string;
  branchId: string;
  branchName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  installmentNo: number;
  principalPaid: number;
  interestPaid: number;
  lateFee: number;
  totalAmount: number;
  paymentMode: PaymentMode;
  referenceNo?: string;
  collectorId: string;
  collectorName: string;
  notes?: string;
  isSynced: boolean;
  remainingBalance: number;
}

export interface AccountingEntry {
  id: string;
  voucherNo: string; // e.g. VCH-2026-0042
  date: string;
  type: 'receipt' | 'payment' | 'journal' | 'disbursement';
  category: 
    | 'cash_in_hand' 
    | 'bank_account' 
    | 'loan_disbursement' 
    | 'principal_recovery' 
    | 'interest_income' 
    | 'processing_fee_income' 
    | 'late_fee_income' 
    | 'office_rent' 
    | 'staff_salary' 
    | 'travel_expense' 
    | 'stationery_printing'
    | 'other_income';
  particulars: string;
  debit: number;
  credit: number;
  paymentMode: 'cash' | 'bank' | 'upi';
  referenceId?: string;
  branchId: string;
  branchName: string;
  createdBy: string;
}

export interface Branch {
  id: string;
  code: string; // e.g. BR-GKP
  name: string;
  address: string;
  district: string;
  state: string;
  phone: string;
  managerName: string;
  cashVaultBalance: number;
  bankBalance: number;
  activeBorrowers: number;
  totalDisbursed: number;
  totalOutstanding: number;
  todayTarget: number;
  todayAchieved: number;
}

export interface Employee {
  id: string;
  empId: string; // e.g. EMP-101
  name: string;
  role: UserRole;
  phone: string;
  email: string;
  password?: string;
  branchId: string;
  branchName: string;
  joiningDate: string;
  activeLoanCount: number;
  monthlyTarget: number;
  monthlyAchieved: number;
  avatarUrl?: string;
}

export interface AuthSession {
  user: Employee;
  loginTime: string;
}

export interface RecoveryPTP {
  id: string;
  loanId: string;
  loanNo: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  village: string;
  dpd: number; // Days past due
  overdueAmount: number;
  installmentsOverdue: number;
  promiseDate: string;
  status: 'pending' | 'honored' | 'broken';
  assignedOfficer: string;
  remarks: string;
  contactAttempts: number;
  lastContactDate: string;
}

export interface AppSettings {
  companyName: string;
  tagline: string;
  regNumber: string;
  cin: string;
  pan: string;
  rbiMfiReg: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  currency: string;
  financialYear: string;
  theme: 'navy' | 'emerald' | 'indigo' | 'burgundy' | 'slate';
  darkMode: boolean;
  language: 'en' | 'hi';
  viewMode?: 'desktop' | 'mobile';
}
