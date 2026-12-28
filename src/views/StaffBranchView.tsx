import React, { useState } from 'react';
import { 
  Building2, 
  Users, 
  ShieldCheck, 
  TrendingUp, 
  Phone, 
  Mail, 
  Plus, 
  MapPin, 
  Wallet, 
  CheckCircle, 
  X 
} from 'lucide-react';
import { Branch, Employee, UserRole, AppSettings } from '../types';
import { formatINR, formatDateIndian } from '../utils/finance';
import { translations } from '../utils/translations';

interface StaffBranchViewProps {
  branches: Branch[];
  employees: Employee[];
  settings: AppSettings;
  onSaveEmployee: (emp: Employee) => void;
  onSaveBranch: (branch: Branch) => void;
}

export const StaffBranchView: React.FC<StaffBranchViewProps> = ({
  branches,
  employees,
  settings,
  onSaveEmployee,
  onSaveBranch
}) => {
  const t = translations[settings.language || 'en'];
  const [showAddEmpModal, setShowAddEmpModal] = useState(false);
  const [showAddBranchModal, setShowAddBranchModal] = useState(false);

  // Form state for employee
  const [empForm, setEmpForm] = useState({
    name: '',
    role: 'loan_officer' as UserRole,
    phone: '',
    email: '',
    branchId: branches[0]?.id || 'br-ksn',
    monthlyTarget: 1500000
  });

  // Form state for branch
  const [branchForm, setBranchForm] = useState({
    code: '',
    name: '',
    address: '',
    district: 'Kushinagar',
    state: 'Uttar Pradesh',
    phone: '',
    managerName: ''
  });

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    const branch = branches.find(b => b.id === empForm.branchId);
    const newEmp: Employee = {
      id: 'emp-' + Date.now(),
      empId: `EMP-${Math.floor(100 + Math.random() * 900)}`,
      name: empForm.name,
      role: empForm.role,
      phone: empForm.phone,
      email: empForm.email,
      branchId: empForm.branchId,
      branchName: branch?.name || 'Gorakhpur Main Branch',
      joiningDate: new Date().toISOString().split('T')[0],
      activeLoanCount: 0,
      monthlyTarget: Number(empForm.monthlyTarget),
      monthlyAchieved: 0
    };
    onSaveEmployee(newEmp);
    setShowAddEmpModal(false);
  };

  const handleAddBranch = (e: React.FormEvent) => {
    e.preventDefault();
    const newBr: Branch = {
      id: 'br-' + Date.now(),
      code: branchForm.code || `BR-${Math.floor(100 + Math.random() * 900)}`,
      name: branchForm.name,
      address: branchForm.address,
      district: branchForm.district,
      state: branchForm.state,
      phone: branchForm.phone,
      managerName: branchForm.managerName,
      cashVaultBalance: 100000,
      bankBalance: 1000000,
      activeBorrowers: 0,
      totalDisbursed: 0,
      totalOutstanding: 0,
      todayTarget: 100000,
      todayAchieved: 0
    };
    onSaveBranch(newBr);
    setShowAddBranchModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-400" />
            <span>Branch Infrastructure & Staff Portfolio Management</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Multi-branch vault monitoring, loan officer targets, field recovery performance, and organizational hierarchy.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddEmpModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-md transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Staff Member</span>
          </button>
          <button
            onClick={() => setShowAddBranchModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-all"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Add Branch Hub</span>
          </button>
        </div>
      </div>

      {/* Branches Grid */}
      <div>
        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-amber-400" />
          <span>Operational Branch Hubs</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {branches.map(branch => (
            <div key={branch.id} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono font-bold text-blue-400 uppercase tracking-wider">{branch.code}</span>
                  <h4 className="text-base font-bold text-white mt-0.5">{branch.name}</h4>
                  <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-1">
                    <MapPin className="w-3 h-3 text-slate-500" />
                    <span>{branch.district}, {branch.state}</span>
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
                  <Building2 className="w-5 h-5" />
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-300 pt-2 border-t border-slate-800">
                <div className="flex justify-between">
                  <span className="text-slate-400">Branch Manager:</span>
                  <span className="font-bold text-white">{branch.managerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Active Borrowers:</span>
                  <span className="font-mono text-white tabular-nums">{branch.activeBorrowers}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Cash in Vault:</span>
                  <span className="font-mono font-bold text-amber-400 tabular-nums">{formatINR(branch.cashVaultBalance)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Bank Balance:</span>
                  <span className="font-mono font-bold text-emerald-400 tabular-nums">{formatINR(branch.bankBalance)}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-[11px]">
                <span className="text-slate-400">Outstanding:</span>
                <span className="font-mono font-bold text-blue-400">{formatINR(branch.totalOutstanding, true)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Staff & Field Executive Leaderboard Table */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Users className="w-4 h-4 text-emerald-400" />
          <span>Staff Directory & Monthly Collection Target Achievement</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px] bg-slate-950/40">
                <th className="py-3 px-3">Employee</th>
                <th className="py-3 px-3">Role</th>
                <th className="py-3 px-3">Branch Hub</th>
                <th className="py-3 px-3">Contact</th>
                <th className="py-3 px-3 text-right">Monthly Target</th>
                <th className="py-3 px-3 text-right">Achieved</th>
                <th className="py-3 px-3 text-center">Efficiency %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {employees.map(emp => {
                const efficiency = emp.monthlyTarget > 0 
                  ? Math.min(100, Math.round((emp.monthlyAchieved / emp.monthlyTarget) * 100))
                  : 100;

                return (
                  <tr key={emp.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-bold text-white flex items-center gap-2">
                        <span>{emp.name}</span>
                        <span className="text-[10px] text-slate-500 font-mono">({emp.empId})</span>
                      </div>
                      <div className="text-[10px] text-slate-500">Joined: {formatDateIndian(emp.joiningDate)}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 capitalize">
                        {emp.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-300 font-medium">
                      {emp.branchName}
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-slate-300">{emp.phone}</div>
                      <div className="text-[10px] text-slate-500">{emp.email}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {emp.monthlyTarget > 0 ? formatINR(emp.monthlyTarget) : '-'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400 tabular-nums">
                      {emp.monthlyAchieved > 0 ? formatINR(emp.monthlyAchieved) : '-'}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {emp.monthlyTarget > 0 ? (
                        <div className="inline-flex items-center gap-1.5 font-bold text-xs">
                          <span className={`${efficiency >= 90 ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {efficiency}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-500">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Employee Modal */}
      {showAddEmpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Add New Employee</h3>
              <button onClick={() => setShowAddEmpModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddEmployee} className="space-y-3 py-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={empForm.name}
                  onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Role / Designation</label>
                <select
                  value={empForm.role}
                  onChange={(e) => setEmpForm({ ...empForm, role: e.target.value as any })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white capitalize"
                >
                  <option value="loan_officer">Loan Officer (Kendra Incharge)</option>
                  <option value="collection_officer">Collection Executive</option>
                  <option value="branch_manager">Branch Manager</option>
                  <option value="accountant">Branch Accountant</option>
                  <option value="auditor">Risk & Internal Auditor</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={empForm.phone}
                  onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Assigned Branch</label>
                <select
                  value={empForm.branchId}
                  onChange={(e) => setEmpForm({ ...empForm, branchId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Monthly Collection Target (₹)</label>
                <input
                  type="number"
                  value={empForm.monthlyTarget}
                  onChange={(e) => setEmpForm({ ...empForm, monthlyTarget: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddEmpModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold"
                >
                  Register Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Branch Modal */}
      {showAddBranchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Add New Branch Hub</h3>
              <button onClick={() => setShowAddBranchModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddBranch} className="space-y-3 py-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Branch Code (e.g. BR-PAT)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BR-PAT"
                  value={branchForm.code}
                  onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Branch Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Patna Rural Hub"
                  value={branchForm.name}
                  onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">District & State</label>
                <input
                  type="text"
                  value={`${branchForm.district}, ${branchForm.state}`}
                  onChange={(e) => {
                    const parts = e.target.value.split(',');
                    setBranchForm({
                      ...branchForm,
                      district: parts[0]?.trim() || 'Gorakhpur',
                      state: parts[1]?.trim() || 'Uttar Pradesh'
                    });
                  }}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Branch Manager Name</label>
                <input
                  type="text"
                  placeholder="e.g. Anil Upadhyay"
                  value={branchForm.managerName}
                  onChange={(e) => setBranchForm({ ...branchForm, managerName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddBranchModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold"
                >
                  Create Branch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
