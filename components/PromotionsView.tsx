
import React, { useState, useMemo, useEffect } from 'react';
import { Promotion, Product, Service, Customer, Branch } from '../types';

interface PromotionsViewProps {
  promotions: Promotion[];
  products: Product[];
  services: Service[];
  customers: Customer[];
  branches: Branch[];
  onUpdate: (updated: Promotion) => void;
  onAdd: (newP: Promotion) => void;
}

const PromotionsView: React.FC<PromotionsViewProps> = ({ promotions, products, services, customers, branches, onUpdate, onAdd }) => {
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  
  const initialPromoState: Partial<Promotion> = {
    name: '',
    description: '',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    targetType: 'ALL',
    branchId: undefined,
    isActive: true,
    startDate: new Date().toISOString(),
    endDate: new Date(Date.now() + 86400000 * 30).toISOString()
  };

  const [formPromo, setFormPromo] = useState<Partial<Promotion>>(initialPromoState);

  const handleOpenAdd = () => {
    setModalMode('add');
    setFormPromo(initialPromoState);
    setShowModal(true);
  };

  const handleOpenEdit = (promo: Promotion) => {
    setModalMode('edit');
    setFormPromo(promo);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (modalMode === 'add') {
      onAdd({
        ...formPromo,
        id: `prm-${Date.now()}`,
      } as Promotion);
    } else {
      onUpdate(formPromo as Promotion);
    }
    setShowModal(false);
  };

  const categories = useMemo(() => {
    const cats = new Set<string>();
    services.forEach(s => cats.add(s.category));
    products.forEach(p => cats.add(p.category));
    return Array.from(cats);
  }, [services, products]);

  const customerSegments = useMemo(() => {
    const segments = new Set<string>();
    customers.forEach(c => c.tags.forEach(t => segments.add(t)));
    return Array.from(segments);
  }, [customers]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
             <i className="fa-solid fa-tags text-indigo-600"></i>
             <span>Global Discount Engine</span>
          </h1>
          <p className="text-slate-500">Configure multi-branch incentives, birthday rewards, and specific client perks</p>
        </div>
        <button 
          onClick={handleOpenAdd}
          className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-black shadow-lg transition-all flex items-center space-x-2"
        >
          <i className="fa-solid fa-plus"></i>
          <span>Create New Offer</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {promotions.map(p => (
          <div key={p.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col group hover:border-indigo-500 transition-all">
            <div className={`h-2 ${p.isActive ? 'bg-indigo-600' : 'bg-slate-300'}`}></div>
            <div className="p-6 flex-1 flex flex-col">
               <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-slate-900">{p.name}</h3>
                    <div className="flex items-center space-x-2 mt-1">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{p.code ? `CODE: ${p.code}` : 'AUTO-APPLIED'}</p>
                      <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase ${p.branchId ? 'bg-amber-50 text-amber-600 border border-amber-100' : 'bg-indigo-50 text-indigo-600 border border-indigo-100'}`}>
                        {p.branchId ? branches.find(b => b.id === p.branchId)?.name : 'GLOBAL'}
                      </span>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button 
                      onClick={() => handleOpenEdit(p)}
                      className="w-8 h-8 rounded-lg bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all flex items-center justify-center border border-slate-100"
                      title="Edit Promotion"
                    >
                      <i className="fa-solid fa-pen-to-square text-xs"></i>
                    </button>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${p.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-300'}`}>
                      <i className={`fa-solid ${p.targetType === 'CUSTOMER' ? 'fa-user-tag' : p.targetType === 'BIRTHDAY' ? 'fa-cake-candles' : 'fa-ticket'} text-xs`}></i>
                    </div>
                  </div>
               </div>
               
               <p className="text-xs text-slate-500 line-clamp-2 mb-6">{p.description}</p>
               
               <div className="bg-slate-50 rounded-2xl p-4 mb-6 border border-slate-100">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Discount Value</span>
                    <span className="text-sm font-bold text-indigo-600">
                      {p.discountType === 'PERCENTAGE' ? `${p.discountValue}% Off` : `$${p.discountValue} Off`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Target</span>
                    <span className="text-[10px] font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200 uppercase tracking-tighter truncate max-w-[150px]">
                      {p.targetType === 'ALL' ? 'Everything' : 
                       p.targetType === 'CUSTOMER' ? `Client: ${customers.find(c => c.id === p.targetId)?.name || 'Unknown'}` :
                       p.targetType === 'BIRTHDAY' ? 'Birthday Month' :
                       `${p.targetType}: ${p.targetId}`}
                    </span>
                  </div>
               </div>

               <div className="mt-auto pt-4 border-t border-slate-50 flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[8px] font-bold text-slate-400 uppercase">Expires</span>
                    <span className="text-[10px] font-bold text-slate-600">{new Date(p.endDate).toLocaleDateString()}</span>
                  </div>
                  <button 
                    onClick={() => onUpdate({ ...p, isActive: !p.isActive })}
                    className={`px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${
                      p.isActive ? 'bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-100' : 'bg-indigo-600 text-white'
                    }`}
                  >
                    {p.isActive ? 'Deactivate' : 'Activate'}
                  </button>
               </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-200">
             <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div>
                   <h3 className="font-bold text-slate-900">{modalMode === 'add' ? 'Configure Promotion' : 'Update Promotion'}</h3>
                   <p className="text-xs text-slate-400 font-medium">
                     {modalMode === 'add' ? 'Define parameters for global reach or client-specific perks' : `Modifying settings for ${formPromo.name}`}
                   </p>
                </div>
                <button onClick={() => setShowModal(false)}><i className="fa-solid fa-xmark text-slate-400"></i></button>
             </div>
             <form className="p-8 space-y-4" onSubmit={handleSubmit}>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Promotion Name</label>
                    <input 
                      type="text" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium" 
                      required 
                      value={formPromo.name}
                      onChange={e => setFormPromo({...formPromo, name: e.target.value})} 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Promo Code (Optional)</label>
                    <input 
                      type="text" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-indigo-600 uppercase" 
                      placeholder="e.g. SUMMER24"
                      value={formPromo.code || ''}
                      onChange={e => setFormPromo({...formPromo, code: e.target.value.toUpperCase()})} 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Branch Applicability</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium" 
                      value={formPromo.branchId || ''}
                      onChange={e => setFormPromo({...formPromo, branchId: e.target.value || undefined})}
                    >
                       <option value="">Global (All Branches)</option>
                       {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Discount Type</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium" 
                      value={formPromo.discountType}
                      onChange={e => setFormPromo({...formPromo, discountType: e.target.value as any})}
                    >
                       <option value="PERCENTAGE">Percentage (%)</option>
                       <option value="FIXED">Fixed Amount ($)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Description</label>
                  <textarea 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm h-16" 
                    placeholder="Display details for staff..." 
                    value={formPromo.description}
                    onChange={e => setFormPromo({...formPromo, description: e.target.value})} 
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Value</label>
                    <input 
                      type="number" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold" 
                      value={formPromo.discountValue}
                      onChange={e => setFormPromo({...formPromo, discountValue: parseFloat(e.target.value)})} 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Targeting Context</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium" 
                      value={formPromo.targetType}
                      onChange={e => setFormPromo({...formPromo, targetType: e.target.value as any, targetId: ''})}
                    >
                       <option value="ALL">Entire Store (Automatic)</option>
                       <option value="CATEGORY">By Category</option>
                       <option value="PRODUCT">Specific Product</option>
                       <option value="SERVICE">Specific Service</option>
                       <option value="CUSTOMER">Specific Individual Client</option>
                       <option value="SEGMENT">Customer Segment (Tag)</option>
                       <option value="BIRTHDAY">Birthday Special</option>
                    </select>
                  </div>
                </div>

                {['CATEGORY', 'PRODUCT', 'SERVICE', 'CUSTOMER', 'SEGMENT'].includes(formPromo.targetType || '') && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Target Selection</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium" 
                      value={formPromo.targetId || ''}
                      onChange={e => setFormPromo({...formPromo, targetId: e.target.value})}
                    >
                       <option value="">Select Target...</option>
                       {formPromo.targetType === 'CATEGORY' && categories.map(c => <option key={c} value={c}>{c}</option>)}
                       {formPromo.targetType === 'PRODUCT' && products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                       {formPromo.targetType === 'SERVICE' && services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                       {formPromo.targetType === 'CUSTOMER' && customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>)}
                       {formPromo.targetType === 'SEGMENT' && customerSegments.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Start Date</label>
                    <input 
                      type="date" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" 
                      value={formPromo.startDate?.split('T')[0]}
                      onChange={e => setFormPromo({...formPromo, startDate: new Date(e.target.value).toISOString()})} 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">End Date</label>
                    <input 
                      type="date" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" 
                      value={formPromo.endDate?.split('T')[0]}
                      onChange={e => setFormPromo({...formPromo, endDate: new Date(e.target.value).toISOString()})} 
                    />
                  </div>
                </div>

                <div className="pt-4">
                   <button type="submit" className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl shadow-xl shadow-indigo-500/20 hover:bg-indigo-700 transition-all">
                      {modalMode === 'add' ? 'Deploy Promotion' : 'Save Changes'}
                   </button>
                </div>
             </form>
           </div>
        </div>
      )}
    </div>
  );
};

export default PromotionsView;
