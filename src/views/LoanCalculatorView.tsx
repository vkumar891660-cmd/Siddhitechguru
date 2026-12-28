import React, { useState } from 'react';
import { 
  Calculator, 
  Coins, 
  Download, 
  Printer, 
  RefreshCw, 
  Calendar, 
  Percent, 
  BadgeIndianRupee 
} from 'lucide-react';
import { PaymentFrequency, InterestType, AppSettings } from '../types';
import { calculateLoanSchedule, formatINR, formatDateIndian } from '../utils/finance';
import { translations } from '../utils/translations';
import { triggerInstantPrint } from '../utils/print';

interface LoanCalculatorViewProps {
  settings: AppSettings;
}

export const LoanCalculatorView: React.FC<LoanCalculatorViewProps> = ({ settings }) => {
  const t = translations[settings.language || 'en'];
  const [principal, setPrincipal] = useState<number>(50000);
  const [rate, setRate] = useState<number>(18);
  const [tenure, setTenure] = useState<number>(26);
  const [frequency, setFrequency] = useState<PaymentFrequency>('weekly');
  const [interestType, setInterestType] = useState<InterestType>('reducing');
  const [feePercent, setFeePercent] = useState<number>(1.5);
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const result = calculateLoanSchedule({
    principal,
    annualRate: rate,
    tenure,
    frequency,
    interestType,
    startDate,
    processingFeePercent: feePercent
  });

  const principalPercent = Math.round((principal / result.totalRepayable) * 100);
  const interestPercent = 100 - principalPercent;

  const handleExportCSV = () => {
    let csv = 'Installment No,Due Date,Principal (INR),Interest (INR),EMI Total (INR),Remaining Balance (INR)\n';
    result.schedule.forEach(item => {
      csv += `${item.installmentNo},${item.dueDate},${item.principalComponent},${item.interestComponent},${item.emiAmount},${item.remainingBalance}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Siddhi_Finance_EMI_Schedule_${principal}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Calculator className="w-5 h-5 text-blue-400" />
            <span>Interactive Microfinance Loan & EMI Calculator</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Simulate flat vs reducing balance interest with weekly, fortnightly, or monthly installment schedules.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export Schedule CSV</span>
          </button>
          <button
            onClick={() =>
              triggerInstantPrint('#printable-loan-quotation', {
                title: `EMI_Quotation_${principal}_${tenure}`,
                pageSize: 'a4-full',
                withGoldBorder: true
              })
            }
            className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-900/30 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Quotation</span>
          </button>
        </div>
      </div>

      {/* Calculator Inputs & Visual KPI Breakdown */}
      <div id="printable-loan-quotation" className="print-modal-light grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Interactive Controls */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-5 text-xs">
          {/* Principal Slider */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="font-bold text-slate-300">Loan Principal Amount</label>
              <span className="font-mono font-extrabold text-base text-blue-400 tabular-nums">
                {formatINR(principal)}
              </span>
            </div>
            <input
              type="range"
              min={10000}
              max={150000}
              step={5000}
              value={principal}
              onChange={(e) => setPrincipal(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>₹10,000</span>
              <span>₹75,000</span>
              <span>₹1,50,000</span>
            </div>
          </div>

          {/* Interest Rate Slider */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="font-bold text-slate-300">Annual Interest Rate (% p.a.)</label>
              <span className="font-mono font-extrabold text-base text-amber-400 tabular-nums">
                {rate}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={30}
              step={0.5}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>10% p.a.</span>
              <span>20% p.a.</span>
              <span>30% p.a.</span>
            </div>
          </div>

          {/* Frequency & Interest Type Selectors */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-bold mb-1.5">Repayment Frequency</label>
              <div className="flex gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
                {(['weekly', 'fortnightly', 'monthly'] as PaymentFrequency[]).map(freq => (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => setFrequency(freq)}
                    className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg capitalize transition-colors ${
                      frequency === freq ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {freq}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1.5">Interest Method</label>
              <div className="flex gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setInterestType('reducing')}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-colors ${
                    interestType === 'reducing' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Reducing
                </button>
                <button
                  type="button"
                  onClick={() => setInterestType('flat')}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-colors ${
                    interestType === 'flat' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Flat Rate
                </button>
              </div>
            </div>
          </div>

          {/* Tenure & Processing fee */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Tenure (No. of Installments)</label>
              <input
                type="number"
                min={4}
                max={104}
                value={tenure}
                onChange={(e) => setTenure(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1">Repayment Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white"
              />
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Visual Donut & Breakdown Card */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl flex flex-col justify-between space-y-4">
          <div>
            <div className="p-4 rounded-xl bg-gradient-to-r from-blue-950/80 to-indigo-950/80 border border-blue-800/40 text-center">
              <span className="text-xs uppercase font-bold text-blue-300 tracking-wider">Calculated Installment EMI</span>
              <div className="text-3xl font-extrabold text-white font-mono mt-1 tabular-nums">
                {formatINR(result.emiAmount)}
              </div>
              <span className="text-[11px] text-slate-400 capitalize">Payable {frequency} for {tenure} periods</span>
            </div>

            {/* Principal vs Interest Donut Ratio Visual */}
            <div className="py-4">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-500"></span>
                  <span>Principal ({principalPercent}%)</span>
                </span>
                <span className="text-slate-400 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-400"></span>
                  <span>Interest ({interestPercent}%)</span>
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden flex">
                <div style={{ width: `${principalPercent}%` }} className="bg-blue-600 h-full"></div>
                <div style={{ width: `${interestPercent}%` }} className="bg-amber-400 h-full"></div>
              </div>
            </div>

            {/* Detailed Financial Breakup */}
            <div className="space-y-2 text-xs border-t border-slate-800 pt-3 text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-400">Total Interest Payable:</span>
                <span className="font-mono font-bold text-amber-400 tabular-nums">{formatINR(result.totalInterest)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Repayable (P + I):</span>
                <span className="font-mono font-bold text-white tabular-nums">{formatINR(result.totalRepayable)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Processing Fee (1.5%):</span>
                <span className="font-mono text-slate-300 tabular-nums">{formatINR(result.processingFee)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">GST on Fee (18%):</span>
                <span className="font-mono text-slate-300 tabular-nums">{formatINR(result.gstAmount)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-800 font-bold text-sm text-emerald-400">
                <span>Net Borrower Bank Payout:</span>
                <span className="font-mono tabular-nums">{formatINR(result.netDisbursedAmount)}</span>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 text-center italic">
            Calculated as per RBI Microfinance Institutional Lending Directives.
          </div>
        </div>
      </div>

      {/* Amortization Schedule Table */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl overflow-hidden">
        <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-amber-400" />
          <span>Complete Installment Repayment Schedule</span>
        </h3>

        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-950 text-slate-400 uppercase text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Inst #</th>
                <th className="py-2.5 px-3">Due Date</th>
                <th className="py-2.5 px-3 text-right">Principal</th>
                <th className="py-2.5 px-3 text-right">Interest</th>
                <th className="py-2.5 px-3 text-right">EMI Total</th>
                <th className="py-2.5 px-3 text-right">Remaining Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {result.schedule.map((item) => (
                <tr key={item.installmentNo} className="hover:bg-slate-800/40">
                  <td className="py-2 px-3 font-mono font-bold text-blue-400">#{item.installmentNo}</td>
                  <td className="py-2 px-3">{formatDateIndian(item.dueDate)}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">₹{item.principalComponent.toLocaleString('en-IN')}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">₹{item.interestComponent.toLocaleString('en-IN')}</td>
                  <td className="py-2 px-3 text-right font-mono font-bold text-white tabular-nums">₹{item.emiAmount.toLocaleString('en-IN')}</td>
                  <td className="py-2 px-3 text-right font-mono text-slate-400 tabular-nums">₹{item.remainingBalance.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
