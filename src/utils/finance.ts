import { Installment, InterestType, PaymentFrequency } from '../types';

export interface CalculationInput {
  principal: number;
  annualRate: number; // e.g. 18 for 18% p.a.
  tenure: number; // number of installments (e.g. 50 weeks or 12 months)
  frequency: PaymentFrequency;
  interestType: InterestType;
  startDate?: string;
  processingFeePercent?: number;
  gstPercent?: number;
  insurancePercent?: number;
}

export interface CalculationResult {
  principal: number;
  annualRate: number;
  tenure: number;
  frequency: PaymentFrequency;
  interestType: InterestType;
  emiAmount: number;
  totalInterest: number;
  totalRepayable: number;
  processingFee: number;
  gstAmount: number;
  insuranceAmount: number;
  netDisbursedAmount: number;
  schedule: Installment[];
}

export function calculateLoanSchedule(input: CalculationInput): CalculationResult {
  const {
    principal,
    annualRate,
    tenure,
    frequency,
    interestType,
    startDate = new Date().toISOString().split('T')[0],
    processingFeePercent = 1.5,
    gstPercent = 18,
    insurancePercent = 0.5
  } = input;

  const processingFee = Math.round((principal * processingFeePercent) / 100);
  const gstAmount = Math.round((processingFee * gstPercent) / 100);
  const insuranceAmount = Math.round((principal * insurancePercent) / 100);
  const netDisbursedAmount = principal - processingFee - gstAmount - insuranceAmount;

  // Determine periods per year
  const periodsPerYear = frequency === 'weekly' ? 52 : frequency === 'fortnightly' ? 26 : 12;
  const ratePerPeriod = annualRate / 100 / periodsPerYear;

  let emiAmount = 0;
  let totalInterest = 0;
  let schedule: Installment[] = [];

  const start = new Date(startDate);

  if (interestType === 'flat') {
    // Flat Rate Interest:
    // Total Interest = Principal * (annualRate / 100) * (tenure / periodsPerYear)
    const tenureInYears = tenure / periodsPerYear;
    totalInterest = Math.round(principal * (annualRate / 100) * tenureInYears);
    const totalRepayable = principal + totalInterest;
    emiAmount = Math.ceil(totalRepayable / tenure);

    const principalPerPeriod = Math.floor(principal / tenure);
    const interestPerPeriod = Math.floor(totalInterest / tenure);

    let remainingBalance = principal;

    for (let i = 1; i <= tenure; i++) {
      const dueDate = new Date(start);
      if (frequency === 'weekly') {
        dueDate.setDate(dueDate.getDate() + i * 7);
      } else if (frequency === 'fortnightly') {
        dueDate.setDate(dueDate.getDate() + i * 14);
      } else {
        dueDate.setMonth(dueDate.getMonth() + i);
      }

      const pComp = (i === tenure) ? remainingBalance : principalPerPeriod;
      const iComp = (i === tenure) ? (totalInterest - (interestPerPeriod * (tenure - 1))) : interestPerPeriod;
      const currentEmi = pComp + iComp;
      remainingBalance -= pComp;

      schedule.push({
        installmentNo: i,
        dueDate: dueDate.toISOString().split('T')[0],
        principalComponent: pComp,
        interestComponent: iComp,
        emiAmount: currentEmi,
        remainingBalance: Math.max(0, remainingBalance),
        status: 'due'
      });
    }

    return {
      principal,
      annualRate,
      tenure,
      frequency,
      interestType,
      emiAmount,
      totalInterest,
      totalRepayable,
      processingFee,
      gstAmount,
      insuranceAmount,
      netDisbursedAmount,
      schedule
    };
  } else {
    // Reducing Balance Interest (Amortization formula):
    // EMI = [P * r * (1 + r)^n] / [(1 + r)^n - 1]
    const r = ratePerPeriod;
    const n = tenure;
    if (r === 0) {
      emiAmount = Math.ceil(principal / n);
    } else {
      const numerator = principal * r * Math.pow(1 + r, n);
      const denominator = Math.pow(1 + r, n) - 1;
      emiAmount = Math.ceil(numerator / denominator);
    }

    let remainingBalance = principal;
    totalInterest = 0;

    for (let i = 1; i <= tenure; i++) {
      const dueDate = new Date(start);
      if (frequency === 'weekly') {
        dueDate.setDate(dueDate.getDate() + i * 7);
      } else if (frequency === 'fortnightly') {
        dueDate.setDate(dueDate.getDate() + i * 14);
      } else {
        dueDate.setMonth(dueDate.getMonth() + i);
      }

      const interestComp = Math.round(remainingBalance * r);
      let principalComp = emiAmount - interestComp;

      if (i === tenure || principalComp > remainingBalance) {
        principalComp = remainingBalance;
        emiAmount = principalComp + interestComp;
      }

      remainingBalance -= principalComp;
      totalInterest += interestComp;

      schedule.push({
        installmentNo: i,
        dueDate: dueDate.toISOString().split('T')[0],
        principalComponent: principalComp,
        interestComponent: interestComp,
        emiAmount: principalComp + interestComp,
        remainingBalance: Math.max(0, remainingBalance),
        status: 'due'
      });
    }

    const totalRepayable = principal + totalInterest;

    return {
      principal,
      annualRate,
      tenure,
      frequency,
      interestType,
      emiAmount,
      totalInterest,
      totalRepayable,
      processingFee,
      gstAmount,
      insuranceAmount,
      netDisbursedAmount,
      schedule
    };
  }
}

