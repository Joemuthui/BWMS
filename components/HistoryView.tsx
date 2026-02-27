
import React, { useState, useMemo } from 'react';
import { Invoice, Staff, Customer, Service, CommissionEntry, UserRole } from '../types';
import { motion } from 'motion/react';

interface HistoryViewProps {
  invoices: Invoice[];
  commissions: CommissionEntry[];
  staff: Staff[];
  customers: Customer[];
  services: Service[];
  isSuperAdmin: boolean;
  currentBranchId: string;
}

const HistoryView: React.FC<HistoryViewProps> = ({ 
  invoices, 
  commissions, 
  staff, 
  customers, 
  services, 
  isSuperAdmin, 
  currentBranchId 
}) => {
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const filteredInvoices = useMemo(() => {
    let list = invoices;
    if (!isSuperAdmin) {
      list = list.filter(inv => inv.branchId === currentBranchId);
    }
    
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(inv => {
        const cust = customers.find(c => c.id === inv.customerId);
        return cust?.name.toLowerCase().includes(s) || inv.id.toLowerCase().includes(s);
      });
    }

    if (dateFilter) {
      list = list.filter(inv => inv.createdAt.startsWith(dateFilter));
    }

    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [invoices, isSuperAdmin, currentBranchId, search, dateFilter, customers]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Transaction History</h2>
          <p className="text-sm text-slate-500 font-medium">{isSuperAdmin ? 'Global Network Audit' : 'Branch Activity Log'}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
            <input 
              type="text" 
              placeholder="Search client or invoice..." 
              className="pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none text-sm font-medium w-64 focus:ring-2 focus:ring-indigo-500 transition-all"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <input 
            type="date" 
            className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none text-sm font-medium focus:ring-2 focus:ring-indigo-500 transition-all"
            value={dateFilter}
            onChange={e => setDateFilter(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-[32px] border border-slate-200 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Timeline</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Client</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Services & Staff</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Amount</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Commission</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Payment</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Feedback</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.map((inv) => {
                const cust = customers.find(c => c.id === inv.customerId);
                const invCommissions = commissions.filter(c => c.invoiceId === inv.id);
                const totalComm = invCommissions.reduce((acc, curr) => acc + curr.amount, 0);

                return (
                  <motion.tr 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    key={inv.id} 
                    className="hover:bg-slate-50/50 transition-colors group"
                  >
                    <td className="px-6 py-5">
                      <p className="text-xs font-bold text-slate-900">{new Date(inv.createdAt).toLocaleDateString()}</p>
                      <div className="flex flex-col gap-0.5 mt-1">
                        <div className="flex items-center gap-1 text-[9px] font-medium text-slate-400">
                          <i className="fa-solid fa-right-to-bracket text-[8px] text-emerald-500"></i>
                          <span>{inv.checkInTime ? new Date(inv.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[9px] font-medium text-slate-400">
                          <i className="fa-solid fa-right-from-bracket text-[8px] text-rose-500"></i>
                          <span>{inv.checkOutTime ? new Date(inv.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date(inv.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-xs">
                          {cust?.name.charAt(0) || 'G'}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">{cust?.name || 'Guest Client'}</p>
                          <p className="text-[9px] font-medium text-slate-400">INV: {inv.id.split('-')[1]}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="space-y-2">
                        {inv.items.filter(it => it.type === 'service').map((item, idx) => (
                          <div key={idx} className="flex flex-col">
                            <span className="text-[11px] font-bold text-slate-700">{item.name}</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {item.staffAssignments?.map(as => {
                                const s = staff.find(st => st.id === as.staffId);
                                return (
                                  <span key={as.staffId} className="text-[8px] bg-white border border-slate-200 px-1.5 py-0.5 rounded-md font-bold text-slate-500">
                                    {s?.name.split(' ')[0]}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <p className="text-xs font-black text-slate-900">${(inv.total + (inv.walletApplied || 0) + (inv.pointsApplied || 0)).toFixed(2)}</p>
                      {inv.discount > 0 && <p className="text-[9px] font-bold text-emerald-600">Saved ${inv.discount.toFixed(2)}</p>}
                    </td>
                    <td className="px-6 py-5 text-right">
                      <p className="text-xs font-black text-indigo-600">${totalComm.toFixed(2)}</p>
                      <p className="text-[9px] font-medium text-slate-400">{invCommissions.length} Splits</p>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <span className={`inline-block px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${
                        inv.paymentMethod.includes('M-Pesa') ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                        inv.paymentMethod.includes('Card') ? 'bg-sky-50 text-sky-600 border border-sky-100' :
                        'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}>
                        {inv.paymentMethod}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      {inv.feedback ? (
                        <div className="space-y-1">
                          <div className="flex text-amber-400 text-[8px]">
                            {[...Array(5)].map((_, i) => (
                              <i key={i} className={`fa-solid fa-star ${i < inv.feedback!.rating ? '' : 'opacity-20'}`}></i>
                            ))}
                          </div>
                          <p className="text-[10px] text-slate-500 italic leading-tight max-w-[150px] truncate" title={inv.feedback.comment}>
                            "{inv.feedback.comment}"
                          </p>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-300 italic">No feedback</span>
                      )}
                    </td>
                  </motion.tr>
                );
              })}
              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-300 space-y-3">
                      <i className="fa-solid fa-clock-rotate-left text-5xl opacity-10"></i>
                      <p className="text-sm font-medium italic">No transactions found matching your criteria</p>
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

export default HistoryView;
