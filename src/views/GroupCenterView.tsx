import React, { useState } from 'react';
import { 
  Network, 
  Users, 
  Calendar, 
  MapPin, 
  Plus, 
  Search, 
  Receipt, 
  CheckCircle2, 
  Clock, 
  ChevronRight,
  FileSpreadsheet,
  X,
  Printer
} from 'lucide-react';
import { Center, Group, Customer, Loan, AppSettings, PaymentMode } from '../types';
import { formatINR, formatDateIndian } from '../utils/finance';
import { translations } from '../utils/translations';
import { triggerInstantPrint } from '../utils/print';

interface GroupCenterViewProps {
  centers: Center[];
  groups: Group[];
  customers: Customer[];
  loans: Loan[];
  settings: AppSettings;
  onSaveCenter: (center: Center) => void;
  onSaveGroup: (group: Group) => void;
  onRecordBulkCollection: (collections: any[]) => void;
}

export const GroupCenterView: React.FC<GroupCenterViewProps> = ({
  centers,
  groups,
  customers,
  loans,
  settings,
  onSaveCenter,
  onSaveGroup,
  onRecordBulkCollection
}) => {
  const t = translations[settings.language || 'en'];
  const [activeCenter, setActiveCenter] = useState<Center | null>(centers[0] || null);
  const [showAddCenterModal, setShowAddCenterModal] = useState(false);
  const [showAddGroupModal, setShowAddGroupModal] = useState(false);
  const [meetingSuccessMsg, setMeetingSuccessMsg] = useState('');

  // Center Meeting Demand Sheet collection state
  const centerCustomers = customers.filter(c => c.centerId === activeCenter?.id);
  const centerLoans = loans.filter(l => l.centerId === activeCenter?.id && l.status === 'active');

  // New center form state
  const [centerForm, setCenterForm] = useState({
    name: '',
    village: '',
    meetingDay: 'Monday',
    meetingTime: '09:30 AM',
    loanOfficerName: 'Pooja Verma'
  });

  // Handle meeting collection
  const handleCollectMeetingDues = (loan: Loan) => {
    const dueInst = loan.emiSchedule.find(i => i.status === 'due' || i.status === 'overdue') || loan.emiSchedule[0];
    if (!dueInst) return;

    onRecordBulkCollection([{
      loanId: loan.id,
      loanNo: loan.loanNo,
      customerId: loan.customerId,
      customerName: loan.customerName,
      groupId: loan.groupId,
      centerId: loan.centerId,
      centerName: loan.centerName,
      branchId: loan.branchId,
      branchName: loan.branchName,
      date: new Date().toISOString().split('T')[0],
      installmentNo: dueInst.installmentNo,
      principalPaid: dueInst.principalComponent,
      interestPaid: dueInst.interestComponent,
      lateFee: 0,
      totalAmount: dueInst.emiAmount,
      paymentMode: 'cash' as PaymentMode,
      collectorId: 'emp-2',
      collectorName: 'Pooja Verma',
      notes: `Center Meeting Collection at ${activeCenter?.name}`,
      remainingBalance: loan.remainingPrincipal - dueInst.principalComponent
    }]);

    setMeetingSuccessMsg(`Successfully collected EMI ₹${dueInst.emiAmount} from ${loan.customerName}!`);
    setTimeout(() => setMeetingSuccessMsg(''), 3000);
  };

  const handleCollectAllCenterDues = () => {
    const duesList: any[] = [];
    centerLoans.forEach(loan => {
      const dueInst = loan.emiSchedule.find(i => i.status === 'due' || i.status === 'overdue');
      if (dueInst) {
        duesList.push({
          loanId: loan.id,
          loanNo: loan.loanNo,
          customerId: loan.customerId,
          customerName: loan.customerName,
          groupId: loan.groupId,
          centerId: loan.centerId,
          centerName: loan.centerName,
          branchId: loan.branchId,
          branchName: loan.branchName,
          date: new Date().toISOString().split('T')[0],
          installmentNo: dueInst.installmentNo,
          principalPaid: dueInst.principalComponent,
          interestPaid: dueInst.interestComponent,
          lateFee: 0,
          totalAmount: dueInst.emiAmount,
          paymentMode: 'cash' as PaymentMode,
          collectorId: 'emp-2',
          collectorName: 'Pooja Verma',
          notes: `Bulk Center Meeting Collection at ${activeCenter?.name}`,
          remainingBalance: loan.remainingPrincipal - dueInst.principalComponent
        });
      }
    });

    if (duesList.length > 0) {
      onRecordBulkCollection(duesList);
      setMeetingSuccessMsg(`Processed ${duesList.length} center meeting collections successfully!`);
      setTimeout(() => setMeetingSuccessMsg(''), 3500);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Network className="w-5 h-5 text-blue-400" />
            <span>Kendra & JLG Group Operations</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Joint Liability Group formation, weekly center meeting schedules, and live Kendra demand sheets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddCenterModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-md transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Kendra</span>
          </button>
        </div>
      </div>

      {meetingSuccessMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{meetingSuccessMsg}</span>
        </div>
      )}

      {/* Centers Horizontal Card Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {centers.map(center => {
          const isSelected = activeCenter?.id === center.id;
          const totalOutst = loans
            .filter(l => l.centerId === center.id && l.status === 'active')
            .reduce((acc, l) => acc + l.remainingPrincipal, 0);

          return (
            <div
              key={center.id}
              onClick={() => setActiveCenter(center)}
              className={`cursor-pointer p-4 rounded-2xl border transition-all shadow-md ${
                isSelected
                  ? 'bg-blue-900/30 border-blue-500 shadow-blue-900/20 ring-1 ring-blue-500/50'
                  : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider">{center.centerCode}</span>
                  <h3 className="text-sm font-bold text-white mt-0.5">{center.name}</h3>
                  <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-1">
                    <MapPin className="w-3 h-3 text-slate-500" />
                    <span>{center.village}</span>
                  </p>
                </div>
                <span className="text-[10px] font-bold text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                  {center.meetingDay}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-300 mt-3 pt-3 border-t border-slate-800">
                <span>Outstanding:</span>
                <span className="font-bold font-mono text-emerald-400 tabular-nums">{formatINR(totalOutst, true)}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Kendra Demand Sheet & Live Meeting Operations */}
      {activeCenter && (
        <div id="printable-center-sheet" className="print-modal-light p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">{activeCenter.name} – Center Meeting Register</h3>
                <span className="text-xs text-amber-400 font-semibold">({activeCenter.meetingDay} {activeCenter.meetingTime})</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Loan Officer: <strong className="text-white">{activeCenter.loanOfficerName}</strong> · Branch: {activeCenter.branchName}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  triggerInstantPrint('#printable-center-sheet', {
                    title: `Center_Sheet_${activeCenter.centerCode}`,
                    pageSize: 'a4-full',
                    withGoldBorder: true
                  })
                }
                className="no-print flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-blue-400" />
                <span>Print Sheet</span>
              </button>
              <button
                onClick={handleCollectAllCenterDues}
                className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-lg text-xs font-extrabold shadow-lg shadow-emerald-900/20"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Collect All Center Dues</span>
              </button>
            </div>
          </div>

          {/* Member Demand Sheet Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px] bg-slate-950/40">
                  <th className="py-3 px-3 font-semibold">Member / Customer</th>
                  <th className="py-3 px-3 font-semibold">Loan Account</th>
                  <th className="py-3 px-3 font-semibold">Inst #</th>
                  <th className="py-3 px-3 font-semibold text-right">Weekly EMI</th>
                  <th className="py-3 px-3 font-semibold text-right">Balance</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 px-3 font-semibold text-center">Collection Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {centerLoans.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      No active loans in this Kendra meeting.
                    </td>
                  </tr>
                ) : (
                  centerLoans.map(loan => {
                    const dueInst = loan.emiSchedule.find(i => i.status === 'due' || i.status === 'overdue') || loan.emiSchedule[0];
                    const isOverdue = dueInst?.status === 'overdue';

                    return (
                      <tr key={loan.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-white">{loan.customerName}</div>
                          <div className="text-[11px] text-slate-400">{loan.customerMobile}</div>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-blue-400 font-bold tabular-nums">
                          {loan.loanNo}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-slate-300">
                          #{dueInst?.installmentNo || 1} / {loan.tenure}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-bold text-white tabular-nums">
                          {formatINR(loan.emiAmount)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-slate-400 tabular-nums">
                          {formatINR(loan.remainingPrincipal)}
                        </td>
                        <td className="py-3.5 px-3">
                          <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border capitalize ${
                            isOverdue
                              ? 'bg-red-500/10 text-red-400 border-red-500/20'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          }`}>
                            {dueInst?.status || 'due'}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <button
                            onClick={() => handleCollectMeetingDues(loan)}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs shadow-sm transition-all hover:scale-[1.02]"
                          >
                            Collect ₹{loan.emiAmount}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Center Modal */}
      {showAddCenterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Create New Kendra (Center)</h3>
              <button onClick={() => setShowAddCenterModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 py-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Kendra Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Sahjanwa Gramin Kendra"
                  value={centerForm.name}
                  onChange={(e) => setCenterForm({ ...centerForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Village / Location *</label>
                <input
                  type="text"
                  placeholder="e.g. Sahjanwa Village"
                  value={centerForm.village}
                  onChange={(e) => setCenterForm({ ...centerForm, village: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Meeting Day</label>
                  <select
                    value={centerForm.meetingDay}
                    onChange={(e) => setCenterForm({ ...centerForm, meetingDay: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                  >
                    <option value="Monday">Monday</option>
                    <option value="Tuesday">Tuesday</option>
                    <option value="Wednesday">Wednesday</option>
                    <option value="Thursday">Thursday</option>
                    <option value="Friday">Friday</option>
                    <option value="Saturday">Saturday</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Meeting Time</label>
                  <input
                    type="text"
                    value={centerForm.meetingTime}
                    onChange={(e) => setCenterForm({ ...centerForm, meetingTime: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => setShowAddCenterModal(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!centerForm.name) return;
                  const newC: Center = {
                    id: 'knd-' + Date.now(),
                    centerCode: `KND-${String(centers.length + 1).padStart(2, '0')}`,
                    name: centerForm.name,
                    village: centerForm.village,
                    meetingDay: centerForm.meetingDay,
                    meetingTime: centerForm.meetingTime,
                    branchId: 'br-1',
                    branchName: 'Gorakhpur Main Branch',
                    loanOfficerId: 'emp-2',
                    loanOfficerName: centerForm.loanOfficerName,
                    totalMembers: 0,
                    activeLoansCount: 0,
                    totalOutstanding: 0
                  };
                  onSaveCenter(newC);
                  setShowAddCenterModal(false);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold"
              >
                Create Kendra
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
