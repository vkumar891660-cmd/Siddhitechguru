import React, { useState } from 'react';
import { 
  AlertTriangle, 
  Phone, 
  MessageSquare, 
  Calendar, 
  CheckCircle, 
  Clock, 
  ShieldAlert, 
  UserCheck,
  Send,
  Share2,
  FileSpreadsheet,
  X
} from 'lucide-react';
import { RecoveryPTP, Loan, Customer, AppSettings } from '../types';
import { formatINR, formatDateIndian } from '../utils/finance';
import { translations } from '../utils/translations';

interface OverdueRecoveryViewProps {
  recoveryList: RecoveryPTP[];
  loans: Loan[];
  customers: Customer[];
  settings: AppSettings;
  onSavePTP: (ptp: RecoveryPTP) => void;
  onSelectCustomerForCollection: (customerId: string) => void;
}

export const OverdueRecoveryView: React.FC<OverdueRecoveryViewProps> = ({
  recoveryList,
  loans,
  customers,
  settings,
  onSavePTP,
  onSelectCustomerForCollection
}) => {
  const t = translations[settings.language || 'en'];
  const [activeDpdFilter, setActiveDpdFilter] = useState<'all' | '1-30' | '31-60' | '61-90' | '90+'>('all');
  const [selectedPTP, setSelectedPTP] = useState<RecoveryPTP | null>(null);
  const [showLogModal, setShowLogModal] = useState(false);
  const [logPromiseDate, setLogPromiseDate] = useState('');
  const [logRemarks, setLogRemarks] = useState('');
  const [whatsappSentNotice, setWhatsappSentNotice] = useState('');

  // Total overdue portfolio stats
  const totalOverdue = recoveryList.reduce((acc, r) => acc + r.overdueAmount, 0) || 45200;
  const sma0 = recoveryList.filter(r => r.dpd <= 30).length;
  const sma1 = recoveryList.filter(r => r.dpd > 30 && r.dpd <= 60).length;
  const sma2 = recoveryList.filter(r => r.dpd > 60 && r.dpd <= 90).length;
  const npa = recoveryList.filter(r => r.dpd > 90).length;

  const handleOpenLogModal = (ptp: RecoveryPTP) => {
    setSelectedPTP(ptp);
    setLogPromiseDate(ptp.promiseDate || new Date().toISOString().split('T')[0]);
    setLogRemarks(ptp.remarks || '');
    setShowLogModal(true);
  };

  const handleSavePTPLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPTP) return;

    const updated: RecoveryPTP = {
      ...selectedPTP,
      promiseDate: logPromiseDate,
      remarks: logRemarks,
      contactAttempts: (selectedPTP.contactAttempts || 0) + 1,
      lastContactDate: new Date().toISOString().split('T')[0]
    };

    onSavePTP(updated);
    setShowLogModal(false);
  };

  const handleSendRespectfulReminder = (ptp: RecoveryPTP) => {
    const text = `*SIDDHI FINANCE - REPAYMENT REMINDER*\n` +
      `Dear ${ptp.customerName} Ji,\n` +
      `This is a respectful reminder that your microfinance installment of ₹${ptp.overdueAmount.toLocaleString('en-IN')} (Loan A/c: ${ptp.loanNo}) is due.\n` +
      `Please deposit this in your upcoming weekly Kendra meeting or pay securely via UPI to maintain your high credit score.\n` +
      `Thank you. Support: ${settings.phone}`;

    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/91${ptp.customerMobile}?text=${encoded}`, '_blank');
    setWhatsappSentNotice(`Respectful WhatsApp notification drafted for ${ptp.customerName}!`);
    setTimeout(() => setWhatsappSentNotice(''), 3000);
  };

  const filteredList = recoveryList.filter(r => {
    if (activeDpdFilter === '1-30') return r.dpd <= 30;
    if (activeDpdFilter === '31-60') return r.dpd > 30 && r.dpd <= 60;
    if (activeDpdFilter === '61-90') return r.dpd > 60 && r.dpd <= 90;
    if (activeDpdFilter === '90+') return r.dpd > 90;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-400" />
            <span>Overdue Portfolio & Recovery Management (PAR)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Days Past Due (DPD) aging buckets, Promise-to-Pay (PTP) commitments, and RBI fair-practices code reminders.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-red-400 bg-red-500/10 px-3 py-1.5 rounded-xl border border-red-500/20 font-mono tabular-nums">
            Total Overdue: {formatINR(totalOverdue)}
          </span>
        </div>
      </div>

      {whatsappSentNotice && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{whatsappSentNotice}</span>
        </div>
      )}

      {/* DPD Aging Buckets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div 
          onClick={() => setActiveDpdFilter(activeDpdFilter === '1-30' ? 'all' : '1-30')}
          className={`cursor-pointer p-4 rounded-xl border transition-all ${
            activeDpdFilter === '1-30' ? 'bg-amber-900/30 border-amber-500' : 'bg-slate-900/80 border-slate-800'
          }`}
        >
          <div className="flex justify-between items-center text-xs text-slate-400 mb-1">
            <span className="font-bold uppercase tracking-wider">SMA-0 (1-30 Days DPD)</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-amber-400 font-mono tabular-nums">
            {sma0} Borrowers
          </div>
          <span className="text-[11px] text-slate-500">Early stage Kendra follow-up</span>
        </div>

        <div 
          onClick={() => setActiveDpdFilter(activeDpdFilter === '31-60' ? 'all' : '31-60')}
          className={`cursor-pointer p-4 rounded-xl border transition-all ${
            activeDpdFilter === '31-60' ? 'bg-orange-900/30 border-orange-500' : 'bg-slate-900/80 border-slate-800'
          }`}
        >
          <div className="flex justify-between items-center text-xs text-slate-400 mb-1">
            <span className="font-bold uppercase tracking-wider">SMA-1 (31-60 Days DPD)</span>
            <AlertTriangle className="w-4 h-4 text-orange-400" />
          </div>
          <div className="text-2xl font-extrabold text-orange-400 font-mono tabular-nums">
            {sma1} Borrowers
          </div>
          <span className="text-[11px] text-slate-500">Supervisor field visit assigned</span>
        </div>

        <div 
          onClick={() => setActiveDpdFilter(activeDpdFilter === '61-90' ? 'all' : '61-90')}
          className={`cursor-pointer p-4 rounded-xl border transition-all ${
            activeDpdFilter === '61-90' ? 'bg-red-900/30 border-red-500' : 'bg-slate-900/80 border-slate-800'
          }`}
        >
          <div className="flex justify-between items-center text-xs text-slate-400 mb-1">
            <span className="font-bold uppercase tracking-wider">SMA-2 (61-90 Days DPD)</span>
            <ShieldAlert className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-extrabold text-red-400 font-mono tabular-nums">
            {sma2} Borrowers
          </div>
          <span className="text-[11px] text-slate-500">Critical recovery intervention</span>
        </div>

        <div 
          onClick={() => setActiveDpdFilter(activeDpdFilter === '90+' ? 'all' : '90+')}
          className={`cursor-pointer p-4 rounded-xl border transition-all ${
            activeDpdFilter === '90+' ? 'bg-red-950/50 border-red-600' : 'bg-slate-900/80 border-slate-800'
          }`}
        >
          <div className="flex justify-between items-center text-xs text-slate-400 mb-1">
            <span className="font-bold uppercase tracking-wider">NPA / Default (90+ Days)</span>
            <ShieldAlert className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-2xl font-extrabold text-red-500 font-mono tabular-nums">
            {npa} Borrowers
          </div>
          <span className="text-[11px] text-slate-500">Legal notice & arbitration stage</span>
        </div>
      </div>

      {/* Overdue Accounts Table */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px] bg-slate-950/40">
                <th className="py-3 px-3">Borrower & Village</th>
                <th className="py-3 px-3">Loan Account</th>
                <th className="py-3 px-3">DPD Aging</th>
                <th className="py-3 px-3 text-right">Overdue Amount</th>
                <th className="py-3 px-3">Promise Date (PTP)</th>
                <th className="py-3 px-3">Officer Remarks</th>
                <th className="py-3 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredList.map(item => (
                <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 px-3">
                    <div className="font-bold text-white">{item.customerName}</div>
                    <div className="text-[11px] text-slate-400">{item.village} · +91 {item.customerMobile}</div>
                  </td>
                  <td className="py-3.5 px-3 font-mono font-bold text-blue-400">
                    {item.loanNo}
                  </td>
                  <td className="py-3.5 px-3">
                    <span className={`inline-block font-mono font-bold text-[10px] px-2 py-0.5 rounded border ${
                      item.dpd <= 30 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                      item.dpd <= 60 ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' :
                      'bg-red-500/10 text-red-400 border-red-500/20'
                    }`}>
                      {item.dpd} Days Past Due
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono font-bold text-red-400 tabular-nums">
                    {formatINR(item.overdueAmount)}
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="font-bold text-white">{formatDateIndian(item.promiseDate)}</div>
                    <div className="text-[10px] text-slate-500 capitalize">Status: {item.status}</div>
                  </td>
                  <td className="py-3.5 px-3 max-w-xs truncate text-[11px] text-slate-400">
                    {item.remarks}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => handleSendRespectfulReminder(item)}
                        className="p-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 rounded-lg transition-colors"
                        title="Send Respectful WhatsApp Reminder"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleOpenLogModal(item)}
                        className="px-2 py-1 text-[11px] font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors"
                        title="Log PTP Commitment"
                      >
                        Log PTP
                      </button>

                      <button
                        onClick={() => onSelectCustomerForCollection(item.customerId)}
                        className="px-2 py-1 text-[11px] font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors"
                        title="Collect Overdue"
                      >
                        Collect
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log PTP Modal */}
      {showLogModal && selectedPTP && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Log Promise to Pay (PTP)</h3>
              <button onClick={() => setShowLogModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePTPLog} className="space-y-3 py-4 text-xs">
              <div>
                <span className="text-slate-400">Borrower:</span>
                <p className="font-bold text-white text-sm">{selectedPTP.customerName} ({selectedPTP.loanNo})</p>
                <p className="text-red-400 font-mono font-bold mt-0.5">Overdue: {formatINR(selectedPTP.overdueAmount)}</p>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Promised Repayment Date *</label>
                <input
                  type="date"
                  required
                  value={logPromiseDate}
                  onChange={(e) => setLogPromiseDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Follow-up Remarks / Commitment Notes</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Record customer reason for delay and committed payment method..."
                  value={logRemarks}
                  onChange={(e) => setLogRemarks(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                ></textarea>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold"
                >
                  Save PTP Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
