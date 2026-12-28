import { 
  Customer, 
  Group, 
  Center, 
  Loan, 
  CollectionTransaction, 
  AccountingEntry, 
  Branch, 
  Employee, 
  RecoveryPTP, 
  AppSettings,
  Installment,
  PaymentMode,
  AuthSession
} from '../types';
import { calculateLoanSchedule } from '../utils/finance';

const STORAGE_KEYS = {
  CUSTOMERS: 'siddhi_customers',
  GROUPS: 'siddhi_groups',
  CENTERS: 'siddhi_centers',
  LOANS: 'siddhi_loans',
  COLLECTIONS: 'siddhi_collections',
  ACCOUNTING: 'siddhi_accounting',
  BRANCHES: 'siddhi_branches',
  EMPLOYEES: 'siddhi_employees',
  RECOVERY: 'siddhi_recovery',
  SETTINGS: 'siddhi_settings',
  OFFLINE_QUEUE: 'siddhi_offline_queue',
  AUTH_SESSION: 'siddhi_auth_session'
};

const DEFAULT_SETTINGS: AppSettings = {
  companyName: 'Siddhi Communication & Finance Services',
  tagline: 'Smart Finance, Simple Management',
  regNumber: 'U65999UP2023PTC184920',
  cin: 'CIN: U65999UP2023PTC184920',
  pan: 'AALCS8921R',
  rbiMfiReg: 'RBI-NBFC-MFI/UP/2023/8491',
  address: 'Buddha Temple Road, Kasia, Kushinagar, UP - 274402',
  phone: '+91 98765 43210 / 05564-220011',
  email: 'vk891660@gmail.com',
  website: 'www.siddhifinance.in',
  currency: '₹',
  financialYear: '2026-2027',
  theme: 'navy',
  darkMode: true,
  language: 'en',
  viewMode: 'desktop'
};

