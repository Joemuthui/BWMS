import React, { useState } from 'react';
import { Staff, CommissionEntry, WelfareDeduction, FineReward, Branch, Tenant } from '../types';

interface PayrollViewProps {
  staff: Staff[];
  commissions: CommissionEntry[];
  branches: Branch[];
  onAddFineReward: (fr: Omit<FineReward, 'id' | 'createdAt'>) => void;
  tenant: Tenant;
}

export const PayrollView: React.FC<PayrollViewProps> = ({ staff, commissions, branches, onAddFineReward, tenant }) => {
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [showFineModal, setShowFineModal] = useState(false);
  
  const selectedStaff = staff.find(s => s.id === selectedStaffId);
  const staffCommissions = commissions.filter(c => c.staffId === selectedStaffId);
  
  const totalCommissions = staffCommissions.reduce((sum, c) => sum + c.amount, 0);
  const welfareDeduction = tenant.paymentSettings?.welfareFundAmount ?? 50; 
  const netPay = totalCommissions - welfareDeduction;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Payroll & Commissions</h2>
          <p className="text-sm text-slate-500">Manage weekly payouts, welfare funds, and performance rewards.</p>
        </div>
        <div className="flex items-center space-x-3">
          <button className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all">
            <i className="fa-solid fa-download mr-2"></i> Export KRA Report
          </button>
          <button className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all">
            <i className="fa-solid fa-money-bill-transfer mr-2"></i> Process Weekly Payout
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Staff List for Payroll */}
        <div className="lg:col-span-1 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Employee</p>
          </div>
          <div className="divide-y divide-slate-50 max-h-[600px] overflow-y-auto custom-scrollbar">
            {staff.map(s => (
              <button 
                key={s.id}
                onClick={() => setSelectedStaffId(s.id)}
                className={`w-full p-4 text-left hover:bg-slate-50 transition-all flex items-center space-x-3 ${selectedStaffId === s.id ? 'bg-indigo-50/50 ring-1 ring-inset ring-indigo-100' : ''}`}
              >
                <img src={`https://picsum.photos/seed/${s.id}/40`} className="w-10 h-10 rounded-xl object-cover" alt="" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{s.name}</p>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">{branches.find(b => b.id === s.branchId)?.name || 'HQ'}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-indigo-600">KES {commissions.filter(c => c.staffId === s.id).reduce((sum, c) => sum + c.amount, 0).toLocaleString()}</p>
                  <p className="text-[8px] text-slate-400 font-bold uppercase">Pending</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Payout Detail */}
        <div className="lg:col-span-2 space-y-6">
          {selectedStaff ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Gross Commission</p>
                  <p className="text-2xl font-bold text-slate-900">KES {totalCommissions.toLocaleString()}</p>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                  <p className="text-[10px] font-bold text-rose-500 uppercase tracking-widest mb-1">Welfare (Weekly)</p>
                  <p className="text-2xl font-bold text-rose-600">- KES {welfareDeduction}</p>
                </div>
                <div className="bg-indigo-600 p-6 rounded-3xl shadow-xl shadow-indigo-100">
                  <p className="text-[10px] font-bold text-indigo-100 uppercase tracking-widest mb-1">Net Payout</p>
                  <p className="text-2xl font-bold text-white">KES {netPay.toLocaleString()}</p>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="font-bold text-slate-900">Commission Breakdown</h3>
                  <div className="flex space-x-2">
                    <button 
                      onClick={() => setShowFineModal(true)}
                      className="px-3 py-1.5 bg-rose-50 text-rose-600 text-[10px] font-bold rounded-lg border border-rose-100 hover:bg-rose-100 transition-all"
                    >
                      Issue Fine
                    </button>
                    <button className="px-3 py-1.5 bg-emerald-50 text-emerald-600 text-[10px] font-bold rounded-lg border border-emerald-100 hover:bg-emerald-100 transition-all">
                      Add Reward
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/50">
                        <th className="px-6 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date</th>
                        <th className="px-6 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Invoice</th>
                        <th className="px-6 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Amount</th>
                        <th className="px-6 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {staffCommissions.map(c => (
                        <tr key={c.id} className="hover:bg-slate-50/30 transition-colors">
                          <td className="px-6 py-4 text-xs text-slate-600">{new Date(c.createdAt).toLocaleDateString()}</td>
                          <td className="px-6 py-4 text-xs font-mono text-slate-400">#{c.invoiceId.slice(-6)}</td>
                          <td className="px-6 py-4 text-xs font-bold text-slate-900">KES {c.amount.toLocaleString()}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase ${c.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                              {c.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {staffCommissions.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-6 py-10 text-center text-slate-400 italic text-xs">No commissions found for this period.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-slate-900 rounded-3xl p-6 text-white">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-bold">Compliance & Tax (KRA)</h4>
                  <i className="fa-solid fa-shield-halved text-indigo-400"></i>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Professional Fee Withholding (5%)</span>
                    <span className="font-bold text-rose-400">- KES {(totalCommissions * 0.05).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">KRA PIN on File</span>
                    <span className="font-mono text-xs">{selectedStaff.kraPin || 'MISSING'}</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4 border-2 border-dashed border-slate-200 rounded-[40px] p-12 text-center">
              <i className="fa-solid fa-receipt text-6xl opacity-10"></i>
              <p className="text-sm font-medium">Select an employee from the left to view their weekly payroll, welfare deductions, and KRA compliance.</p>
            </div>
          )}
        </div>
      </div>

      {/* Fine Modal */}
      {showFineModal && selectedStaff && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 bg-slate-50 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">Issue Disciplinary Fine</h3>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">{selectedStaff.name}</p>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Reason</label>
                <select className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                  <option>LATENESS</option>
                  <option>UNIFORM VIOLATION</option>
                  <option>CUSTOMER COMPLAINT</option>
                  <option>OTHER</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Amount (KES)</label>
                <input type="number" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" placeholder="e.g. 200" />
              </div>
            </div>
            <div className="p-6 pt-0 flex space-x-3">
              <button onClick={() => setShowFineModal(false)} className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-all">Cancel</button>
              <button className="flex-1 py-3 bg-rose-600 text-white font-bold rounded-xl hover:bg-rose-700 transition-all shadow-lg shadow-rose-100">Apply Fine</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
