
import React, { useState, useMemo } from 'react';
import { Service, Appointment, Staff, BookingStatus, Product } from '../types';

interface ServicesViewProps {
  services: Service[];
  onUpdateService: (updatedService: Service) => void;
  onAddService: (newService: Service) => void;
  onUpdateStaff: (updatedStaff: Staff) => void;
  appointments: Appointment[];
  staff: Staff[];
  products: Product[];
  branches: any[];
}

const ServicesView: React.FC<ServicesViewProps> = ({ services, onUpdateService, onAddService, onUpdateStaff, appointments, staff, products, branches }) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(services[0]?.id || null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showConsumableForm, setShowConsumableForm] = useState(false);
  const [showBranchOverrides, setShowBranchOverrides] = useState(false);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategory, setCustomCategory] = useState('');

  // New Service Form State
  const [newServiceConsumables, setNewServiceConsumables] = useState<{ productId: string; quantity: number }[]>([]);
  const [newServiceStaffIds, setNewServiceStaffIds] = useState<string[]>([]);
  const [modalProductSearch, setModalProductSearch] = useState('');
  const [modalStaffSearch, setModalStaffSearch] = useState('');
  const [modalSelectedProductId, setModalSelectedProductId] = useState('');
  const [modalProductQty, setModalProductQty] = useState('');

  const categories = useMemo(() => {
    const cats = new Set<string>(['All']);
    services.forEach(s => cats.add(s.category));
    return Array.from(cats);
  }, [services]);

  const filteredServices = useMemo(() => {
    return services.filter(s => {
      const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || s.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [services, search, selectedCategory]);

  const selectedService = useMemo(() => 
    services.find(s => s.id === selectedServiceId), 
  [services, selectedServiceId]);

  const getServiceMetrics = (id: string) => {
    const count = appointments.filter(a => a.serviceId === id && a.status === BookingStatus.COMPLETED).length;
    const service = services.find(sv => sv.id === id);
    const qualifiedStaff = staff.filter(s => {
      return service ? s.specialties.includes(service.category) : false;
    });
    
    // Calculate total material cost using costPrice if available, else retail price
    let materialCost = 0;
    if (service?.consumables) {
      service.consumables.forEach(c => {
        const product = products.find(p => p.id === c.productId);
        const unitCost = product?.costPrice || product?.price || 0;
        materialCost += unitCost * c.quantity;
      });
    }

    return { completedCount: count, staffCount: qualifiedStaff.length, staffList: qualifiedStaff, materialCost };
  };

  const handleAddConsumable = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedService) return;
    const formData = new FormData(e.currentTarget);
    const productId = formData.get('productId') as string;
    const quantity = parseFloat(formData.get('quantity') as string);

    const updatedConsumables = [...(selectedService.consumables || [])];
    const existingIdx = updatedConsumables.findIndex(c => c.productId === productId);
    if (existingIdx > -1) {
      updatedConsumables[existingIdx].quantity = quantity; // Update to new amount
    } else {
      updatedConsumables.push({ productId, quantity });
    }

    onUpdateService({ ...selectedService, consumables: updatedConsumables });
    setShowConsumableForm(false);
  };

  const removeConsumable = (productId: string) => {
    if (!selectedService) return;
    onUpdateService({
      ...selectedService,
      consumables: (selectedService.consumables || []).filter(c => c.productId !== productId)
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
             <i className="fa-solid fa-hand-sparkles text-indigo-600"></i>
             <span>Global Service Catalog</span>
          </h1>
          <p className="text-slate-500 font-medium">Link physical products to services for automated inventory deduction</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-black shadow-lg shadow-slate-900/10 transition-all flex items-center space-x-2"
        >
          <i className="fa-solid fa-plus"></i>
          <span>Create New Service</span>
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Side: Catalog Browser */}
        <div className="flex-1 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="relative">
              <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input 
                type="text" 
                placeholder="Search treatments..." 
                className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                    selectedCategory === cat 
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' 
                      : 'bg-white border-slate-200 text-slate-400 hover:border-indigo-300 hover:text-indigo-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredServices.map(s => {
              const { completedCount } = getServiceMetrics(s.id);
              const isActive = selectedServiceId === s.id;
              return (
                <div 
                  key={s.id} 
                  onClick={() => setSelectedServiceId(s.id)}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer group flex flex-col justify-between ${
                    isActive ? 'border-indigo-600 ring-4 ring-indigo-50 bg-white shadow-sm' : 'bg-white border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${isActive ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600'}`}>
                      <i className={`fa-solid ${s.category === 'Spa' ? 'fa-spa' : s.category === 'Barber' ? 'fa-scissors' : s.category === 'Nails' ? 'fa-hand-sparkles' : 'fa-wand-magic-sparkles'}`}></i>
                    </div>
                    {s.consumables && s.consumables.length > 0 && (
                      <span className="text-[9px] font-bold px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100 uppercase tracking-tighter flex items-center space-x-1">
                         <i className="fa-solid fa-vial text-[7px]"></i>
                         <span>Linked Resources</span>
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 leading-tight">{s.name}</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{s.duration} MIN • {s.category}</p>
                  </div>
                  <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
                    <p className="text-sm font-bold text-indigo-600">${s.price}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">{completedCount} Historical Sessions</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Service Metrics & Consumables */}
        <div className="lg:w-96">
          {selectedService ? (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden sticky top-24 animate-in fade-in slide-in-from-right-4">
              <div className="p-8 space-y-8 max-h-[calc(100vh-120px)] overflow-y-auto custom-scrollbar">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{selectedService.category} Architecture</span>
                    <i className="fa-solid fa-chart-pie text-slate-300"></i>
                  </div>
                  <h2 className="text-2xl font-black text-slate-900 leading-tight">{selectedService.name}</h2>
                </div>

                <div className="space-y-4">
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">Treatment Economics</p>
                   
                   <div className="bg-slate-900 rounded-2xl p-6 text-white space-y-4 shadow-xl">
                      <div className="flex justify-between items-center">
                         <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">MSRP Gross</p>
                            <span className="text-2xl font-black">${selectedService.price}</span>
                         </div>
                         <div className="text-right">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Profit Share</p>
                            <span className="text-sm font-bold text-indigo-400">{(selectedService.commissionRate * 100).toFixed(0)}% Payout</span>
                         </div>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-white/10">
                         <div className="flex justify-between items-center text-xs">
                            <span className="text-slate-400">Staff Payout</span>
                            <span className="font-bold text-rose-400">-${(selectedService.price * selectedService.commissionRate).toFixed(2)}</span>
                         </div>
                         <div className="flex justify-between items-center text-xs">
                            <span className="text-slate-400">Material Cost (Deducted)</span>
                            <span className="font-bold text-amber-400">-${getServiceMetrics(selectedService.id).materialCost.toFixed(2)}</span>
                         </div>
                         <div className="flex justify-between items-center text-lg font-black border-t border-white/10 pt-3">
                            <span>Visit Contribution</span>
                            <span className="text-emerald-400">${(selectedService.price * (1 - selectedService.commissionRate) - getServiceMetrics(selectedService.id).materialCost).toFixed(2)}</span>
                         </div>
                      </div>
                   </div>
                </div>

                {/* Material Linkage Section */}
                <div className="space-y-4">
                   <div className="flex items-center justify-between">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Inventory Linked Per Visit</p>
                      <button 
                        onClick={() => setShowConsumableForm(!showConsumableForm)}
                        className="text-[10px] font-black bg-indigo-50 text-indigo-600 px-3 py-1 rounded-lg border border-indigo-100 hover:bg-indigo-100 transition-all flex items-center space-x-1 uppercase"
                      >
                        <i className={`fa-solid ${showConsumableForm ? 'fa-minus' : 'fa-plus'}`}></i>
                        <span>{showConsumableForm ? 'Cancel' : 'Link SKU'}</span>
                      </button>
                   </div>

                   {showConsumableForm && (
                     <form onSubmit={handleAddConsumable} className="p-4 bg-indigo-50/30 rounded-2xl border border-indigo-100 animate-in slide-in-from-top-2 space-y-3">
                        <div className="space-y-1">
                           <label className="text-[9px] font-bold text-indigo-600 uppercase ml-1">Select Product</label>
                           <select name="productId" className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none font-medium" required>
                              <option value="">Choose item...</option>
                              {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                           </select>
                        </div>
                        <div className="flex items-end space-x-2">
                           <div className="flex-1 space-y-1">
                              <label className="text-[9px] font-bold text-indigo-600 uppercase ml-1">Consumption Amt</label>
                              <input name="quantity" type="number" step="0.001" className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none font-bold" placeholder="e.g. 0.05 units" required />
                           </div>
                           <button type="submit" className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-500/20 active:scale-95 transition-all">Link</button>
                        </div>
                     </form>
                   )}

                   <div className="space-y-2">
                      {selectedService.consumables && selectedService.consumables.length > 0 ? (
                        selectedService.consumables.map(c => {
                          const p = products.find(prod => prod.id === c.productId);
                          const unitCost = p?.costPrice || p?.price || 0;
                          return (
                            <div key={c.productId} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl group hover:border-indigo-200 transition-all">
                               <div className="flex items-center space-x-3">
                                  <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-sm shadow-inner">
                                     <i className="fa-solid fa-vial"></i>
                                  </div>
                                  <div>
                                     <p className="text-xs font-black text-slate-900">{p?.name || 'Unknown SKU'}</p>
                                     <p className="text-[10px] text-indigo-600 font-bold uppercase">{c.quantity} Units Used <span className="text-slate-300 font-normal">(${(unitCost * c.quantity).toFixed(2)} cost)</span></p>
                                  </div>
                               </div>
                               <button onClick={() => removeConsumable(c.productId)} className="w-8 h-8 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-all">
                                  <i className="fa-solid fa-trash-can text-xs"></i>
                               </button>
                            </div>
                          );
                        })
                      ) : (
                        <div className="text-center py-10 border-2 border-dashed border-slate-100 rounded-3xl">
                           <i className="fa-solid fa-boxes-stacked text-slate-100 text-3xl mb-2"></i>
                           <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">No Materials Linked</p>
                        </div>
                      )}
                   </div>
                </div>

                <div className="pt-6 border-t border-slate-100 grid grid-cols-2 gap-4">
                   <button 
                    onClick={() => setShowBranchOverrides(true)}
                    className="py-3 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-black transition-all shadow-lg shadow-slate-900/10"
                   >
                      Branch Pricing
                   </button>
                   <button className="py-3 bg-slate-50 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-100 border border-slate-200 transition-all">
                      Clone Config
                   </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-[600px] border-2 border-dashed border-slate-200 rounded-[40px] flex flex-col items-center justify-center text-slate-400 space-y-4 text-center p-8 sticky top-24">
               <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-2">
                  <i className="fa-solid fa-boxes-packing text-4xl opacity-20"></i>
               </div>
               <p className="text-sm font-medium">Select a treatment from the catalog to architect its unit economics and link professional back-bar supplies.</p>
            </div>
          )}
        </div>
      </div>

      {showBranchOverrides && selectedService && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden animate-in zoom-in duration-200 flex flex-col">
            <div className="p-6 md:p-8 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-black text-slate-900 text-xl">Branch Overrides</h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">{selectedService.name}</p>
              </div>
              <button onClick={() => setShowBranchOverrides(false)} className="w-10 h-10 rounded-2xl hover:bg-rose-50 hover:text-rose-600 transition-all text-slate-400 flex items-center justify-center"><i className="fa-solid fa-xmark text-xl"></i></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
              <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100">
                <p className="text-xs text-indigo-700 font-medium">
                  <i className="fa-solid fa-circle-info mr-2"></i>
                  Set specific prices and commission rates for different branches. If no override is set, the master price (${selectedService.price}) will be used.
                </p>
              </div>

              <div className="space-y-4">
                {branches.map(branch => {
                  const config = selectedService.branchConfigs?.find(c => c.branchId === branch.id);
                  const hasOverride = !!config;

                  return (
                    <div key={branch.id} className={`p-6 rounded-3xl border-2 transition-all ${hasOverride ? 'border-indigo-600 bg-indigo-50/30' : 'border-slate-100 bg-white'}`}>
                      <div className="flex justify-between items-center mb-4">
                        <div>
                          <h4 className="font-bold text-slate-900">{branch.name}</h4>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{branch.location}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className={`text-[10px] font-black px-2 py-1 rounded-lg uppercase ${hasOverride ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                            {hasOverride ? 'Custom Price' : 'Master Price'}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Price ($)</label>
                          <input 
                            type="number" 
                            step="0.01"
                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder={selectedService.price.toString()}
                            value={config?.price || ''}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              const updatedConfigs = [...(selectedService.branchConfigs || [])];
                              const idx = updatedConfigs.findIndex(c => c.branchId === branch.id);
                              
                              if (idx > -1) {
                                updatedConfigs[idx] = { ...updatedConfigs[idx], price: val || selectedService.price };
                              } else {
                                updatedConfigs.push({
                                  id: `bc-${Date.now()}`,
                                  tenantId: selectedService.tenantId,
                                  branchId: branch.id,
                                  serviceId: selectedService.id,
                                  price: val || selectedService.price,
                                  commissionRate: selectedService.commissionRate,
                                  isEnabled: true
                                });
                              }
                              onUpdateService({ ...selectedService, branchConfigs: updatedConfigs });
                            }}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">Commission (%)</label>
                          <input 
                            type="number" 
                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder={(selectedService.commissionRate * 100).toString()}
                            value={config ? (config.commissionRate * 100) : ''}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) / 100;
                              const updatedConfigs = [...(selectedService.branchConfigs || [])];
                              const idx = updatedConfigs.findIndex(c => c.branchId === branch.id);
                              
                              if (idx > -1) {
                                updatedConfigs[idx] = { ...updatedConfigs[idx], commissionRate: isNaN(val) ? selectedService.commissionRate : val };
                              } else {
                                updatedConfigs.push({
                                  id: `bc-${Date.now()}`,
                                  tenantId: selectedService.tenantId,
                                  branchId: branch.id,
                                  serviceId: selectedService.id,
                                  price: selectedService.price,
                                  commissionRate: isNaN(val) ? selectedService.commissionRate : val,
                                  isEnabled: true
                                });
                              }
                              onUpdateService({ ...selectedService, branchConfigs: updatedConfigs });
                            }}
                          />
                        </div>
                      </div>
                      
                      {hasOverride && (
                        <button 
                          onClick={() => {
                            const updatedConfigs = (selectedService.branchConfigs || []).filter(c => c.branchId !== branch.id);
                            onUpdateService({ ...selectedService, branchConfigs: updatedConfigs });
                          }}
                          className="mt-4 text-[10px] font-bold text-rose-500 hover:text-rose-700 transition-colors uppercase tracking-widest"
                        >
                          Reset to Master Price
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-200">
              <button 
                onClick={() => setShowBranchOverrides(false)}
                className="w-full py-4 bg-indigo-600 text-white font-black rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-500/30 transition-all active:scale-95 uppercase tracking-widest text-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
           <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden animate-in zoom-in duration-200 flex flex-col">
             <div className="p-6 md:p-8 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
                <div>
                   <h3 className="font-black text-slate-900 text-xl">Service Engineering</h3>
                   <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Defining Global Master Data</p>
                </div>
                <button onClick={() => setShowAddModal(false)} className="w-10 h-10 rounded-2xl hover:bg-rose-50 hover:text-rose-600 transition-all text-slate-400 flex items-center justify-center"><i className="fa-solid fa-xmark text-xl"></i></button>
             </div>
             
             <div className="flex-1 overflow-y-auto custom-scrollbar">
               <form className="p-6 md:p-8 space-y-8" onSubmit={(e) => {
                 e.preventDefault();
                 const formData = new FormData(e.currentTarget);
                 const finalCategory = isCustomCategory ? customCategory : formData.get('category') as string;
                 
                 if (!finalCategory) {
                   alert("Please select or enter a category");
                   return;
                 }

                 onAddService({
                  id: `s-${Date.now()}`,
                  name: formData.get('name') as string,
                  category: finalCategory,
                  duration: parseInt(formData.get('duration') as string),
                  price: parseFloat(formData.get('price') as string),
                  commissionRate: parseFloat(formData.get('commission') as string)/100,
                  consumables: newServiceConsumables,
                  tenantId: ''
                  });

                 // Update staff specialties
                 newServiceStaffIds.forEach(staffId => {
                   const staffMember = staff.find(s => s.id === staffId);
                   if (staffMember && !staffMember.specialties.includes(finalCategory)) {
                     onUpdateStaff({
                       ...staffMember,
                       specialties: [...staffMember.specialties, finalCategory]
                     });
                   }
                 });

                 setShowAddModal(false);
                 setIsCustomCategory(false);
                 setCustomCategory('');
                 setNewServiceConsumables([]);
                 setNewServiceStaffIds([]);
                 setModalProductSearch('');
                 setModalStaffSearch('');
                 setModalSelectedProductId('');
                 setModalProductQty('');
               }}>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
                    {/* Left Column: Basic Info */}
                    <div className="space-y-6">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Service Display Name</label>
                        <input name="name" type="text" className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 focus:border-indigo-600 outline-none font-bold text-slate-900 transition-all" required placeholder="e.g. Deep Sea Mineral Wrap" />
                      </div>
                      
                      <div className="grid grid-cols-1 gap-6">
                        <div className="space-y-1">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Skill Category</label>
                          {!isCustomCategory ? (
                            <div className="relative">
                              <select 
                                name="category" 
                                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 focus:border-indigo-600 outline-none font-bold text-slate-900 transition-all appearance-none" 
                                required
                                onChange={(e) => {
                                  if (e.target.value === 'NEW_CATEGORY') {
                                    setIsCustomCategory(true);
                                  }
                                }}
                              >
                                <option value="">Select category...</option>
                                {categories.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                                <option value="NEW_CATEGORY">+ Add New Category...</option>
                              </select>
                              <i className="fa-solid fa-chevron-down absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"></i>
                            </div>
                          ) : (
                            <div className="relative">
                              <input 
                                type="text" 
                                className="w-full bg-indigo-50 border-2 border-indigo-200 rounded-2xl px-5 py-4 focus:border-indigo-600 outline-none font-bold text-indigo-900 transition-all" 
                                placeholder="Enter new category..." 
                                autoFocus
                                value={customCategory}
                                onChange={(e) => setCustomCategory(e.target.value)}
                              />
                              <button 
                                type="button"
                                onClick={() => setIsCustomCategory(false)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-indigo-400 hover:text-indigo-600"
                              >
                                <i className="fa-solid fa-rotate-left"></i>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Duration (Min)</label>
                          <input name="duration" type="number" className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 focus:border-indigo-600 outline-none font-black text-slate-900 transition-all" defaultValue="60" required />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Comm. Rate (%)</label>
                          <input name="commission" type="number" className="w-full bg-indigo-50/50 border-2 border-indigo-100 rounded-2xl px-5 py-4 focus:border-indigo-600 outline-none font-black text-indigo-700 transition-all" defaultValue="20" required />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">MSRP Price ($)</label>
                        <input name="price" type="number" step="0.01" className="w-full bg-emerald-50/50 border-2 border-emerald-100 rounded-2xl px-5 py-4 focus:border-emerald-600 outline-none font-black text-emerald-700 transition-all" required placeholder="0.00" />
                      </div>
                    </div>

                    {/* Right Column: Inventory & Staff */}
                    <div className="space-y-8">
                      <div className="space-y-3">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2 flex justify-between items-center">
                          <span>Required Inventory</span>
                          <span className="text-indigo-600">{newServiceConsumables.length} Linked</span>
                        </p>
                        
                        <div className="space-y-2">
                          <div className="relative">
                            <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-[10px]"></i>
                            <input 
                              type="text" 
                              placeholder="Search products..." 
                              className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[10px] outline-none focus:ring-1 focus:ring-indigo-500"
                              value={modalProductSearch}
                              onChange={e => setModalProductSearch(e.target.value)}
                            />
                          </div>
                          <div className="flex gap-2">
                            <select 
                              className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none font-medium"
                              value={modalSelectedProductId}
                              onChange={e => setModalSelectedProductId(e.target.value)}
                            >
                              <option value="">Link Product...</option>
                              {products
                                .filter(p => p.name.toLowerCase().includes(modalProductSearch.toLowerCase()) || p.sku.toLowerCase().includes(modalProductSearch.toLowerCase()))
                                .map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                            </select>
                            <input 
                              type="number" 
                              step="0.001" 
                              placeholder="Qty" 
                              className="w-16 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none font-bold"
                              value={modalProductQty}
                              onChange={e => setModalProductQty(e.target.value)}
                            />
                            <button 
                              type="button"
                              onClick={() => {
                                const qty = parseFloat(modalProductQty);
                                if (modalSelectedProductId && qty > 0) {
                                  setNewServiceConsumables(prev => [...prev, { productId: modalSelectedProductId, quantity: qty }]);
                                  setModalProductQty('');
                                  setModalSelectedProductId('');
                                }
                              }}
                              className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-black transition-all"
                            >
                              Add
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto pr-1 custom-scrollbar">
                          {newServiceConsumables.map((c, idx) => (
                            <span key={idx} className="px-2 py-1 bg-indigo-50 text-indigo-700 text-[9px] font-bold rounded-lg flex items-center gap-1 border border-indigo-100">
                              {products.find(p => p.id === c.productId)?.name}: {c.quantity}
                              <button type="button" onClick={() => setNewServiceConsumables(prev => prev.filter((_, i) => i !== idx))} className="text-rose-500 hover:text-rose-700">
                                <i className="fa-solid fa-xmark"></i>
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2 flex justify-between items-center">
                          <span>Assign Experts</span>
                          <span className="text-indigo-600">{newServiceStaffIds.length} Selected</span>
                        </p>
                        
                        <div className="relative">
                          <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-[10px]"></i>
                          <input 
                            type="text" 
                            placeholder="Search staff..." 
                            className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[10px] outline-none focus:ring-1 focus:ring-indigo-500"
                            value={modalStaffSearch}
                            onChange={e => setModalStaffSearch(e.target.value)}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                          {staff
                            .filter(s => s.name.toLowerCase().includes(modalStaffSearch.toLowerCase()))
                            .map(s => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                setNewServiceStaffIds(prev => 
                                  prev.includes(s.id) ? prev.filter(id => id !== s.id) : [...prev, s.id]
                                );
                              }}
                              className={`p-2.5 rounded-xl border text-[10px] font-bold transition-all text-left flex items-center justify-between ${
                                newServiceStaffIds.includes(s.id) 
                                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' 
                                  : 'bg-white border-slate-200 text-slate-500 hover:border-indigo-300'
                              }`}
                            >
                              <span className="truncate">{s.name}</span>
                              {newServiceStaffIds.includes(s.id) && <i className="fa-solid fa-check"></i>}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-8 border-t border-slate-100">
                     <button type="submit" className="w-full py-5 bg-indigo-600 text-white font-black rounded-[24px] hover:bg-indigo-700 shadow-xl shadow-indigo-500/30 transition-all active:scale-95 uppercase tracking-widest text-sm">
                        Deploy Treatment SKU
                     </button>
                  </div>
               </form>
             </div>
           </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default ServicesView;
