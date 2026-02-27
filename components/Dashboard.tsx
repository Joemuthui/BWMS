
import React, { useState, useEffect, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area
} from 'recharts';
import { Invoice, Appointment, CommissionEntry, StockRequest, BookingStatus, Branch, Staff } from '../types';

interface DashboardProps {
  invoices: Invoice[];
  appointments: Appointment[];
  commissions: CommissionEntry[];
  branchName: string;
  stockRequests: StockRequest[];
  isSuperAdmin: boolean;
  branches: Branch[];
  staff: Staff[];
}

type TimeRange = 'today' | 'week' | 'month' | 'year';

const Dashboard: React.FC<DashboardProps> = ({ invoices, appointments, commissions, branchName, stockRequests, isSuperAdmin, branches, staff }) => {
  const [timeRange, setTimeRange] = useState<TimeRange>('month');
  const [activityRange, setActivityRange] = useState<TimeRange>('month');

  // Filter based on time range AND branch context
  const { filteredInvoices, filteredAppointments, filteredCommissions } = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    const filterByTime = (dateStr: string) => {
      const date = new Date(dateStr);
      if (timeRange === 'today') {
        return date >= todayStart;
      }
      if (timeRange === 'week') {
        const weekAgo = new Date(todayStart);
        weekAgo.setDate(todayStart.getDate() - 7);
        return date >= weekAgo;
      }
      if (timeRange === 'month') {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        return date >= monthStart;
      }
      if (timeRange === 'year') {
        const yearStart = new Date(now.getFullYear(), 0, 1);
        return date >= yearStart;
      }
      return true;
    };

    const fInvoices = invoices.filter(inv => filterByTime(inv.createdAt));
    const fAppointments = appointments.filter(appt => filterByTime(appt.startTime));
    const fCommissions = commissions.filter(comm => filterByTime(comm.createdAt));

    return {
      filteredInvoices: fInvoices,
      filteredAppointments: fAppointments,
      filteredCommissions: fCommissions
    };
  }, [invoices, appointments, commissions, timeRange]);

  // Regional Trend for non-super-admins
  const branchTrendData = useMemo(() => {
    const data: Record<string, number> = {};
    filteredInvoices.forEach(inv => {
      const dateKey = new Date(inv.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const totalRevenue = inv.total + (inv.walletApplied || 0) + (inv.pointsApplied || 0);
      data[dateKey] = (data[dateKey] || 0) + totalRevenue;
    });
    return Object.entries(data).map(([name, Revenue]) => ({ name, Revenue }));
  }, [filteredInvoices]);

  // Aggregate revenue and commissions for HQ comparison (Only for Super Admin)
  const hqStatsData = useMemo(() => {
    if (!isSuperAdmin) return [];
    return branches.map(branch => {
      const branchInvoices = filteredInvoices.filter(inv => inv.branchId === branch.id);
      const revenue = branchInvoices.reduce((sum, inv) => sum + inv.total + (inv.walletApplied || 0) + (inv.pointsApplied || 0), 0);
      const branchCommissions = filteredCommissions
        .filter(c => branchInvoices.some(inv => inv.id === c.invoiceId))
        .reduce((sum, c) => sum + c.amount, 0);
      
      return {
        name: branch.name,
        Revenue: parseFloat(revenue.toFixed(2)),
        Commissions: parseFloat(branchCommissions.toFixed(2)),
        Net: parseFloat((revenue - branchCommissions).toFixed(2))
      };
    });
  }, [isSuperAdmin, branches, filteredInvoices, filteredCommissions]);

  // Staff Leaderboard logic (Local if not Super Admin)
  const staffPerformance = useMemo(() => {
    const performance: Record<string, number> = {};
    filteredInvoices.forEach(inv => {
      inv.items.forEach(item => {
        if (item.staffAssignments && item.staffAssignments.length > 0) {
          item.staffAssignments.forEach(assignment => {
            const share = (item.price * item.quantity) * (assignment.splitPercentage / 100);
            performance[assignment.staffId] = (performance[assignment.staffId] || 0) + share;
          });
        }
      });
    });
    
    return Object.entries(performance)
      .map(([id, revenue]) => ({
        id,
        name: staff.find(s => s.id === id)?.name || 'Unknown',
        branch: branches.find(b => b.id === staff.find(s => s.id === id)?.branchId)?.name || 'HQ',
        revenue
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [filteredInvoices, branches]);

  // Aggregate activity (invoices/check-ins) for HQ comparison
  const hqActivityData = useMemo(() => {
    if (!isSuperAdmin) return [];
    
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    const filterByActivityTime = (dateStr: string) => {
      const date = new Date(dateStr);
      if (activityRange === 'today') return date >= todayStart;
      if (activityRange === 'week') {
        const weekAgo = new Date(todayStart);
        weekAgo.setDate(todayStart.getDate() - 7);
        return date >= weekAgo;
      }
      if (activityRange === 'month') {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        return date >= monthStart;
      }
      if (activityRange === 'year') {
        const yearStart = new Date(now.getFullYear(), 0, 1);
        return date >= yearStart;
      }
      return true;
    };

    const activityInvoices = invoices.filter(inv => filterByActivityTime(inv.createdAt));

    return branches.map(branch => {
      const branchInvoices = activityInvoices.filter(inv => inv.branchId === branch.id);
      return {
        name: branch.name,
        Activity: branchInvoices.length
      };
    });
  }, [isSuperAdmin, branches, invoices, activityRange]);

  // Branch activity trend (using Invoices as "check-ins")
  const branchActivityTrend = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    const filterByActivityTime = (dateStr: string) => {
      const date = new Date(dateStr);
      if (activityRange === 'today') return date >= todayStart;
      if (activityRange === 'week') {
        const weekAgo = new Date(todayStart);
        weekAgo.setDate(todayStart.getDate() - 7);
        return date >= weekAgo;
      }
      if (activityRange === 'month') {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        return date >= monthStart;
      }
      if (activityRange === 'year') {
        const yearStart = new Date(now.getFullYear(), 0, 1);
        return date >= yearStart;
      }
      return true;
    };

    const activityInvoices = invoices.filter(inv => filterByActivityTime(inv.createdAt));
    const data: Record<string, number> = {};
    
    activityInvoices.forEach(inv => {
      const dateKey = new Date(inv.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      data[dateKey] = (data[dateKey] || 0) + 1;
    });
    
    return Object.entries(data).map(([name, Activity]) => ({ name, Activity }));
  }, [invoices, activityRange]);

  const totalRevenue = filteredInvoices.reduce((acc, curr) => acc + curr.total + (curr.walletApplied || 0) + (curr.pointsApplied || 0), 0);
  const totalCommission = filteredCommissions.reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
            <span>{isSuperAdmin ? 'Executive Command Center' : 'Local Branch Performance'}</span>
            {isSuperAdmin && <i className="fa-solid fa-crown text-amber-500 text-sm"></i>}
          </h1>
          <p className="text-slate-500 font-medium">
            <i className="fa-solid fa-location-dot mr-1 text-indigo-500"></i>
            {isSuperAdmin ? 'Global Infrastructure View' : `Operational metrics for ${branchName}`}
          </p>
        </div>
        
        <div className="flex items-center space-x-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
          {(['today', 'week', 'month', 'year'] as TimeRange[]).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
                timeRange === range ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title={isSuperAdmin ? "Global Revenue" : "Branch Revenue"} value={`$${totalRevenue.toLocaleString()}`} icon="fa-sack-dollar" color="indigo" change="+14.2%" />
        <StatCard title={isSuperAdmin ? "Global Commissions" : "Branch Commissions"} value={`$${totalCommission.toLocaleString()}`} icon="fa-users-gear" color="rose" change="Payouts" />
        <StatCard title="Est. Net Profit" value={`$${(totalRevenue - totalCommission).toLocaleString()}`} icon="fa-chart-line" color="emerald" change="Margin" />
        <StatCard title="Visits" value={`${filteredAppointments.filter(a => a.status === BookingStatus.COMPLETED).length}`} icon="fa-heart" color="amber" change="Completion" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-bold text-slate-900 flex items-center space-x-2">
              <i className={`fa-solid ${isSuperAdmin ? 'fa-building-columns' : 'fa-chart-area'} text-indigo-600`}></i>
              <span>{isSuperAdmin ? 'Cross-Branch Revenue Share' : 'Branch Revenue Trend'}</span>
            </h3>
            <div className="flex items-center space-x-4 text-[10px] font-bold text-slate-400">
              <span className="flex items-center"><span className="w-2 h-2 bg-indigo-500 rounded-full mr-1"></span> REVENUE</span>
              {isSuperAdmin && <span className="flex items-center"><span className="w-2 h-2 bg-rose-400 rounded-full mr-1"></span> COMMISSIONS</span>}
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              {isSuperAdmin ? (
                <BarChart data={hqStatsData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 600}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 600}} />
                  <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                  <Bar dataKey="Revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={40} />
                  <Bar dataKey="Commissions" fill="#fb7185" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              ) : (
                <AreaChart data={branchTrendData}>
                   <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 600}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 600}} />
                  <Tooltip contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                  <Area type="monotone" dataKey="Revenue" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col">
          <h3 className="font-bold text-slate-900 mb-6 flex items-center space-x-2">
            <i className="fa-solid fa-trophy text-amber-500"></i>
            <span>{isSuperAdmin ? 'Global Staff Ranking' : 'Branch Staff Ranking'}</span>
          </h3>
          <div className="flex-1 space-y-4">
            {staffPerformance.length > 0 ? staffPerformance.map((s, idx) => (
              <div key={s.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100 transition-all hover:scale-[1.02] cursor-pointer">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <img src={`https://picsum.photos/seed/${s.id}/40`} className="w-10 h-10 rounded-full border-2 border-white shadow-sm" alt={s.name} />
                    {idx === 0 && <span className="absolute -top-1 -right-1 bg-amber-400 text-white w-4 h-4 rounded-full flex items-center justify-center text-[8px] border border-white"><i className="fa-solid fa-star"></i></span>}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-700">{s.name}</p>
                    {isSuperAdmin && <p className="text-[10px] text-slate-400 font-bold uppercase">{s.branch}</p>}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-indigo-600">${s.revenue.toLocaleString()}</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-tighter">Gen. Sales</p>
                </div>
              </div>
            )) : <p className="text-center py-10 text-slate-400 italic text-sm">No sales performance data.</p>}
          </div>
        </div>
      </div>

      <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <i className="fa-solid fa-bolt-lightning text-amber-500"></i>
              <span>Operational Activity</span>
            </h3>
            <p className="text-xs text-slate-500 font-medium">Monitoring {isSuperAdmin ? 'network-wide' : 'branch'} check-in volume</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
              {(['today', 'week', 'month'] as TimeRange[]).map((range) => (
                <button
                  key={range}
                  onClick={() => setActivityRange(range)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                    activityRange === range ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  {range}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-4 text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                Check-ins
              </span>
            </div>
          </div>
        </div>
        
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            {isSuperAdmin ? (
              <BarChart data={hqActivityData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}} 
                  contentStyle={{borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)'}} 
                />
                <Bar dataKey="Activity" fill="#6366f1" radius={[10, 10, 0, 0]} barSize={60} />
              </BarChart>
            ) : (
              <AreaChart data={branchActivityTrend}>
                <defs>
                  <linearGradient id="colorActivity" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} />
                <Tooltip contentStyle={{borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)'}} />
                <Area type="monotone" dataKey="Activity" stroke="#6366f1" strokeWidth={4} fillOpacity={1} fill="url(#colorActivity)" />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, color, change }: any) => {
  const colorMap: any = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600'
  };
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 flex items-center justify-center rounded-xl ${colorMap[color]}`}>
          <i className={`fa-solid ${icon} text-lg`}></i>
        </div>
        <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${change.includes('+') ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
          {change}
        </span>
      </div>
      <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">{title}</p>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
};

export default Dashboard;
