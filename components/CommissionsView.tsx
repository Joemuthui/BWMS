
import React, { useState, useMemo } from 'react';
import { CommissionEntry, Staff, UserRole, Invoice } from '../types';
import { motion } from 'motion/react';

interface CommissionsViewProps {
  commissions: CommissionEntry[];
  staff: Staff[];
  invoices: Invoice[];
  onMarkPaid: (ids: string[]) => void;
  isSuperAdmin: boolean;
  currentBranchId?: string;
}

const CommissionsView: React.FC<CommissionsViewProps> = ({ 
  commissions, 
  staff, 
  invoices, 
  onMarkPaid, 
  isSuperAdmin,
  currentBranchId 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'paid'>('all');
  const [selectedStaffId, setSelectedStaffId] = useState<string>('all');

  // Filter staff based on branch if not super admin
  const relevantStaff = useMemo(() => {
    if (isSuperAdmin) return staff;
    return staff.filter(s => s.branchId === currentBranchId);
  }, [staff, isSuperAdmin, currentBranchId]);

  const staffIds = useMemo(() => new Set(relevantStaff.map(s => s.id)), [relevantStaff]);

  // Filter commissions
  const filteredCommissions = useMemo(() => {
    return commissions.filter(c => {
      const matchesStaff = staffIds.has(c.staffId);
      const matchesSelectedStaff = selectedStaffId === 'all' || c.staffId === selectedStaffId;
      const matchesStatus = filterStatus === 'all' || c.status === filterStatus;
      
      const staffMember = staff.find(s => s.id === c.staffId);
      const matchesSearch = !searchTerm || 
        staffMember?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.invoiceId.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesStaff && matchesSelectedStaff && matchesStatus && matchesSearch;
    });
  }, [commissions, staffIds, selectedStaffId, filterStatus, searchTerm, staff]);

  // Group by staff for summary
  const staffSummaries = useMemo(() => {
    const summaries: Record<string, { pending: number; paid: number; total: number }> = {};
    
    relevantStaff.forEach(s => {
      summaries[s.id] = { pending: 0, paid: 0, total: 0 };
    });

    commissions.forEach(c => {
      if (summaries[c.staffId]) {
        if (c.status === 'pending') summaries[c.staffId].pending += c.amount;
        else summaries[c.staffId].paid += c.amount;
        summaries[c.staffId].total += c.amount;
      }
    });

    return summaries;
  }, [relevantStaff, commissions]);

  const totalPending = useMemo(() => 
    filteredCommissions.reduce((acc, c) => c.status === 'pending' ? acc + c.amount : acc, 0),
  [filteredCommissions]);

  const handleMarkAllPendingPaid = (staffId: string) => {
    const pendingIds = commissions
      .filter(c => c.staffId === staffId && c.status === 'pending')
      .map(c => c.id);
    if (pendingIds.length > 0) {
      onMarkPaid(pendingIds);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Commissions Management</h2>
          <p className="text-slate-500 text-sm">Track and manage employee earnings and payouts.</p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="bg-amber-50 border border-amber-100 px-4 py-2 rounded-xl">
            <p className="text-xs text-amber-600 font-semibold uppercase tracking-wider">Total Pending Payout</p>
            <p className="text-xl font-bold text-amber-700">${totalPending.toFixed(2)}</p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {relevantStaff.map(member => (
          <motion.div 
            key={member.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold">
                  {member.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{member.name}</h3>
                  <p className="text-xs text-slate-500">{member.role}</p>
                </div>
              </div>
              {staffSummaries[member.id]?.pending > 0 && (
                <button 
                  onClick={() => handleMarkAllPendingPaid(member.id)}
                  className="text-xs bg-emerald-50 text-emerald-600 hover:bg-emerald-100 px-3 py-1.5 rounded-lg font-semibold transition-colors"
                >
                  Mark Paid
                </button>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-3 rounded-xl text-center">
                <p className="text-[10px] text-slate-500 uppercase font-bold">Pending</p>
                <p className="text-lg font-bold text-amber-600">${staffSummaries[member.id]?.pending.toFixed(2)}</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl text-center">
                <p className="text-[10px] text-slate-500 uppercase font-bold">Paid</p>
                <p className="text-lg font-bold text-emerald-600">${staffSummaries[member.id]?.paid.toFixed(2)}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Filters & Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
            <input 
              type="text"
              placeholder="Search staff or invoice..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <select 
            className="px-4 py-2 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
            value={selectedStaffId}
            onChange={(e) => setSelectedStaffId(e.target.value)}
          >
            <option value="all">All Staff</option>
            {relevantStaff.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          <div className="flex bg-white border border-slate-200 rounded-xl p-1">
            {(['all', 'pending', 'paid'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${
                  filterStatus === status 
                    ? 'bg-indigo-600 text-white shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Staff Member</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Invoice ID</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCommissions.length > 0 ? (
                filteredCommissions.map((comm) => {
                  const staffMember = staff.find(s => s.id === comm.staffId);
                  return (
                    <tr key={comm.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                        {new Date(comm.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center text-xs font-bold text-slate-600">
                            {staffMember?.name.charAt(0)}
                          </div>
                          <span className="text-sm font-medium text-slate-900">{staffMember?.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-slate-500">
                        #{comm.invoiceId.split('-').pop()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-900">
                        ${comm.amount.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          comm.status === 'paid' 
                            ? 'bg-emerald-100 text-emerald-700' 
                            : 'bg-amber-100 text-amber-700'
                        }`}>
                          {comm.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {comm.status === 'pending' && (
                          <button 
                            onClick={() => onMarkPaid([comm.id])}
                            className="text-indigo-600 hover:text-indigo-800 text-sm font-semibold"
                          >
                            Mark Paid
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center">
                      <i className="fa-solid fa-receipt text-4xl mb-3 text-slate-200"></i>
                      <p>No commission entries found matching your filters.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CommissionsView;