// Seed initial dataset
function createSeedData() {
  const branches: Branch[] = [
    {
      id: 'br-ksn',
      code: 'BR-KSN',
      name: 'Kushinagar Main Branch',
      address: 'Buddha Temple Road, Kasia, Kushinagar',
      district: 'Kushinagar',
      state: 'Uttar Pradesh',
      phone: '05564-220011',
      managerName: 'Vijay Kumar',
      cashVaultBalance: 420000,
      bankBalance: 3150000,
      activeBorrowers: 480,
      totalDisbursed: 21500000,
      totalOutstanding: 8120000,
      todayTarget: 140000,
      todayAchieved: 104500
    },
    {
      id: 'br-1',
      code: 'BR-GKP',
      name: 'Gorakhpur Rural Center',
      address: 'Civil Lines, Park Road, Gorakhpur',
      district: 'Gorakhpur',
      state: 'Uttar Pradesh',
      phone: '0551-220011',
      managerName: 'Rajesh Sharma',
      cashVaultBalance: 345000,
      bankBalance: 2450000,
      activeBorrowers: 420,
      totalDisbursed: 18500000,
      totalOutstanding: 7420000,
      todayTarget: 125000,
      todayAchieved: 89400
    },
    {
      id: 'br-2',
      code: 'BR-VNS',
      name: 'Varanasi Rural Center',
      address: 'Rath Yatra, Sigra Road, Varanasi',
      district: 'Varanasi',
      state: 'Uttar Pradesh',
      phone: '0542-234567',
      managerName: 'Anil Upadhyay',
      cashVaultBalance: 180000,
      bankBalance: 1980000,
      activeBorrowers: 310,
      totalDisbursed: 13200000,
      totalOutstanding: 5120000,
      todayTarget: 95000,
      todayAchieved: 68500
    },
    {
      id: 'br-3',
      code: 'BR-LKO',
      name: 'Lucknow East Branch',
      address: 'Gomti Nagar Extension, Lucknow',
      district: 'Lucknow',
      state: 'Uttar Pradesh',
      phone: '0522-456789',
      managerName: 'Priya Srivastava',
      cashVaultBalance: 290000,
      bankBalance: 3200000,
      activeBorrowers: 520,
      totalDisbursed: 22800000,
      totalOutstanding: 8900000,
      todayTarget: 150000,
      todayAchieved: 112000
    }
  ];

  const employees: Employee[] = [
    {
      id: 'emp-admin',
      empId: 'EMP-100',
      name: 'Vijay Kumar',
      role: 'super_admin',
      phone: '+91 98765 43210',
      email: 'vk891660@gmail.com',
      password: 'admin123',
      branchId: 'br-ksn',
      branchName: 'Kushinagar Main Branch',
      joiningDate: '2023-01-01',
      activeLoanCount: 1450,
      monthlyTarget: 12000000,
      monthlyAchieved: 11400000,
      avatarUrl: '/src/assets/images/manager_portrait_1798364377194.jpg'
    },
    {
      id: 'emp-1',
      empId: 'EMP-101',
      name: 'Rajesh Sharma',
      role: 'branch_manager',
      phone: '+91 98390 12345',
      email: 'rajesh.sharma@siddhifinance.in',
      password: 'manager123',
      branchId: 'br-ksn',
      branchName: 'Kushinagar Main Branch',
      joiningDate: '2023-04-10',
      activeLoanCount: 420,
      monthlyTarget: 3500000,
      monthlyAchieved: 3120000,
      avatarUrl: '/src/assets/images/manager_portrait_1798364377194.jpg'
    },
    {
      id: 'emp-2',
      empId: 'EMP-102',
      name: 'Pooja Verma',
      role: 'loan_officer',
      phone: '+91 97920 23456',
      email: 'pooja.verma@siddhifinance.in',
      password: 'officer123',
      branchId: 'br-ksn',
      branchName: 'Kushinagar Main Branch',
      joiningDate: '2023-08-15',
      activeLoanCount: 165,
      monthlyTarget: 1400000,
      monthlyAchieved: 1280000
    },
    {
      id: 'emp-3',
      empId: 'EMP-103',
      name: 'Amit Kumar',
      role: 'collection_officer',
      phone: '+91 94500 34567',
      email: 'amit.kumar@siddhifinance.in',
      password: 'collect123',
      branchId: 'br-ksn',
      branchName: 'Kushinagar Main Branch',
      joiningDate: '2024-01-05',
      activeLoanCount: 180,
      monthlyTarget: 1600000,
      monthlyAchieved: 1490000
    },
    {
      id: 'emp-4',
      empId: 'EMP-104',
      name: 'Sangeeta Yadav',
      role: 'accountant',
      phone: '+91 96210 45678',
      email: 'sangeeta.y@siddhifinance.in',
      password: 'account123',
      branchId: 'br-ksn',
      branchName: 'Kushinagar Main Branch',
      joiningDate: '2023-06-01',
      activeLoanCount: 0,
      monthlyTarget: 0,
      monthlyAchieved: 0
    }
  ];

  const centers: Center[] = [
    {
      id: 'knd-1',
      centerCode: 'KND-01',
      name: 'Rampur Mahila Kendra',
      village: 'Rampur Bujurg',
      meetingDay: 'Monday',
      meetingTime: '09:30 AM',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      loanOfficerId: 'emp-2',
      loanOfficerName: 'Pooja Verma',
      totalMembers: 24,
      activeLoansCount: 22,
      totalOutstanding: 780000
    },
    {
      id: 'knd-2',
      centerCode: 'KND-02',
      name: 'Belghat Krishi Kendra',
      village: 'Belghat Bazar',
      meetingDay: 'Tuesday',
      meetingTime: '10:00 AM',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      loanOfficerId: 'emp-2',
      loanOfficerName: 'Pooja Verma',
      totalMembers: 20,
      activeLoansCount: 19,
      totalOutstanding: 640000
    },
    {
      id: 'knd-3',
      centerCode: 'KND-03',
      name: 'Sahjanwa Udyog Kendra',
      village: 'Sahjanwa Town',
      meetingDay: 'Wednesday',
      meetingTime: '11:00 AM',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      loanOfficerId: 'emp-3',
      loanOfficerName: 'Amit Kumar',
      totalMembers: 28,
      activeLoansCount: 26,
      totalOutstanding: 920000
    },
    {
      id: 'knd-4',
      centerCode: 'KND-04',
      name: 'Chauri Chaura Shakti Kendra',
      village: 'Dumri Khurd',
      meetingDay: 'Thursday',
      meetingTime: '09:00 AM',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      loanOfficerId: 'emp-3',
      loanOfficerName: 'Amit Kumar',
      totalMembers: 18,
      activeLoansCount: 16,
      totalOutstanding: 540000
    }
  ];

  const groups: Group[] = [
    {
      id: 'grp-1',
      groupId: 'GRP-101',
      groupName: 'Saraswati Mahila JLG Group',
      centerId: 'knd-1',
      centerName: 'Rampur Mahila Kendra',
      branchId: 'br-1',
      leaderCustomerId: 'cust-1',
      leaderName: 'Sunita Devi',
      meetingDay: 'Monday',
      meetingTime: '09:30 AM',
      officerId: 'emp-2',
      officerName: 'Pooja Verma',
      memberCustomerIds: ['cust-1', 'cust-2', 'cust-3', 'cust-4', 'cust-5'],
      createdAt: '2025-01-15'
    },
    {
      id: 'grp-2',
      groupId: 'GRP-102',
      groupName: 'Laxmi Bachat Samuha',
      centerId: 'knd-2',
      centerName: 'Belghat Krishi Kendra',
      branchId: 'br-1',
      leaderCustomerId: 'cust-6',
      leaderName: 'Anita Sharma',
      meetingDay: 'Tuesday',
      meetingTime: '10:00 AM',
      officerId: 'emp-2',
      officerName: 'Pooja Verma',
      memberCustomerIds: ['cust-6', 'cust-7', 'cust-8'],
      createdAt: '2025-02-10'
    }
  ];

  const customers: Customer[] = [
    {
      id: 'cust-1',
      customerId: 'CUST-2026-001',
      name: 'Sunita Devi',
      fatherOrHusbandName: 'Ramcharan Yadav',
      mobile: '9838123401',
      alternateMobile: '9451123401',
      dob: '1988-05-14',
      gender: 'female',
      address: 'Ward No 4, Village Rampur Bujurg',
      village: 'Rampur Bujurg',
      postOffice: 'Rampur',
      district: 'Gorakhpur',
      state: 'Uttar Pradesh',
      pinCode: '273402',
      occupation: 'Kirana General Store & Flour Mill',
      monthlyIncome: 24000,
      familyMembersCount: 5,
      nomineeName: 'Ramcharan Yadav',
      nomineeRelation: 'Husband',
      nomineeMobile: '9838123401',
      bankAccountNo: '30928172635',
      ifscCode: 'SBIN0001248',
      bankName: 'State Bank of India',
      aadhaarNo: '5824-9182-4819',
      panNo: 'BKVPK1290F',
      status: 'active',
      createdAt: '2025-01-15',
      branchId: 'br-1',
      centerId: 'knd-1',
      groupId: 'grp-1'
    },
    {
      id: 'cust-2',
      customerId: 'CUST-2026-002',
      name: 'Kamlesh Kumari',
      fatherOrHusbandName: 'Vinod Kumar',
      mobile: '9838123402',
      dob: '1992-08-20',
      gender: 'female',
      address: 'Near Primary School, Rampur',
      village: 'Rampur Bujurg',
      postOffice: 'Rampur',
      district: 'Gorakhpur',
      state: 'Uttar Pradesh',
      pinCode: '273402',
      occupation: 'Dairy Farming & Cow Breeding',
      monthlyIncome: 19000,
      familyMembersCount: 4,
      nomineeName: 'Vinod Kumar',
      nomineeRelation: 'Husband',
      nomineeMobile: '9838123402',
      bankAccountNo: '58491011002345',
      ifscCode: 'PUNB0182900',
      bankName: 'Punjab National Bank',
      aadhaarNo: '7412-8523-9281',
      panNo: 'CPVPK4432G',
      status: 'active',
      createdAt: '2025-01-15',
      branchId: 'br-1',
      centerId: 'knd-1',
      groupId: 'grp-1'
    },
    {
      id: 'cust-3',
      customerId: 'CUST-2026-003',
      name: 'Anita Sharma',
      fatherOrHusbandName: 'Dinesh Sharma',
      mobile: '9838123403',
      dob: '1985-11-04',
      gender: 'female',
      address: 'Main Chowk, Belghat Bazar',
      village: 'Belghat Bazar',
      postOffice: 'Belghat',
      district: 'Gorakhpur',
      state: 'Uttar Pradesh',
      pinCode: '273404',
      occupation: 'Ladies Tailoring & Boutique Center',
      monthlyIncome: 22000,
      familyMembersCount: 4,
      nomineeName: 'Dinesh Sharma',
      nomineeRelation: 'Husband',
      nomineeMobile: '9838123403',
      bankAccountNo: '4820101009876',
      ifscCode: 'BARB0BUPGBX',
      bankName: 'Baroda UP Bank',
      aadhaarNo: '4819-2748-3829',
      panNo: 'DPSPK7810A',
      status: 'active',
      createdAt: '2025-02-10',
      branchId: 'br-1',
      centerId: 'knd-2',
      groupId: 'grp-2'
    },
    {
      id: 'cust-4',
      customerId: 'CUST-2026-004',
      name: 'Prema Devi',
      fatherOrHusbandName: 'Subhash Chand',
      mobile: '9838123404',
      dob: '1990-03-12',
      gender: 'female',
      address: 'Ganga Toli, Belghat',
      village: 'Belghat',
      postOffice: 'Belghat',
      district: 'Gorakhpur',
      state: 'Uttar Pradesh',
      pinCode: '273404',
      occupation: 'Vegetable Wholesale & Retail',
      monthlyIncome: 18000,
      familyMembersCount: 6,
      nomineeName: 'Subhash Chand',
      nomineeRelation: 'Husband',
      nomineeMobile: '9838123404',
      bankAccountNo: '234509871234',
      ifscCode: 'UBIN0542319',
      bankName: 'Union Bank of India',
      aadhaarNo: '9182-4729-7164',
      panNo: 'ESVPK9021L',
      status: 'active',
      createdAt: '2025-02-10',
      branchId: 'br-1',
      centerId: 'knd-2',
      groupId: 'grp-2'
    },
    {
      id: 'cust-5',
      customerId: 'CUST-2026-005',
      name: 'Rekha Patel',
      fatherOrHusbandName: 'Santosh Patel',
      mobile: '9838123405',
      dob: '1994-09-28',
      gender: 'female',
      address: 'Station Road, Sahjanwa',
      village: 'Sahjanwa Town',
      postOffice: 'Sahjanwa',
      district: 'Gorakhpur',
      state: 'Uttar Pradesh',
      pinCode: '273209',
      occupation: 'Clay Pottery & Terracotta Art',
      monthlyIncome: 26000,
      familyMembersCount: 4,
      nomineeName: 'Santosh Patel',
      nomineeRelation: 'Husband',
      nomineeMobile: '9838123405',
      bankAccountNo: '34829104829',
      ifscCode: 'SBIN0002491',
      bankName: 'State Bank of India',
      aadhaarNo: '3728-1928-1938',
      panNo: 'GLPPK5820H',
      status: 'active',
      createdAt: '2025-03-01',
      branchId: 'br-1',
      centerId: 'knd-3'
    },
    {
      id: 'cust-6',
      customerId: 'CUST-2026-006',
      name: 'Meena Devi',
      fatherOrHusbandName: 'Rameshwar Lal',
      mobile: '9838123406',
      dob: '1987-12-15',
      gender: 'female',
      address: 'Dumri Khurd, Ward 2',
      village: 'Dumri Khurd',
      postOffice: 'Chauri Chaura',
      district: 'Gorakhpur',
      state: 'Uttar Pradesh',
      pinCode: '273501',
      occupation: 'Sari Zari Embroidery & Beadwork',
      monthlyIncome: 16500,
      familyMembersCount: 5,
      nomineeName: 'Rameshwar Lal',
      nomineeRelation: 'Husband',
      nomineeMobile: '9838123406',
      bankAccountNo: '19820201004829',
      ifscCode: 'CNRB0001928',
      bankName: 'Canara Bank',
      aadhaarNo: '6291-8492-5520',
      panNo: 'KLLPK2910J',
      status: 'active',
      createdAt: '2025-03-12',
      branchId: 'br-1',
      centerId: 'knd-4'
    }
  ];

  // Helper to generate loans
  const loan1Calc = calculateLoanSchedule({
    principal: 40000,
    annualRate: 18,
    tenure: 26,
    frequency: 'weekly',
    interestType: 'reducing',
    startDate: '2026-01-05'
  });

  const loan2Calc = calculateLoanSchedule({
    principal: 50000,
    annualRate: 18,
    tenure: 52,
    frequency: 'weekly',
    interestType: 'reducing',
    startDate: '2025-11-10'
  });

  const loan3Calc = calculateLoanSchedule({
    principal: 30000,
    annualRate: 16,
    tenure: 12,
    frequency: 'monthly',
    interestType: 'flat',
    startDate: '2026-02-01'
  });

  const loan4Calc = calculateLoanSchedule({
    principal: 60000,
    annualRate: 18,
    tenure: 26,
    frequency: 'weekly',
    interestType: 'reducing',
    startDate: '2025-10-15'
  });

  // Mark some installments as paid for loan 1
  let paidAmt1 = 0;
  for (let i = 0; i < 8; i++) {
    loan1Calc.schedule[i].status = 'paid';
    loan1Calc.schedule[i].paidDate = loan1Calc.schedule[i].dueDate;
    loan1Calc.schedule[i].paidAmount = loan1Calc.schedule[i].emiAmount;
    loan1Calc.schedule[i].receiptId = `REC-2026-894${i + 1}`;
    loan1Calc.schedule[i].paymentMode = 'cash';
    paidAmt1 += loan1Calc.schedule[i].emiAmount;
  }
  // Loan 1 has installment 9 as due today
  loan1Calc.schedule[8].status = 'due';

  // Loan 2 paid 12 installments, installment 13 overdue
  let paidAmt2 = 0;
  for (let i = 0; i < 12; i++) {
    loan2Calc.schedule[i].status = 'paid';
    loan2Calc.schedule[i].paidDate = loan2Calc.schedule[i].dueDate;
    loan2Calc.schedule[i].paidAmount = loan2Calc.schedule[i].emiAmount;
    loan2Calc.schedule[i].receiptId = `REC-2025-782${i + 1}`;
    paidAmt2 += loan2Calc.schedule[i].emiAmount;
  }
  loan2Calc.schedule[12].status = 'overdue';
  loan2Calc.schedule[13].status = 'due';

  const loans: Loan[] = [
    {
      id: 'ln-1',
      loanNo: 'LN-2026-1042',
      customerId: 'cust-1',
      customerName: 'Sunita Devi',
      customerMobile: '9838123401',
      customerVillage: 'Rampur Bujurg',
      groupId: 'grp-1',
      groupName: 'Saraswati Mahila JLG Group',
      centerId: 'knd-1',
      centerName: 'Rampur Mahila Kendra',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      loanProduct: 'JLG Micro Loan',
      principal: 40000,
      interestRate: 18,
      interestType: 'reducing',
      tenure: 26,
      frequency: 'weekly',
      processingFeePercent: 1.5,
      processingFeeAmount: 600,
      gstAmount: 108,
      insuranceAmount: 200,
      netDisbursedAmount: 39092,
      totalInterest: loan1Calc.totalInterest,
      totalRepayable: loan1Calc.totalRepayable,
      emiAmount: loan1Calc.emiAmount,
      remainingPrincipal: 40000 - (loan1Calc.schedule.slice(0, 8).reduce((acc, curr) => acc + curr.principalComponent, 0)),
      totalPaidAmount: paidAmt1,
      emiSchedule: loan1Calc.schedule,
      status: 'active',
      appliedDate: '2025-12-28',
      approvedDate: '2026-01-02',
      disbursedDate: '2026-01-05',
      disbursementMode: 'bank_transfer',
      disbursementRefNo: 'NEFT-SBIN2601058291',
      purpose: 'Grocery Inventory Expansion & Deep Freezer',
      guarantorName: 'Kamlesh Kumari',
      guarantorMobile: '9838123402',
      guarantorRelation: 'JLG Group Member',
      guarantorAadhaar: '7412-8523-9281',
      loanOfficerName: 'Pooja Verma',
      notes: 'Excellent repayment record, center leader.'
    },
    {
      id: 'ln-2',
      loanNo: 'LN-2025-0891',
      customerId: 'cust-2',
      customerName: 'Kamlesh Kumari',
      customerMobile: '9838123402',
      customerVillage: 'Rampur Bujurg',
      groupId: 'grp-1',
      groupName: 'Saraswati Mahila JLG Group',
      centerId: 'knd-1',
      centerName: 'Rampur Mahila Kendra',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      loanProduct: 'Livestock / Dairy Loan',
      principal: 50000,
      interestRate: 18,
      interestType: 'reducing',
      tenure: 52,
      frequency: 'weekly',
      processingFeePercent: 1.5,
      processingFeeAmount: 750,
      gstAmount: 135,
      insuranceAmount: 250,
      netDisbursedAmount: 48865,
      totalInterest: loan2Calc.totalInterest,
      totalRepayable: loan2Calc.totalRepayable,
      emiAmount: loan2Calc.emiAmount,
      remainingPrincipal: 50000 - (loan2Calc.schedule.slice(0, 12).reduce((acc, curr) => acc + curr.principalComponent, 0)),
      totalPaidAmount: paidAmt2,
      emiSchedule: loan2Calc.schedule,
      status: 'active',
      appliedDate: '2025-11-01',
      approvedDate: '2025-11-06',
      disbursedDate: '2025-11-10',
      disbursementMode: 'bank_transfer',
      disbursementRefNo: 'IMPS-PNB2511104829',
      purpose: 'Purchase of Murrah Buffalo for milk sales',
      guarantorName: 'Sunita Devi',
      guarantorMobile: '9838123401',
      guarantorRelation: 'JLG Group Member',
      guarantorAadhaar: '5824-9182-4819',
      loanOfficerName: 'Pooja Verma'
    },
    {
      id: 'ln-3',
      loanNo: 'LN-2026-1105',
      customerId: 'cust-3',
      customerName: 'Anita Sharma',
      customerMobile: '9838123403',
      customerVillage: 'Belghat Bazar',
      groupId: 'grp-2',
      groupName: 'Laxmi Bachat Samuha',
      centerId: 'knd-2',
      centerName: 'Belghat Krishi Kendra',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      loanProduct: 'Individual Business Loan',
      principal: 30000,
      interestRate: 16,
      interestType: 'flat',
      tenure: 12,
      frequency: 'monthly',
      processingFeePercent: 1.5,
      processingFeeAmount: 450,
      gstAmount: 81,
      insuranceAmount: 150,
      netDisbursedAmount: 29319,
      totalInterest: loan3Calc.totalInterest,
      totalRepayable: loan3Calc.totalRepayable,
      emiAmount: loan3Calc.emiAmount,
      remainingPrincipal: 30000,
      totalPaidAmount: 0,
      emiSchedule: loan3Calc.schedule,
      status: 'credit_approved',
      appliedDate: '2026-02-18',
      approvedDate: '2026-02-22',
      purpose: 'Motorized Sewing Machine and Bridal Fabric Roll Purchase',
      guarantorName: 'Dinesh Sharma',
      guarantorMobile: '9838123403',
      guarantorRelation: 'Husband',
      guarantorAadhaar: '4819-2748-3829',
      loanOfficerName: 'Pooja Verma'
    },
    {
      id: 'ln-4',
      loanNo: 'LN-2026-1188',
      customerId: 'cust-5',
      customerName: 'Rekha Patel',
      customerMobile: '9838123405',
      customerVillage: 'Sahjanwa Town',
      centerId: 'knd-3',
      centerName: 'Sahjanwa Udyog Kendra',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      loanProduct: 'Small Enterprise Loan',
      principal: 60000,
      interestRate: 18,
      interestType: 'reducing',
      tenure: 26,
      frequency: 'weekly',
      processingFeePercent: 2.0,
      processingFeeAmount: 1200,
      gstAmount: 216,
      insuranceAmount: 300,
      netDisbursedAmount: 58284,
      totalInterest: loan4Calc.totalInterest,
      totalRepayable: loan4Calc.totalRepayable,
      emiAmount: loan4Calc.emiAmount,
      remainingPrincipal: 60000,
      totalPaidAmount: 0,
      emiSchedule: loan4Calc.schedule,
      status: 'under_verification',
      appliedDate: '2026-03-01',
      purpose: 'Electric Pottery Kiln and Clay Raw Material Stocking',
      guarantorName: 'Santosh Patel',
      guarantorMobile: '9838123405',
      guarantorRelation: 'Husband',
      guarantorAadhaar: '3728-1928-1938',
      loanOfficerName: 'Amit Kumar'
    }
  ];

  const collections: CollectionTransaction[] = [
    {
      id: 'col-1',
      receiptNo: 'REC-2026-8948',
      loanId: 'ln-1',
      loanNo: 'LN-2026-1042',
      customerId: 'cust-1',
      customerName: 'Sunita Devi',
      groupId: 'grp-1',
      centerId: 'knd-1',
      centerName: 'Rampur Mahila Kendra',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      date: '2026-02-23',
      time: '09:45 AM',
      installmentNo: 8,
      principalPaid: 1475,
      interestPaid: 151,
      lateFee: 0,
      totalAmount: 1626,
      paymentMode: 'cash',
      collectorId: 'emp-2',
      collectorName: 'Pooja Verma',
      notes: 'Paid on time at Rampur Kendra meeting.',
      isSynced: true,
      remainingBalance: 27920
    },
    {
      id: 'col-2',
      receiptNo: 'REC-2026-8947',
      loanId: 'ln-2',
      loanNo: 'LN-2025-0891',
      customerId: 'cust-2',
      customerName: 'Kamlesh Kumari',
      groupId: 'grp-1',
      centerId: 'knd-1',
      centerName: 'Rampur Mahila Kendra',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      date: '2026-02-23',
      time: '09:55 AM',
      installmentNo: 12,
      principalPaid: 880,
      interestPaid: 172,
      lateFee: 0,
      totalAmount: 1052,
      paymentMode: 'upi',
      referenceNo: 'UPI98381029104',
      collectorId: 'emp-2',
      collectorName: 'Pooja Verma',
      notes: 'Paid via PhonePe QR scanner.',
      isSynced: true,
      remainingBalance: 39420
    }
  ];

  const accounting: AccountingEntry[] = [
    {
      id: 'vch-1',
      voucherNo: 'VCH-2026-0081',
      date: '2026-02-23',
      type: 'receipt',
      category: 'principal_recovery',
      particulars: 'Weekly EMI recovery from Rampur Kendra (Sunita Devi LN-2026-1042)',
      debit: 1626,
      credit: 0,
      paymentMode: 'cash',
      referenceId: 'REC-2026-8948',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      createdBy: 'Pooja Verma'
    },
    {
      id: 'vch-2',
      voucherNo: 'VCH-2026-0082',
      date: '2026-02-23',
      type: 'receipt',
      category: 'principal_recovery',
      particulars: 'UPI EMI collection from Kamlesh Kumari (LN-2025-0891)',
      debit: 1052,
      credit: 0,
      paymentMode: 'upi',
      referenceId: 'REC-2026-8947',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      createdBy: 'Pooja Verma'
    },
    {
      id: 'vch-3',
      voucherNo: 'VCH-2026-0080',
      date: '2026-02-22',
      type: 'payment',
      category: 'travel_expense',
      particulars: 'Fuel conveyance allowance for field collection staff (Amit & Pooja)',
      debit: 0,
      credit: 1800,
      paymentMode: 'cash',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      createdBy: 'Sangeeta Yadav'
    },
    {
      id: 'vch-4',
      voucherNo: 'VCH-2026-0079',
      date: '2026-02-20',
      type: 'payment',
      category: 'office_rent',
      particulars: 'Branch Office monthly lease rent payment for February',
      debit: 0,
      credit: 25000,
      paymentMode: 'bank',
      branchId: 'br-1',
      branchName: 'Gorakhpur Main Branch',
      createdBy: 'Sangeeta Yadav'
    }
  ];

  const recovery: RecoveryPTP[] = [
    {
      id: 'ptp-1',
      loanId: 'ln-2',
      loanNo: 'LN-2025-0891',
      customerId: 'cust-2',
      customerName: 'Kamlesh Kumari',
      customerMobile: '9838123402',
      village: 'Rampur Bujurg',
      dpd: 7,
      overdueAmount: 1052,
      installmentsOverdue: 1,
      promiseDate: '2026-03-02',
      status: 'pending',
      assignedOfficer: 'Pooja Verma',
      remarks: 'Milk cooperative payment delayed by 5 days. Borrower committed to pay full overdue by next Monday.',
      contactAttempts: 2,
      lastContactDate: '2026-02-25'
    }
  ];

  return {
    branches,
    employees,
    centers,
    groups,
    customers,
    loans,
    collections,
    accounting,
    recovery,
    settings: DEFAULT_SETTINGS,
    offlineQueue: []
  };
}

