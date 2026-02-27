
import React, { useState, useMemo } from 'react';
import { Branch, Invoice, Staff, UserRole, Service, Tenant } from '../types';

interface BranchesViewProps {
  branches: Branch[];
  onAddBranch: (branch: Branch) => void;
  invoices: Invoice[];
  staff: Staff[];
  onUpdateStaff: (updatedStaff: Staff) => void;
  services: Service[];
  tenant: Tenant;
}

const BranchesView: React.FC<BranchesViewProps> = ({ 
  branches, 
  onAddBranch, 
  invoices, 
  staff, 
  onUpdateStaff, 
  services,
  tenant
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showAppointModal, setShowAppointModal] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(branches[0]?.id || null);
  const [newBranch, setNewBranch] = useState<Partial<Branch> & { managerId?: string }>({
    name: '',
    location: '',
    phone: '',
    managerId: '',
    serviceCategories: [],
    type: 'SERVICE'
  });

  const allCategories = useMemo(() => {
    const cats = new Set<string>();
    services.forEach(s => cats.add(s.category));
    return Array.from(cats);
  }, [services]);

  const selectedBranch = useMemo(() => 
    branches.find(b => b.id === selectedBranchId), 
  [branches, selectedBranchId]);

  const filteredBranches = useMemo(() => {
    return branches.filter(b => 
      b.name.toLowerCase().includes(search.toLowerCase()) || 
      b.location.toLowerCase().includes(search.toLowerCase())
    );
  }, [branches, search]);

  const branchLimit = useMemo(() => {
    switch (tenant.plan) {
      case 'BASIC': return 1;
      case 'PRO': return 10;
      case 'ENTERPRISE': return 1000;
      default: return 1;
    }
  }, [tenant.plan]);

  const isAtLimit = branches.length >= branchLimit;

  const handleEstablishClick = () => {
    if (isAtLimit) {
      setShowUpgradeModal(true);
    } else {
      setShowAddModal(true);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newBranch.name && newBranch.location) {
      const branchId = `b-${Date.now()}`;
      onAddBranch({
        id: branchId,
        tenantId: tenant.id,
        name: newBranch.name,
        location: newBranch.location,
        phone: newBranch.phone || '',
        serviceCategories: newBranch.serviceCategories || [],
        type: newBranch.type || 'SERVICE',
        isActive: true
      } as Branch);

      // If a manager was selected, update their branch and role
      if (newBranch.managerId) {
        const staffToUpdate = staff.find(s => s.id === newBranch.managerId);
        if (staffToUpdate) {
          onUpdateStaff({ 
            ...staffToUpdate, 
            branchId: branchId, 
            role: UserRole.BRANCH_MANAGER 
          });
        }
      }

      setShowAddModal(false);
      setNewBranch({ name: '', location: '', phone: '', managerId: '' });
    }
  };

  const getBranchStats = (id: string) => {
    const branchInvoices = invoices.filter(inv => inv.branchId === id);
    const revenue = branchInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const branchStaff = staff.filter(s => s.branchId === id);
    const manager = branchStaff.find(s => s.role === UserRole.BRANCH_MANAGER);
    return { revenue, staffCount: branchStaff.length, manager };
  };

  const handleAppointManager = (staffId: string) => {
    if (!selectedBranchId) return;
    const staffToUpdate = staff.find(s => s.id === staffId);
    if (staffToUpdate) {
      // First, remove manager role from previous manager if any
      const currentManager = staff.find(s => s.branchId === selectedBranchId && s.role === UserRole.BRANCH_MANAGER);
      if (currentManager) {
        onUpdateStaff({ ...currentManager, role: UserRole.SERVICE_PROVIDER });
      }

      // Then appoint the new one
      onUpdateStaff({ 
        ...staffToUpdate, 
        branchId: selectedBranchId, 
        role: UserRole.BRANCH_MANAGER 
      });
      setShowAppointModal(false);
    }
  };

  const totalRevenue = invoices.reduce((sum, inv) => sum + inv.total, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
             <i className="fa-solid fa-network-wired text-indigo-600"></i>
             <span>Corporate Branch Network</span>
          </h1>
          <p className="text-slate-500">Overseeing performance and infrastructure across {branches.length} territories</p>
        </div>
        <button 
          onClick={handleEstablishClick}
          className={`px-6 py-2.5 rounded-xl text-sm font-bold shadow-lg transition-all flex items-center space-x-2 ${
            isAtLimit 
              ? 'bg-amber-100 text-amber-700 hover:bg-amber-200 shadow-amber-900/5' 
              : 'bg-slate-900 text-white hover:bg-black shadow-slate-900/10'
          }`}
        >
          <i className={`fa-solid ${isAtLimit ? 'fa-arrow-up-right-from-square' : 'fa-plus'}`}></i>
          <span>{isAtLimit ? 'Upgrade to Add Branches' : 'Establish New Branch'}</span>
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Pane: Branch List */}
        <div className="flex-1 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="relative">
              <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input 
                type="text" 
                placeholder="Search branches by name or region..." 
                className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredBranches.map(branch => {
              const { revenue, manager } = getBranchStats(branch.id);
              const share = totalRevenue > 0 ? (revenue / totalRevenue * 100).toFixed(1) : 0;
              const isActive = selectedBranchId === branch.id;
              
              return (
                <div 
                  key={branch.id} 
                  onClick={() => setSelectedBranchId(branch.id)}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer group flex flex-col justify-between h-44 ${
                    isActive ? 'bg-indigo-600 border-indigo-600 shadow-xl shadow-indigo-500/20' : 'bg-white border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isActive ? 'bg-white/20 text-white' : 'bg-slate-50 text-slate-400 group-hover:text-indigo-600'}`}>
                      <i className={`fa-solid ${branch.type === 'TRAINING' ? 'fa-graduation-cap' : branch.type === 'SERVICE' ? 'fa-spa' : 'fa-building'}`}></i>
                    </div>
                    <div className="flex flex-col items-end space-y-1">
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-widest ${isActive ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-600'}`}>
                        {share}% Share
                      </span>
                      <span className={`text-[8px] font-black uppercase tracking-tighter ${isActive ? 'text-indigo-100' : 'text-slate-400'}`}>
                        {branch.type}
                      </span>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className={`text-lg font-bold truncate ${isActive ? 'text-white' : 'text-slate-900'}`}>{branch.name}</h3>
                    <p className={`text-xs truncate flex items-center space-x-1 ${isActive ? 'text-indigo-100' : 'text-slate-400'}`}>
                      <i className="fa-solid fa-location-dot text-[10px]"></i>
                      <span>{branch.location}</span>
                    </p>
                  </div>

                  <div className={`flex items-center justify-between pt-3 border-t ${isActive ? 'border-white/20' : 'border-slate-50'}`}>
                    <div className="flex items-center space-x-2">
                       <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[8px] font-bold ${isActive ? 'bg-white text-indigo-600' : 'bg-slate-900 text-white'}`}>
                          {manager ? manager.name.charAt(0) : '?'}
                       </div>
                       <span className={`text-[10px] font-bold uppercase tracking-tighter ${isActive ? 'text-white' : 'text-slate-500'}`}>
                         {manager ? manager.name : 'No Manager'}
                       </span>
                    </div>
                    <p className={`text-xs font-bold ${isActive ? 'text-white' : 'text-slate-900'}`}>
                       ${revenue.toLocaleString()}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Pane: Detailed Branch Intelligence */}
        <div className="lg:w-[450px]">
          {selectedBranch ? (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden sticky top-24 animate-in fade-in slide-in-from-right-4">
              <div className="h-40 bg-slate-900 relative p-8 flex items-end">
                 <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-500 via-transparent to-transparent"></div>
                 <div className="relative z-10">
                    <h2 className="text-2xl font-bold text-white">{selectedBranch.name}</h2>
                    <p className="text-indigo-300 text-xs font-medium flex items-center mt-1">
                       <i className="fa-solid fa-location-arrow mr-2"></i>
                       {selectedBranch.location}
                    </p>
                 </div>
                 <div className="absolute top-8 right-8 w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 flex items-center justify-center text-white text-2xl">
                    <i className="fa-solid fa-tower-broadcast animate-pulse"></i>
                 </div>
              </div>

              <div className="p-8 space-y-8">
                {/* Manager Profile Section */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Leadership Profile</p>
                     {getBranchStats(selectedBranch.id).manager && (
                       <span className="text-[9px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded uppercase tracking-tighter">Verified Leader</span>
                     )}
                  </div>
                  {getBranchStats(selectedBranch.id).manager ? (
                    <div className="flex items-center space-x-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                       <img src={`https://picsum.photos/seed/${getBranchStats(selectedBranch.id).manager?.id}/100`} className="w-16 h-16 rounded-xl object-cover border-2 border-white shadow-sm" alt="Manager" />
                       <div className="flex-1 min-w-0">
                          <p className="text-base font-bold text-slate-900 truncate">{getBranchStats(selectedBranch.id).manager?.name}</p>
                          <p className="text-xs text-indigo-600 font-bold uppercase tracking-widest mt-0.5">Branch Manager</p>
                          <div className="flex items-center justify-between mt-2">
                            <div className="flex items-center space-x-3 text-slate-400">
                               <i className="fa-solid fa-phone text-[10px]"></i>
                               <span className="text-[11px] font-medium">{getBranchStats(selectedBranch.id).manager?.phone}</span>
                            </div>
                            <button onClick={() => setShowAppointModal(true)} className="text-[10px] font-bold text-indigo-600 hover:underline uppercase tracking-widest">Change</button>
                          </div>
                       </div>
                    </div>
                  ) : (
                    <div className="p-6 border-2 border-dashed border-rose-100 bg-rose-50/30 rounded-2xl text-center space-y-2">
                       <i className="fa-solid fa-user-shield text-rose-300 text-2xl"></i>
                       <p className="text-xs font-bold text-rose-600 uppercase tracking-widest leading-tight">Branch Manager Vacant</p>
                       <p className="text-[10px] text-rose-400 px-4">Immediate attention required to stabilize operations and local team leadership.</p>
                       <button 
                        onClick={() => setShowAppointModal(true)}
                        className="text-[10px] font-bold text-rose-600 underline uppercase tracking-widest pt-1"
                       >
                         Appoint Now
                       </button>
                    </div>
                  )}
                </div>

                {/* Operations & Logistics */}
                <div className="space-y-4">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Service Capabilities</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedBranch.serviceCategories.map(cat => (
                      <span key={cat} className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-indigo-100">
                        {cat}
                      </span>
                    ))}
                    {selectedBranch.serviceCategories.length === 0 && (
                      <span className="text-xs text-slate-400 italic">No categories assigned</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Operational Staff</p>
                      <div className="flex items-center space-x-2">
                        <span className="text-xl font-bold text-slate-900">{getBranchStats(selectedBranch.id).staffCount}</span>
                        <i className="fa-solid fa-people-group text-slate-300"></i>
                      </div>
                   </div>
                   <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Contact Support</p>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-slate-900 truncate">{selectedBranch.phone || 'N/A'}</span>
                      </div>
                   </div>
                </div>

                {/* Regional Performance */}
                <div className="pt-6 border-t border-slate-100">
                  <div className="flex justify-between items-center mb-6">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Regional Performance</p>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                       <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-indigo-600 border border-indigo-100">
                             <i className="fa-solid fa-sack-dollar text-xs"></i>
                          </div>
                          <span className="text-sm font-bold text-slate-700">Cumulative Revenue</span>
                       </div>
                       <span className="text-lg font-bold text-indigo-700">${getBranchStats(selectedBranch.id).revenue.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100">
                       <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-emerald-600 border border-emerald-100">
                             <i className="fa-solid fa-chart-line text-xs"></i>
                          </div>
                          <span className="text-sm font-bold text-slate-700">Market Penetration</span>
                       </div>
                       <span className="text-lg font-bold text-emerald-700">High</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4">
                   <button className="py-3 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-black transition-all flex items-center justify-center space-x-2">
                      <i className="fa-solid fa-calendar-days"></i>
                      <span>View Schedule</span>
                   </button>
                   <button className="py-3 bg-slate-100 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-200 border border-slate-200 transition-all">
                      Branch Config
                   </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-[600px] border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center text-slate-400 space-y-4 text-center p-8 sticky top-24">
               <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-2">
                  <i className="fa-solid fa-map-location-dot text-4xl opacity-20"></i>
               </div>
               <p className="text-sm font-medium">Select a branch to analyze regional growth, staffing logistics, and financial contributions to the HQ.</p>
            </div>
          )}
        </div>
      </div>

      {/* Upgrade Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-200 p-8 text-center">
            <div className="w-20 h-20 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-6">
              <i className="fa-solid fa-crown"></i>
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">Branch Limit Reached</h3>
            <p className="text-slate-500 mb-8">
              Your current <span className="font-bold text-slate-900">{tenant.plan}</span> plan allows for up to {branchLimit} branch. 
              Upgrade to <span className="font-bold text-indigo-600">PRO</span> to manage up to 10 branches.
            </p>
            <div className="flex flex-col space-y-3">
              <button 
                onClick={() => {
                  // In a real app, this would navigate to settings/subscription
                  setShowUpgradeModal(false);
                  alert('Navigate to Settings > Subscription to upgrade.');
                }}
                className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-200 transition-all"
              >
                Upgrade Plan
              </button>
              <button 
                onClick={() => setShowUpgradeModal(false)}
                className="w-full py-4 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Appointment/Appoint Manager Modal */}
      {showAppointModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-200">
             <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-900">Appoint Branch Manager</h3>
                <button onClick={() => setShowAppointModal(false)}><i className="fa-solid fa-xmark text-slate-400"></i></button>
             </div>
             <div className="p-4 max-h-96 overflow-y-auto space-y-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase px-2 mb-2">Eligible Candidates</p>
                {staff.filter(s => s.role !== UserRole.SUPER_ADMIN).map(s => (
                  <button 
                    key={s.id} 
                    onClick={() => handleAppointManager(s.id)}
                    className="w-full text-left p-3 hover:bg-indigo-50 rounded-xl border border-slate-100 flex items-center space-x-3 transition-colors group"
                  >
                    <img src={`https://picsum.photos/seed/${s.id}/40`} className="w-10 h-10 rounded-lg" />
                    <div className="flex-1">
                      <p className="text-sm font-bold text-slate-900">{s.name}</p>
                      <p className="text-[10px] text-slate-400">{s.role.replace('_', ' ')} • {branches.find(b => b.id === s.branchId)?.name || 'HQ'}</p>
                    </div>
                    <i className="fa-solid fa-crown text-slate-200 group-hover:text-amber-500 transition-colors"></i>
                  </button>
                ))}
             </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Expansion: New Branch</h3>
                <p className="text-xs text-slate-400">Register a new physical location</p>
              </div>
              <button onClick={() => setShowAddModal(false)} className="w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-400 transition-colors">
                <i className="fa-solid fa-xmark text-xl"></i>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Location Name</label>
                <input 
                  autoFocus
                  type="text" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none font-medium" 
                  required 
                  placeholder="e.g. Zen Gardens Wellness"
                  value={newBranch.name} 
                  onChange={e => setNewBranch({...newBranch, name: e.target.value})} 
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Full Address</label>
                <input 
                  type="text" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none font-medium" 
                  required 
                  placeholder="Street, City, Zip"
                  value={newBranch.location} 
                  onChange={e => setNewBranch({...newBranch, location: e.target.value})} 
                />
              </div>
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Appoint Initial Manager (Optional)</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-sm"
                    value={newBranch.managerId}
                    onChange={e => setNewBranch({...newBranch, managerId: e.target.value})}
                  >
                    <option value="">Vacant (Appoint later)</option>
                    {staff.filter(s => s.role !== UserRole.SUPER_ADMIN).map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.role.replace('_', ' ')})</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Branch Type</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-sm"
                    value={newBranch.type}
                    onChange={e => setNewBranch({...newBranch, type: e.target.value as any})}
                  >
                    <option value="SERVICE">Service Only</option>
                    <option value="TRAINING">Training Only</option>
                    <option value="BOTH">Service & Training</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Support Phone</label>
                  <input 
                    type="tel" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none font-medium" 
                    placeholder="+1 (555) 000-0000"
                    value={newBranch.phone} 
                    onChange={e => setNewBranch({...newBranch, phone: e.target.value})} 
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Service Categories</label>
                <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  {allCategories.map(cat => (
                    <label key={cat} className="flex items-center space-x-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        checked={newBranch.serviceCategories?.includes(cat)}
                        onChange={(e) => {
                          const current = newBranch.serviceCategories || [];
                          if (e.target.checked) {
                            setNewBranch({ ...newBranch, serviceCategories: [...current, cat] });
                          } else {
                            setNewBranch({ ...newBranch, serviceCategories: current.filter(c => c !== cat) });
                          }
                        }}
                      />
                      <span className="text-xs font-medium text-slate-700">{cat}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="pt-4">
                <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-4 rounded-xl hover:bg-indigo-700 shadow-xl shadow-indigo-500/30 transition-all active:scale-95">
                  Establish Branch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BranchesView;
