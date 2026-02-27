
import React, { useState, useMemo } from 'react';
import { Customer } from '../types';

interface CustomerCRMProps {
  customers: Customer[];
  onAddCustomer: (customer: Customer) => void;
}

const CustomerCRM: React.FC<CustomerCRMProps> = ({ customers, onAddCustomer }) => {
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('all');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCust, setNewCust] = useState<Partial<Customer>>({
    name: '',
    email: '',
    phone: '',
    dob: '',
    tags: [],
    walletBalance: 0,
    loyaltyPoints: 0,
    visits: 0,
    totalSpent: 0
  });

  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      const matchesSearch = 
        c.name.toLowerCase().includes(search.toLowerCase()) || 
        c.email.toLowerCase().includes(search.toLowerCase()) ||
        c.phone.includes(search);
      const matchesTag = tagFilter === 'all' || c.tags.includes(tagFilter);
      return matchesSearch && matchesTag;
    });
  }, [customers, search, tagFilter]);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    customers.forEach(c => c.tags.forEach(t => tags.add(t)));
    return Array.from(tags);
  }, [customers]);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const customer: Customer = {
      ...newCust,
      id: `c-${Date.now()}`,
      tags: ['New'],
    } as Customer;
    onAddCustomer(customer);
    setShowAddModal(false);
    setNewCust({ name: '', email: '', phone: '', dob: '', tags: [], walletBalance: 0, loyaltyPoints: 0, visits: 0, totalSpent: 0 });
  };

  const isBirthdayMonth = (dob?: string) => {
    if (!dob) return false;
    return new Date(dob).getMonth() === new Date().getMonth();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
             <i className="fa-solid fa-users text-indigo-600"></i>
             <span>Customer Intelligence CRM</span>
          </h1>
          <p className="text-slate-500">Managing {customers.length} client relationships and special occasions</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-black shadow-lg transition-all flex items-center space-x-2"
        >
           <i className="fa-solid fa-user-plus"></i>
           <span>Register New Client</span>
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Side: Directory */}
        <div className="flex-1 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input 
                type="text" 
                placeholder="Search by name, email, or phone..." 
                className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <select 
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium"
              value={tagFilter}
              onChange={e => setTagFilter(e.target.value)}
            >
              <option value="all">All segments</option>
              {allTags.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCustomers.map(c => {
              const bday = isBirthdayMonth(c.dob);
              return (
                <div 
                  key={c.id} 
                  onClick={() => setSelectedCustomer(c)}
                  className={`bg-white p-4 rounded-2xl border transition-all cursor-pointer group relative overflow-hidden ${
                    selectedCustomer?.id === c.id ? 'border-indigo-600 ring-4 ring-indigo-50' : 'border-slate-200 hover:border-indigo-300 shadow-sm'
                  }`}
                >
                  {bday && (
                    <div className="absolute top-0 right-0 px-2 py-0.5 bg-rose-500 text-white text-[8px] font-bold uppercase tracking-widest rounded-bl-lg">
                      Birthday Month 🎂
                    </div>
                  )}
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 font-bold border border-slate-200 group-hover:bg-indigo-50 group-hover:text-indigo-600 group-hover:border-indigo-100 transition-colors">
                      {c.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-slate-900 truncate">{c.name}</h4>
                      <div className="flex items-center space-x-2 mt-0.5">
                        <span className="text-[10px] font-bold text-emerald-600 uppercase">${c.totalSpent.toLocaleString()} spent</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">{c.visits} visits</span>
                      </div>
                    </div>
                    <i className="fa-solid fa-chevron-right text-slate-200 group-hover:text-indigo-600 transition-colors"></i>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Profile Details */}
        <div className="lg:w-96">
          {selectedCustomer ? (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-in fade-in slide-in-from-right-4 sticky top-24">
              <div className="h-32 bg-slate-900 flex items-center justify-center relative">
                 <div className="absolute top-4 right-4 flex flex-wrap justify-end gap-1">
                    {selectedCustomer.tags.map(t => (
                      <span key={t} className="px-2 py-0.5 bg-white/20 backdrop-blur-md text-white text-[9px] font-bold rounded uppercase border border-white/10">
                        {t}
                      </span>
                    ))}
                    {isBirthdayMonth(selectedCustomer.dob) && (
                      <span className="px-2 py-0.5 bg-rose-500 text-white text-[9px] font-bold rounded uppercase border border-white/10 flex items-center">
                        <i className="fa-solid fa-cake-candles mr-1 text-[8px]"></i> Special
                      </span>
                    )}
                 </div>
                 <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center text-slate-900 text-3xl font-bold shadow-2xl">
                    {selectedCustomer.name.charAt(0)}
                 </div>
              </div>
              
              <div className="p-6 pt-4">
                <div className="text-center mb-6">
                  <h3 className="text-xl font-bold text-slate-900">{selectedCustomer.name}</h3>
                  <p className="text-xs text-slate-500 mt-1">{selectedCustomer.email}</p>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Wallet Credit</p>
                    <p className="text-xl font-bold text-indigo-600">${selectedCustomer.walletBalance.toFixed(2)}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Royalty Points</p>
                    <div className="flex items-center space-x-2">
                       <p className="text-xl font-bold text-amber-600">{selectedCustomer.loyaltyPoints}</p>
                       <i className="fa-solid fa-award text-amber-400"></i>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">Client Data</p>
                  <div className="flex items-center space-x-3 group">
                    <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-100 group-hover:bg-indigo-50 transition-colors">
                       <i className="fa-solid fa-cake-candles text-xs text-rose-500"></i>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Birth Anniversary</p>
                      <p className="text-sm font-semibold text-slate-700">{selectedCustomer.dob ? new Date(selectedCustomer.dob).toLocaleDateString(undefined, {year: 'numeric', month: 'long', day: 'numeric'}) : 'Not recorded'}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3 group cursor-pointer">
                    <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-100 group-hover:bg-indigo-50 transition-colors">
                       <i className="fa-solid fa-phone text-xs"></i>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Primary Phone</p>
                      <p className="text-sm font-semibold text-slate-700">{selectedCustomer.phone}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-8 grid grid-cols-2 gap-3">
                   <button className="py-3 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-black transition-all flex items-center justify-center space-x-2 shadow-lg shadow-slate-900/10">
                      <i className="fa-solid fa-calendar-plus"></i>
                      <span>Book New</span>
                   </button>
                   <button className="py-3 bg-slate-100 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-200 transition-all border border-slate-200">
                      Edit Profile
                   </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-[600px] border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center text-slate-400 space-y-4 text-center p-8 sticky top-24">
               <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-2">
                  <i className="fa-solid fa-address-book text-4xl opacity-20"></i>
               </div>
               <p className="text-sm font-medium">Select a customer to access their 360° profile, including birthday status and tier standing.</p>
            </div>
          )}
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-200">
             <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div>
                   <h3 className="font-bold text-slate-900">New Client Onboarding</h3>
                   <p className="text-xs text-slate-400">Capture identity data for personalized incentives</p>
                </div>
                <button onClick={() => setShowAddModal(false)}><i className="fa-solid fa-xmark text-slate-400"></i></button>
             </div>
             <form className="p-8 space-y-4" onSubmit={handleRegister}>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Full Name</label>
                    <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" required onChange={e => setNewCust({...newCust, name: e.target.value})} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Date of Birth</label>
                    <input type="date" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" required onChange={e => setNewCust({...newCust, dob: e.target.value})} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Email Address</label>
                    <input type="email" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" required onChange={e => setNewCust({...newCust, email: e.target.value})} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Phone Number</label>
                    <input type="tel" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold" required onChange={e => setNewCust({...newCust, phone: e.target.value})} />
                  </div>
                </div>

                <div className="pt-6">
                   <button type="submit" className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl shadow-xl shadow-indigo-500/20 hover:bg-indigo-700 transition-all">
                      Finalize Registration
                   </button>
                </div>
             </form>
           </div>
        </div>
      )}
    </div>
  );
};

export default CustomerCRM;