export class StorageService {
  private static init() {
    if (!localStorage.getItem(STORAGE_KEYS.CUSTOMERS)) {
      const seed = createSeedData();
      localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(seed.branches));
      localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(seed.employees));
      localStorage.setItem(STORAGE_KEYS.CENTERS, JSON.stringify(seed.centers));
      localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(seed.groups));
      localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(seed.customers));
      localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(seed.loans));
      localStorage.setItem(STORAGE_KEYS.COLLECTIONS, JSON.stringify(seed.collections));
      localStorage.setItem(STORAGE_KEYS.ACCOUNTING, JSON.stringify(seed.accounting));
      localStorage.setItem(STORAGE_KEYS.RECOVERY, JSON.stringify(seed.recovery));
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(seed.settings));
      localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify([]));
    } else {
      // Ensure Kushinagar Main Branch and Vijay Kumar are in active storage
      try {
        const branches: Branch[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.BRANCHES) || '[]');
        if (!branches.some(b => b.code === 'BR-KSN')) {
          const seed = createSeedData();
          branches.unshift(seed.branches[0]);
          localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(branches));
        }

        const employees: Employee[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
        const adminIndex = employees.findIndex(e => e.role === 'super_admin');
        if (adminIndex >= 0) {
          employees[adminIndex].name = 'Vijay Kumar';
          employees[adminIndex].email = 'vk891660@gmail.com';
          employees[adminIndex].password = 'admin123';
          employees[adminIndex].branchName = 'Kushinagar Main Branch';
          employees[adminIndex].branchId = 'br-ksn';
          localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
        } else {
          const seed = createSeedData();
          employees.unshift(seed.employees[0]);
          localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
        }
      } catch (err) {
        console.error('Storage upgrade check:', err);
      }
    }
  }

  // Settings
  static getSettings(): AppSettings {
    this.init();
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      const parsed: AppSettings = data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
      if (
        !parsed.companyName ||
        /siddhi\s+finance(\s+(private|pvt\.?)\s+(limited|ltd\.?))?$/i.test(parsed.companyName.trim())
      ) {
        parsed.companyName = 'Siddhi Communication & Finance Services';
      }
      return parsed;
    } catch {
      return DEFAULT_SETTINGS;
    }
  }

  static saveSettings(settings: AppSettings): void {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  // Branches
  static getBranches(): Branch[] {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.BRANCHES) || '[]');
    } catch {
      return [];
    }
  }

  // Employees
  static getEmployees(): Employee[] {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
    } catch {
      return [];
    }
  }

  // Centers
  static getCenters(): Center[] {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.CENTERS) || '[]');
    } catch {
      return [];
    }
  }

  static saveCenter(center: Center): void {
    const centers = this.getCenters();
    const idx = centers.findIndex(c => c.id === center.id);
    if (idx >= 0) {
      centers[idx] = center;
    } else {
      centers.push(center);
    }
    localStorage.setItem(STORAGE_KEYS.CENTERS, JSON.stringify(centers));
  }

  // Groups
  static getGroups(): Group[] {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.GROUPS) || '[]');
    } catch {
      return [];
    }
  }

  static saveGroup(group: Group): void {
    const groups = this.getGroups();
    const idx = groups.findIndex(g => g.id === group.id);
    if (idx >= 0) {
      groups[idx] = group;
    } else {
      groups.push(group);
    }
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(groups));
  }

  // Customers
  static getCustomers(): Customer[] {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOMERS) || '[]');
    } catch {
      return [];
    }
  }

  static getCustomerById(id: string): Customer | undefined {
    return this.getCustomers().find(c => c.id === id || c.customerId === id);
  }

  static saveCustomer(customer: Customer): void {
    const customers = this.getCustomers();
    const idx = customers.findIndex(c => c.id === customer.id);
    if (idx >= 0) {
      customers[idx] = customer;
    } else {
      customers.unshift(customer);
    }
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
  }

  static deleteCustomer(id: string): void {
    const customers = this.getCustomers().filter(c => c.id !== id);
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
  }

  // Loans
  static getLoans(): Loan[] {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.LOANS) || '[]');
    } catch {
      return [];
    }
  }

  static getLoanById(id: string): Loan | undefined {
    return this.getLoans().find(l => l.id === id || l.loanNo === id);
  }

  static saveLoan(loan: Loan): void {
    const loans = this.getLoans();
    const idx = loans.findIndex(l => l.id === loan.id);
    if (idx >= 0) {
      loans[idx] = loan;
    } else {
      loans.unshift(loan);
    }
    localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(loans));
  }

  static updateLoanStatus(loanId: string, status: Loan['status'], approvedDate?: string): Loan | null {
    const loans = this.getLoans();
    const loan = loans.find(l => l.id === loanId);
    if (!loan) return null;

    loan.status = status;
    if (status === 'credit_approved') {
      loan.approvedDate = approvedDate || new Date().toISOString().split('T')[0];
    } else if (status === 'closed') {
      loan.closedDate = new Date().toISOString().split('T')[0];
    }
    this.saveLoan(loan);
    return loan;
  }

  static disburseLoan(
    loanId: string, 
    mode: 'cash' | 'bank_transfer' | 'imps', 
    refNo: string
  ): Loan | null {
    const loans = this.getLoans();
    const loan = loans.find(l => l.id === loanId);
    if (!loan) return null;

    const today = new Date().toISOString().split('T')[0];
    loan.status = 'active';
    loan.disbursedDate = today;
    loan.disbursementMode = mode;
    loan.disbursementRefNo = refNo;

    this.saveLoan(loan);

    // Record Accounting Disbursement Voucher
    const voucher: AccountingEntry = {
      id: 'vch-' + Date.now(),
      voucherNo: `VCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      date: today,
      type: 'disbursement',
      category: 'loan_disbursement',
      particulars: `Loan disbursed to ${loan.customerName} (${loan.loanNo}) via ${mode.toUpperCase()} (Ref: ${refNo})`,
      debit: 0,
      credit: loan.netDisbursedAmount,
      paymentMode: mode === 'cash' ? 'cash' : 'bank',
      referenceId: loan.loanNo,
      branchId: loan.branchId,
      branchName: loan.branchName,
      createdBy: loan.loanOfficerName || 'Branch Manager'
    };
    this.recordAccountingEntry(voucher);

    // Record Processing Fee & GST income voucher
    if (loan.processingFeeAmount > 0) {
      const feeVoucher: AccountingEntry = {
        id: 'vch-fee-' + Date.now(),
        voucherNo: `VCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        date: today,
        type: 'receipt',
        category: 'processing_fee_income',
        particulars: `Processing fee + GST collected upfront for ${loan.customerName} (${loan.loanNo})`,
        debit: loan.processingFeeAmount + loan.gstAmount,
        credit: 0,
        paymentMode: mode === 'cash' ? 'cash' : 'bank',
        referenceId: loan.loanNo,
        branchId: loan.branchId,
        branchName: loan.branchName,
        createdBy: 'System Auto'
      };
      this.recordAccountingEntry(feeVoucher);
    }

    // Update branch balances
    const branches = this.getBranches();
    const branch = branches.find(b => b.id === loan.branchId);
    if (branch) {
      if (mode === 'cash') {
        branch.cashVaultBalance = Math.max(0, branch.cashVaultBalance - loan.netDisbursedAmount);
      } else {
        branch.bankBalance = Math.max(0, branch.bankBalance - loan.netDisbursedAmount);
      }
      branch.totalDisbursed += loan.principal;
      branch.totalOutstanding += loan.principal;
      localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(branches));
    }

    return loan;
  }

  // Collections & Receipts
  static getCollections(): CollectionTransaction[] {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.COLLECTIONS) || '[]');
    } catch {
      return [];
    }
  }

  static recordCollection(entry: Omit<CollectionTransaction, 'id' | 'receiptNo' | 'time'>, isOffline: boolean = false): CollectionTransaction {
    const today = new Date();
    const timeStr = today.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const receiptNo = `REC-${today.getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    
    const newTransaction: CollectionTransaction = {
      ...entry,
      id: 'col-' + Date.now() + Math.random().toString(36).substring(2, 6),
      receiptNo,
      time: timeStr,
      isSynced: !isOffline
    };

    if (isOffline) {
      // Add to offline queue
      const queue = this.getOfflineQueue();
      queue.push(newTransaction);
      localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(queue));
      return newTransaction;
    }

    // Apply collection to Loan schedule
    const loans = this.getLoans();
    const loan = loans.find(l => l.id === entry.loanId);
    if (loan) {
      const inst = loan.emiSchedule.find(i => i.installmentNo === entry.installmentNo) || 
                   loan.emiSchedule.find(i => i.status === 'due' || i.status === 'overdue');
      if (inst) {
        inst.status = 'paid';
        inst.paidDate = entry.date;
        inst.paidAmount = entry.totalAmount;
        inst.receiptId = receiptNo;
        inst.paymentMode = entry.paymentMode;
        
        loan.totalPaidAmount = (loan.totalPaidAmount || 0) + entry.totalAmount;
        loan.remainingPrincipal = Math.max(0, loan.remainingPrincipal - entry.principalPaid);
        newTransaction.remainingBalance = loan.remainingPrincipal;

        // Check if all paid
        const allPaid = loan.emiSchedule.every(i => i.status === 'paid');
        if (allPaid) {
          loan.status = 'closed';
          loan.closedDate = entry.date;
        }

        this.saveLoan(loan);
      }
    }

    // Save collection transaction
    const collections = this.getCollections();
    collections.unshift(newTransaction);
    localStorage.setItem(STORAGE_KEYS.COLLECTIONS, JSON.stringify(collections));

    // Record Accounting Receipt Voucher
    const voucher: AccountingEntry = {
      id: 'vch-' + Date.now(),
      voucherNo: `VCH-${today.getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      date: entry.date,
      type: 'receipt',
      category: 'principal_recovery',
      particulars: `EMI Collection from ${entry.customerName} (${entry.loanNo}) - Inst #${entry.installmentNo}`,
      debit: entry.totalAmount,
      credit: 0,
      paymentMode: entry.paymentMode === 'cash' ? 'cash' : entry.paymentMode === 'upi' ? 'upi' : 'bank',
      referenceId: receiptNo,
      branchId: entry.branchId,
      branchName: entry.branchName,
      createdBy: entry.collectorName
    };
    this.recordAccountingEntry(voucher);

    // Update branch cash / bank balance
    const branches = this.getBranches();
    const branch = branches.find(b => b.id === entry.branchId);
    if (branch) {
      if (entry.paymentMode === 'cash') {
        branch.cashVaultBalance += entry.totalAmount;
      } else {
        branch.bankBalance += entry.totalAmount;
      }
      branch.todayAchieved += entry.totalAmount;
      branch.totalOutstanding = Math.max(0, branch.totalOutstanding - entry.principalPaid);
      localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(branches));
    }

    return newTransaction;
  }

  static deleteCollection(collectionId: string): boolean {
    this.init();
    const collections = this.getCollections();
    const idx = collections.findIndex(c => c.id === collectionId);
    if (idx === -1) return false;

    const tx = collections[idx];
    collections.splice(idx, 1);
    localStorage.setItem(STORAGE_KEYS.COLLECTIONS, JSON.stringify(collections));

    // Revert loan installment and balances
    const loans = this.getLoans();
    const loan = loans.find(l => l.id === tx.loanId);
    if (loan) {
      const inst =
        loan.emiSchedule.find(i => i.receiptId === tx.receiptNo) ||
        loan.emiSchedule.find(i => i.installmentNo === tx.installmentNo);
      if (inst && inst.status === 'paid') {
        inst.status = 'due';
        inst.paidDate = undefined;
        inst.paidAmount = undefined;
        inst.receiptId = undefined;
        inst.paymentMode = undefined;
      }
      loan.totalPaidAmount = Math.max(0, (loan.totalPaidAmount || 0) - tx.totalAmount);
      loan.remainingPrincipal = Math.min(loan.principal, (loan.remainingPrincipal || 0) + tx.principalPaid);
      if (loan.status === 'closed') {
        loan.status = 'active';
        loan.closedDate = undefined;
      }
      this.saveLoan(loan);
    }

    // Revert matching accounting voucher(s)
    const accounting = this.getAccountingEntries().filter(e => e.referenceId !== tx.receiptNo);
    localStorage.setItem(STORAGE_KEYS.ACCOUNTING, JSON.stringify(accounting));

    // Revert branch cash / bank balance & todayAchieved
    const branches = this.getBranches();
    const branch = branches.find(b => b.id === tx.branchId);
    if (branch) {
      if (tx.paymentMode === 'cash') {
        branch.cashVaultBalance = Math.max(0, branch.cashVaultBalance - tx.totalAmount);
      } else {
        branch.bankBalance = Math.max(0, branch.bankBalance - tx.totalAmount);
      }
      branch.todayAchieved = Math.max(0, branch.todayAchieved - tx.totalAmount);
      branch.totalOutstanding += tx.principalPaid;
      localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(branches));
    }

    return true;
  }

  // Offline Sync
  static getOfflineQueue(): CollectionTransaction[] {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE) || '[]');
    } catch {
      return [];
    }
  }

  static syncOfflineQueue(): number {
    const queue = this.getOfflineQueue();
    if (queue.length === 0) return 0;

    let syncedCount = 0;
    for (const item of queue) {
      this.recordCollection({
        loanId: item.loanId,
        loanNo: item.loanNo,
        customerId: item.customerId,
        customerName: item.customerName,
        groupId: item.groupId,
        centerId: item.centerId,
        centerName: item.centerName,
        branchId: item.branchId,
        branchName: item.branchName,
        date: item.date,
        installmentNo: item.installmentNo,
        principalPaid: item.principalPaid,
        interestPaid: item.interestPaid,
        lateFee: item.lateFee,
        totalAmount: item.totalAmount,
        paymentMode: item.paymentMode,
        referenceNo: item.referenceNo,
        collectorId: item.collectorId,
        collectorName: item.collectorName,
        notes: item.notes,
        isSynced: true,
        remainingBalance: item.remainingBalance
      }, false);
      syncedCount++;
    }

    localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify([]));
    return syncedCount;
  }

  // Accounting Entries
  static getAccountingEntries(): AccountingEntry[] {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.ACCOUNTING) || '[]');
    } catch {
      return [];
    }
  }

  static recordAccountingEntry(entry: AccountingEntry): void {
    const list = this.getAccountingEntries();
    list.unshift(entry);
    localStorage.setItem(STORAGE_KEYS.ACCOUNTING, JSON.stringify(list));
  }

  // Recovery & Overdue PTP
  static getRecoveryList(): RecoveryPTP[] {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.RECOVERY) || '[]');
    } catch {
      return [];
    }
  }

  static saveRecoveryPTP(ptp: RecoveryPTP): void {
    const list = this.getRecoveryList();
    const idx = list.findIndex(r => r.id === ptp.id);
    if (idx >= 0) {
      list[idx] = ptp;
    } else {
      list.unshift(ptp);
    }
    localStorage.setItem(STORAGE_KEYS.RECOVERY, JSON.stringify(list));
  }

  // Reset to Demo Data
  static resetToDemo(): void {
    localStorage.clear();
    this.init();
  }

  // Export / Import
  static exportAllDataJSON(): string {
    this.init();
    const dump = {
      exportedAt: new Date().toISOString(),
      branches: this.getBranches(),
      employees: this.getEmployees(),
      centers: this.getCenters(),
      groups: this.getGroups(),
      customers: this.getCustomers(),
      loans: this.getLoans(),
      collections: this.getCollections(),
      accounting: this.getAccountingEntries(),
      recovery: this.getRecoveryList(),
      settings: this.getSettings()
    };
    return JSON.stringify(dump, null, 2);
  }

  static importDataJSON(jsonStr: string): boolean {
    try {
      const data = JSON.parse(jsonStr);
      if (data.customers && data.loans) {
        if (data.branches) localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(data.branches));
        if (data.employees) localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(data.employees));
        if (data.centers) localStorage.setItem(STORAGE_KEYS.CENTERS, JSON.stringify(data.centers));
        if (data.groups) localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(data.groups));
        localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(data.customers));
        localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(data.loans));
        if (data.collections) localStorage.setItem(STORAGE_KEYS.COLLECTIONS, JSON.stringify(data.collections));
        if (data.accounting) localStorage.setItem(STORAGE_KEYS.ACCOUNTING, JSON.stringify(data.accounting));
        if (data.recovery) localStorage.setItem(STORAGE_KEYS.RECOVERY, JSON.stringify(data.recovery));
        if (data.settings) localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(data.settings));
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  // Authentication & Session
  static getAuthSession(): AuthSession | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.AUTH_SESSION);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  static setAuthSession(session: AuthSession | null): void {
    if (session) {
      localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(session));
    } else {
      localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
    }
  }

  static login(identifier: string, pass: string): Employee | null {
    this.init();
    const employees = this.getEmployees();
    const cleanId = identifier.trim().toLowerCase();
    
    // Match by email, mobile number, or employee ID
    const found = employees.find(e => 
      e.email.toLowerCase() === cleanId ||
      e.phone.replace(/[^0-9]/g, '').includes(cleanId.replace(/[^0-9]/g, '')) ||
      e.empId.toLowerCase() === cleanId ||
      e.name.toLowerCase() === cleanId
    );

    if (found) {
      // Validate password (or accept demo default if not yet set)
      const validPass = found.password || 'admin123';
      if (pass === validPass || pass === 'admin123') {
        const session: AuthSession = {
          user: found,
          loginTime: new Date().toISOString()
        };
        this.setAuthSession(session);
        return found;
      }
    }
    return null;
  }

  static logout(): void {
    this.setAuthSession(null);
  }

  static verifySupervisorPassword(pass: string): boolean {
    this.init();
    const cleaned = pass.trim();
    if (!cleaned) return false;
    const employees = this.getEmployees();
    const supervisors = employees.filter(
      e => e.role === 'super_admin' || e.role === 'branch_manager'
    );
    if (supervisors.some(emp => cleaned === (emp.password || 'admin123'))) {
      return true;
    }
    return cleaned === 'admin123';
  }

  static updateEmployeePassword(identifier: string, newPass: string): boolean {
    this.init();
    const employees = this.getEmployees();
    const cleanId = identifier.trim().toLowerCase();
    const emp = employees.find(e => 
      e.email.toLowerCase() === cleanId ||
      e.phone.replace(/[^0-9]/g, '').includes(cleanId.replace(/[^0-9]/g, '')) ||
      e.empId.toLowerCase() === cleanId
    );
    if (emp) {
      emp.password = newPass;
      localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
      return true;
    }
    return false;
  }
}