// Indian Currency Formatter (₹)
export function formatINR(amount: number, compact: boolean = false): string {
  if (isNaN(amount) || amount === null || amount === undefined) return '₹0';
  
  if (compact) {
    if (Math.abs(amount) >= 10000000) {
      return `₹${(amount / 10000000).toFixed(2)} Cr`;
    }
    if (Math.abs(amount) >= 100000) {
      return `₹${(amount / 100000).toFixed(2)} L`;
    }
    if (Math.abs(amount) >= 1000) {
      return `₹${(amount / 1000).toFixed(1)} K`;
    }
  }

  // Indian number comma separator format (e.g. 1,25,000)
  const isNegative = amount < 0;
  const absAmount = Math.abs(Math.round(amount));
  const str = absAmount.toString();
  
  if (str.length <= 3) {
    return `${isNegative ? '-' : ''}₹${str}`;
  }

  const lastThree = str.substring(str.length - 3);
  const otherNumbers = str.substring(0, str.length - 3);
  const formattedOther = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',');

  return `${isNegative ? '-' : ''}₹${formattedOther},${lastThree}`;
}

export function formatDateIndian(dateStr?: string): string {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, '0');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = monthNames[d.getMonth()];
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  } catch {
    return dateStr;
  }
}

// Converts a number to words in Indian numbering system
export function amountInWords(num: number): string {
  const a = [
    '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ',
    'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const n = Math.floor(Math.abs(num));
  if (n === 0) return 'Zero Rupees Only';

  function inWords(nStr: number): string {
    if (nStr < 20) return a[nStr];
    const digit = nStr % 10;
    return b[Math.floor(nStr / 10)] + (digit ? ' ' + a[digit] : ' ');
  }

  let words = '';
  const crore = Math.floor(n / 10000000);
  let rem = n % 10000000;
  const lakh = Math.floor(rem / 100000);
  rem = rem % 100000;
  const thousand = Math.floor(rem / 1000);
  rem = rem % 1000;
  const hundred = Math.floor(rem / 100);
  const units = rem % 100;

  if (crore > 0) words += inWords(crore) + 'Crore ';
  if (lakh > 0) words += inWords(lakh) + 'Lakh ';
  if (thousand > 0) words += inWords(thousand) + 'Thousand ';
  if (hundred > 0) words += inWords(hundred) + 'Hundred ';
  if (units > 0) {
    if (words !== '') words += 'and ';
    words += inWords(units);
  }

  return `Rupees ${words.trim()} Only`;
}
