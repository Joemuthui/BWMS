
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Service, Product, Customer, Staff, Invoice, SaleItem, Appointment, BookingStatus, Promotion, StaffAssignment, CheckInSession } from '../types';

interface POSViewProps {
  branchId: string;
  tenantId: string;
  services: Service[];
  products: Product[];
  customers: Customer[];
  onAddCustomer: (customer: Customer) => void;
  staff: Staff[];
  onCheckout: (invoice: Invoice) => void;
  appointments: Appointment[];
  checkInSessions: CheckInSession[];
  globalPromotions: Promotion[];
  autoSelectCustomerId?: string | null;
}

const POSView: React.FC<POSViewProps> = ({ branchId, tenantId, services, products, customers, onAddCustomer, staff, onCheckout, appointments, checkInSessions, globalPromotions, autoSelectCustomerId }) => {
  const [basket, setBasket] = useState<SaleItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [filter, setFilter] = useState<'all' | 'services' | 'products'>('all');
  const [search, setSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [pointsToRedeem, setPointsToRedeem] = useState(0);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState<Promotion | null>(null);
  const [assigningIdx, setAssigningIdx] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'M-Pesa' | 'Card'>('Cash');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'idle' | 'pushing' | 'waiting' | 'success'>('idle');
  const [useWallet, setUseWallet] = useState(false);
  const [usePoints, setUsePoints] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastInvoice, setLastInvoice] = useState<Invoice | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowCustomerDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Prefer CheckInSessions for active billing as they handle multiple services
  const activeBillables = useMemo(() => {
    const list: Array<{id: string, customerId: string, items: any[], type: 'session' | 'appointment'}> = [];
    
    // Add sessions (Walk-ins or merged check-ins)
    checkInSessions.forEach(session => {
      list.push({
        id: session.id,
        customerId: session.customerId,
        items: session.items.map(it => {
          const srv = services.find(s => s.id === it.serviceId);
          return {
            ...srv,
            type: 'service',
            staffAssignments: it.staffAssignments
          };
        }),
        type: 'session'
      });
    });

    // Add standalone appointments that aren't already in a session
    appointments.filter(a => (a.status === BookingStatus.CHECKED_IN || a.status === BookingStatus.IN_SERVICE) && !checkInSessions.some(s => s.customerId === a.customerId))
    .forEach(appt => {
      const srv = services.find(s => s.id === appt.serviceId);
      list.push({
        id: appt.id,
        customerId: appt.customerId,
        items: [{
          ...srv,
          type: 'service',
          staffAssignments: appt.staffAssignments
        }],
        type: 'appointment'
      });
    });

    return list;
  }, [checkInSessions, appointments, services]);

  const importBillable = (billable: any) => {
    const customer = customers.find(c => c.id === billable.customerId);
    if (customer) setSelectedCustomer(customer);
    
    const newItems = billable.items
      .filter((it: any) => it.id) // Filter out items where service wasn't found
      .map((it: any) => ({
        id: it.id,
        type: it.type || 'service',
        name: it.name,
        price: it.price || 0,
        quantity: 1,
        staffAssignments: it.staffAssignments || []
      }));
    
    setBasket(newItems);
  };

  // Auto-import effect when navigating from Front Desk
  useEffect(() => {
    if (autoSelectCustomerId) {
      const billable = activeBillables.find(b => b.customerId === autoSelectCustomerId);
      if (billable) {
        importBillable(billable);
      }
    }
  }, [autoSelectCustomerId, activeBillables]);

  // Pricing engine
  const getBestPromoForItem = (item: any, manualPromo?: Promotion | null, customer?: Customer | null, currentBranchId?: string) => {
    if (manualPromo) {
      const isMatch = (manualPromo.targetType === 'ALL') || 
                      (manualPromo.targetType === 'CATEGORY' && item.category === manualPromo.targetId) ||
                      (manualPromo.targetType === 'PRODUCT' && item.type === 'product' && item.id === manualPromo.targetId) ||
                      (manualPromo.targetType === 'SERVICE' && item.type === 'service' && item.id === manualPromo.targetId);
      if (isMatch) return manualPromo;
    }
    const activePromos = globalPromotions.filter(p => p.isActive && (!p.branchId || p.branchId === currentBranchId));
    if (customer && customer.dob) {
      if (new Date(customer.dob).getMonth() === new Date().getMonth()) {
        const birthdayPromo = activePromos.find(p => p.targetType === 'BIRTHDAY' && !p.code);
        if (birthdayPromo) return birthdayPromo;
      }
    }
    if (customer) {
      const personalPromo = activePromos.find(p => !p.code && p.targetType === 'CUSTOMER' && p.targetId === customer.id);
      if (personalPromo) return personalPromo;
      const segmentPromo = activePromos.find(p => !p.code && p.targetType === 'SEGMENT' && customer.tags.includes(p.targetId || ''));
      if (segmentPromo) return segmentPromo;
    }
    const autoPromos = activePromos.filter(p => !p.code);
    const applicable = autoPromos.filter(p => {
      if (p.targetType === 'ALL') return true;
      if (p.targetType === 'CATEGORY' && item.category === p.targetId) return true;
      if (p.targetType === 'PRODUCT' && item.type === 'product' && item.id === p.targetId) return true;
      if (p.targetType === 'SERVICE' && item.type === 'service' && item.id === p.targetId) return true;
      return false;
    });
    return applicable.length === 0 ? null : applicable.sort((a, b) => b.discountValue - a.discountValue)[0];
  };

  const calculateItemPrice = (item: any, promo: Promotion | null) => {
    if (!promo) return item.price;
    if (promo.discountType === 'FIXED') return Math.max(0, item.price - promo.discountValue);
    return item.price * (1 - promo.discountValue / 100);
  };

  const basketItemsWithPricing = useMemo(() => {
    return basket.map(item => {
      const bestPromo = getBestPromoForItem(item, appliedPromoCode, selectedCustomer, branchId);
      const discountedPrice = calculateItemPrice(item, bestPromo);
      return {
        ...item,
        originalPrice: item.originalPrice || item.price,
        price: discountedPrice,
        appliedPromoId: bestPromo?.id
      };
    });
  }, [basket, appliedPromoCode, globalPromotions, selectedCustomer, branchId]);

  const filteredItems = useMemo(() => {
    let list: any[] = [];
    if (filter === 'all' || filter === 'services') list = [...list, ...services.map(s => ({ ...s, type: 'service' }))];
    if (filter === 'all' || filter === 'products') list = [...list, ...products.map(p => ({ ...p, type: 'product' }))];
    return list.filter(item => item.name.toLowerCase().includes(search.toLowerCase()));
  }, [filter, search, services, products]);

  const filteredCustomers = useMemo(() => {
    if (!customerSearch) return customers.slice(0, 5);
    return customers.filter(c => c.name.toLowerCase().includes(customerSearch.toLowerCase()) || c.phone.includes(customerSearch)).slice(0, 8);
  }, [customers, customerSearch]);

  const activeDeposit = useMemo(() => {
    if (!selectedCustomer) return 0;
    const linkedAppt = appointments.find(a => a.customerId === selectedCustomer.id && a.status !== BookingStatus.COMPLETED);
    return linkedAppt?.deposit || 0;
  }, [selectedCustomer, appointments]);

  const subtotal = basketItemsWithPricing.reduce((acc, curr) => acc + curr.price * curr.quantity, 0);
  const totalSavings = basketItemsWithPricing.reduce((acc, curr) => acc + ((curr.originalPrice || 0) - curr.price) * curr.quantity, 0);
  const tax = subtotal * 0.08;
  const initialTotal = subtotal + tax - activeDeposit;
  const maxPointsPossible = selectedCustomer ? Math.floor(selectedCustomer.loyaltyPoints / 10) : 0;
  const pointsRedemptionValue = (selectedCustomer && usePoints) ? Math.min(maxPointsPossible, Math.floor(initialTotal)) : 0;
  const totalAfterPoints = Math.max(0, initialTotal - pointsRedemptionValue);
  const walletToApply = (selectedCustomer && useWallet) ? Math.min(selectedCustomer.walletBalance, totalAfterPoints) : 0;
  const finalTotal = Math.max(0, totalAfterPoints - walletToApply);

  const projectedConsumables = useMemo(() => {
    const usage: Record<string, {name: string, quantity: number}> = {};
    basket.forEach(item => {
      if (item.type === 'service') {
        const srv = services.find(s => s.id === item.id);
        if (srv?.consumables) {
          srv.consumables.forEach(c => {
            const p = products.find(prod => prod.id === c.productId);
            if (p) {
              if (!usage[c.productId]) usage[c.productId] = { name: p.name, quantity: 0 };
              usage[c.productId].quantity += (c.quantity * item.quantity);
            }
          });
        }
      }
    });
    return Object.entries(usage);
  }, [basket, services, products]);

  const addToBasket = (item: any, customAssignments?: StaffAssignment[]) => {
    const existingIdx = basket.findIndex(b => b.id === item.id && b.type === item.type);
    if (existingIdx > -1) {
      const newBasket = [...basket];
      newBasket[existingIdx].quantity += 1;
      setBasket(newBasket);
    } else {
      let initialAssignments: StaffAssignment[] = customAssignments || [];
      if (!customAssignments && item.type === 'service') {
        const qualified = staff.find(s => s.specialties.includes(item.category));
        if (qualified) initialAssignments = [{ staffId: qualified.id, splitPercentage: 100 }];
      }

      setBasket([...basket, {
        id: item.id,
        type: item.type,
        name: item.name,
        price: item.price,
        quantity: 1,
        staffAssignments: initialAssignments
      }]);
    }
  };

  const handleCheckoutClick = () => {
    if (basket.length === 0) return;

    if (paymentMethod === 'M-Pesa') {
      if (!mpesaPhone || mpesaPhone.length < 10) {
        alert('Please enter a valid M-Pesa phone number');
        return;
      }
      initiateRealMpesaPush();
      return;
    }

    executeFinalCheckout();
  };

  const initiateRealMpesaPush = async () => {
    setIsProcessingPayment(true);
    setPaymentStep('pushing');
    
    try {
      const response = await fetch('/api/payments/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          branchId,
          amount: finalTotal,
          paymentMethod: 'M-Pesa',
          phone: mpesaPhone,
          type: 'POS_CHECKOUT'
        })
      });

      const result = await response.json();

      if (!response.ok) throw new Error(result.error || 'Failed to initiate payment');

      if (result.success) {
        setPaymentStep('waiting');
        
        // In a real app, we'd poll the status or wait for webhook
        // For the demo, we simulate the wait and then success
        setTimeout(() => {
          setPaymentStep('success');
          
          setTimeout(() => {
            executeFinalCheckout();
            setIsProcessingPayment(false);
            setPaymentStep('idle');
          }, 1500);
        }, 4000);
      }
    } catch (err: any) {
      alert(`M-Pesa Error: ${err.message}`);
      setIsProcessingPayment(false);
      setPaymentStep('idle');
    }
  };

  const executeFinalCheckout = () => {
    const session = checkInSessions.find(s => s.customerId === selectedCustomer?.id);
    
    const invoice: Invoice = {
      id: `inv-${Date.now()}`,
      tenantId,
      customerId: selectedCustomer?.id || 'guest',
      branchId,
      items: basketItemsWithPricing,
      subtotal,
      discount: totalSavings,
      tax,
      total: finalTotal,
      paymentMethod: (walletToApply > 0 || pointsRedemptionValue > 0) ? `Split (${paymentMethod})` : paymentMethod,
      createdAt: new Date().toISOString(),
      checkInTime: session?.createdAt,
      checkOutTime: new Date().toISOString(),
      depositApplied: activeDeposit,
      walletApplied: walletToApply,
      pointsApplied: pointsRedemptionValue,
      promoCode: appliedPromoCode?.code,
      paymentStatus: 'completed'
    };
    
    onCheckout(invoice);
    setLastInvoice(invoice);
    setShowReceipt(true);
    
    setBasket([]);
    setSelectedCustomer(null);
    setPointsToRedeem(0);
    setAppliedPromoCode(null);
    setCustomerSearch('');
    setMpesaPhone('');
    setPaymentMethod('Cash');
    setUseWallet(false);
    setUsePoints(false);
  };

  const toggleStaffAssignment = (itemIdx: number, staffId: string) => {
    const newBasket = [...basket];
    const item = newBasket[itemIdx];
    const currentAssignments = item.staffAssignments || [];
    const existingIdx = currentAssignments.findIndex(a => a.staffId === staffId);

    if (existingIdx > -1) item.staffAssignments = currentAssignments.filter(a => a.staffId !== staffId);
    else item.staffAssignments = [...currentAssignments, { staffId, splitPercentage: 0 }];

    if (item.staffAssignments.length > 0) {
      const split = 100 / item.staffAssignments.length;
      item.staffAssignments = item.staffAssignments.map(a => ({ ...a, splitPercentage: split }));
    }
    setBasket(newBasket);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full min-h-[700px]">
      <div className="lg:col-span-1 flex flex-col space-y-4">
        <h3 className="font-bold text-slate-900 flex items-center space-x-2 px-1">
          <i className="fa-solid fa-person-walking-arrow-right text-indigo-600"></i>
          <span>Active Visits</span>
        </h3>
        <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
          {activeBillables.length > 0 ? activeBillables.map(bill => {
             const cust = customers.find(c => c.id === bill.customerId);
             return (
               <button 
                key={bill.id} 
                onClick={() => importBillable(bill)}
                className={`w-full p-3 rounded-2xl border transition-all shadow-sm group text-left ${selectedCustomer?.id === bill.customerId ? 'border-indigo-600 bg-indigo-50/30' : 'bg-white border-slate-200 hover:border-indigo-500'}`}
               >
                  <div className="flex justify-between items-start mb-1">
                    <p className="font-bold text-slate-900 text-sm group-hover:text-indigo-600 truncate">{cust?.name}</p>
                    <span className={`text-[8px] font-bold px-1 rounded uppercase ${bill.type === 'session' ? 'bg-indigo-50 text-indigo-600' : 'bg-sky-50 text-sky-600'}`}>
                      {bill.type === 'session' ? 'Multi-Service' : 'Active'}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase truncate">
                    {bill.items.length} service{bill.items.length !== 1 ? 's' : ''} in visit
                  </p>
                  <div className="mt-2 flex -space-x-1.5 overflow-hidden">
                    {bill.items.flatMap(it => it.staffAssignments || []).map((as: any, idx) => (
                      <img key={`${as.staffId}-${idx}`} className="inline-block h-5 w-5 rounded-full ring-2 ring-white" src={`https://picsum.photos/seed/${as.staffId}/20`} title={staff.find(s => s.id === as.staffId)?.name} />
                    ))}
                  </div>
               </button>
             );
          }) : (
            <div className="p-8 text-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl">
               <p className="text-[10px] text-slate-400 font-bold uppercase">No visits ready for billing</p>
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-2 space-y-4 flex flex-col h-full">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-2">
            <div className="relative flex-1">
              <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input type="text" placeholder="Search catalog..." className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className="flex bg-slate-100 p-1 rounded-xl">
               <button onClick={() => setFilter('all')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${filter === 'all' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>All</button>
               <button onClick={() => setFilter('services')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${filter === 'services' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Services</button>
               <button onClick={() => setFilter('products')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${filter === 'products' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Products</button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-2 gap-4 pb-4 custom-scrollbar">
          {filteredItems.map(item => (
            <button key={`${item.id}-${item.type}`} onClick={() => addToBasket(item)} className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-indigo-500 transition-all text-left flex flex-col group h-32 relative overflow-hidden">
              {getBestPromoForItem(item, appliedPromoCode, selectedCustomer, branchId) && <div className="absolute top-2 right-2 px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[8px] font-bold rounded uppercase tracking-widest z-10 border border-emerald-200">Promo</div>}
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${item.type === 'service' ? 'bg-indigo-50 text-indigo-600' : 'bg-emerald-50 text-emerald-600'}`}>
                 <i className={`fa-solid ${item.type === 'service' ? 'fa-spa' : 'fa-bottle-droplet'}`}></i>
              </div>
              <h4 className="font-bold text-slate-900 leading-tight mb-1 truncate w-full">{item.name}</h4>
              <p className="text-sm text-indigo-600 font-bold mt-auto">${item.price}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-lg flex flex-col sticky top-24 max-h-[calc(100vh-120px)] overflow-hidden">
        <div className="p-4 border-b border-slate-100 space-y-4">
          <h3 className="font-bold text-slate-900 flex items-center space-x-2">
            <i className="fa-solid fa-basket-shopping text-indigo-600"></i>
            <span>Summary</span>
          </h3>
          <div className="relative" ref={dropdownRef}>
            <input type="text" className="w-full pl-4 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium" placeholder={selectedCustomer ? selectedCustomer.name : "Select client..."} value={customerSearch} onChange={e => { setCustomerSearch(e.target.value); setShowCustomerDropdown(true); }} onFocus={() => setShowCustomerDropdown(true)} />
            {showCustomerDropdown && (
              <div className="absolute w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl z-20 overflow-hidden">
                  {filteredCustomers.map(c => (
                    <button key={c.id} onClick={() => { setSelectedCustomer(c); setCustomerSearch(''); setShowCustomerDropdown(false); }} className="w-full text-left px-4 py-3 hover:bg-indigo-50 border-b border-slate-50 flex items-center justify-between group transition-colors">
                        <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-lg bg-white border border-slate-100 flex items-center justify-center text-slate-400 font-bold">{c.name.charAt(0)}</div>
                            <span className="text-sm font-bold text-slate-700">{c.name}</span>
                        </div>
                    </button>
                  ))}
                  {customerSearch.length > 2 && (
                    <button 
                      onClick={() => {
                        const newCust: Customer = {
                          id: `c-${Date.now()}`,
                          tenantId: tenantId,
                          name: customerSearch,
                          phone: '',
                          email: '',
                          dob: '',
                          visits: 0,
                          totalSpent: 0,
                          tags: ['New'],
                          walletBalance: 0,
                          loyaltyPoints: 0
                        };
                        onAddCustomer(newCust);
                        setSelectedCustomer(newCust);
                        setCustomerSearch('');
                        setShowCustomerDropdown(false);
                      }}
                      className="w-full text-left px-4 py-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold text-xs flex items-center space-x-2"
                    >
                      <i className="fa-solid fa-user-plus"></i>
                      <span>Register "{customerSearch}" as new client</span>
                    </button>
                  )}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
          {basketItemsWithPricing.map((item, idx) => (
            <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{item.name}</p>
                  <p className={`text-[10px] font-bold ${item.appliedPromoId ? 'text-emerald-700' : 'text-slate-500'}`}>${item.price.toFixed(2)} × {item.quantity}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <p className="text-sm font-bold text-slate-900">${(item.price * item.quantity).toFixed(2)}</p>
                  <button onClick={() => setBasket(basket.filter((_, i) => i !== idx))} className="text-slate-300 hover:text-rose-500"><i className="fa-solid fa-circle-xmark"></i></button>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200/50 space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {item.staffAssignments?.map(a => (
                    <div key={a.staffId} className="flex items-center bg-white px-2 py-1 rounded-lg border border-slate-100 text-[9px] font-bold text-slate-600">
                        <img src={`https://picsum.photos/seed/${a.staffId}/20`} className="w-3 h-3 rounded-full mr-1" />
                        {staff.find(st => st.id === a.staffId)?.name} ({a.splitPercentage}%)
                    </div>
                  ))}
                  <button onClick={() => setAssigningIdx(idx)} className="text-[9px] font-bold text-indigo-600 hover:underline uppercase">+ Adjust Team</button>
                </div>
                
                {item.type === 'service' && (
                  <div className="relative">
                    <i className="fa-solid fa-pen-to-square absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400"></i>
                    <input 
                      type="text" 
                      placeholder="Technical details (e.g. French with glitters)" 
                      className="w-full pl-7 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[10px] outline-none focus:ring-1 focus:ring-indigo-500"
                      value={item.technicalDetails || ''}
                      onChange={e => {
                        const newBasket = [...basket];
                        newBasket[idx].technicalDetails = e.target.value;
                        setBasket(newBasket);
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          ))}

          {projectedConsumables.length > 0 && (
            <div className="mt-4 p-4 bg-amber-50/50 rounded-2xl border border-amber-100/50 space-y-2">
               <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest flex items-center">
                  <i className="fa-solid fa-flask-vial mr-1.5"></i>
                  Resource Usage Estimate
               </p>
               <div className="space-y-1">
                  {projectedConsumables.map(([id, data]: any) => (
                    <div key={id} className="flex justify-between items-center text-[10px]">
                       <span className="text-slate-600 truncate mr-2">{data.name}</span>
                       <span className="font-bold text-amber-700">{data.quantity.toFixed(3)} Units</span>
                    </div>
                  ))}
               </div>
            </div>
          )}

          {basket.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-slate-300 space-y-2 italic text-xs py-10">
               <i className="fa-solid fa-cart-shopping text-3xl opacity-10"></i>
               <p>Basket is empty</p>
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 space-y-4">
          {selectedCustomer && (selectedCustomer.walletBalance > 0 || selectedCustomer.loyaltyPoints >= 10) && (
            <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-2">
              <p className="text-[9px] font-black text-indigo-600 uppercase tracking-widest">Loyalty & Wallet</p>
              <div className="space-y-2">
                {selectedCustomer.loyaltyPoints >= 10 && (
                  <button 
                    onClick={() => setUsePoints(!usePoints)}
                    className={`w-full flex items-center justify-between p-2 rounded-lg border transition-all ${usePoints ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-600'}`}
                  >
                    <div className="flex items-center space-x-2">
                      <i className="fa-solid fa-star text-[10px]"></i>
                      <span className="text-[10px] font-bold">Redeem Points ({selectedCustomer.loyaltyPoints})</span>
                    </div>
                    <span className="text-[10px] font-black">-${pointsRedemptionValue.toFixed(2)}</span>
                  </button>
                )}
                {selectedCustomer.walletBalance > 0 && (
                  <button 
                    onClick={() => setUseWallet(!useWallet)}
                    className={`w-full flex items-center justify-between p-2 rounded-lg border transition-all ${useWallet ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-600'}`}
                  >
                    <div className="flex items-center space-x-2">
                      <i className="fa-solid fa-wallet text-[10px]"></i>
                      <span className="text-[10px] font-bold">Use Wallet Balance (${selectedCustomer.walletBalance})</span>
                    </div>
                    <span className="text-[10px] font-black">-${walletToApply.toFixed(2)}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Payment Method</p>
            <div className="grid grid-cols-3 gap-2">
              <button 
                onClick={() => setPaymentMethod('Cash')}
                className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all ${paymentMethod === 'Cash' ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-white border-slate-200 text-slate-500 hover:border-indigo-300'}`}
              >
                <i className="fa-solid fa-money-bill-1 text-sm mb-1"></i>
                <span className="text-[9px] font-bold">Cash</span>
              </button>
              <button 
                onClick={() => setPaymentMethod('M-Pesa')}
                className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all ${paymentMethod === 'M-Pesa' ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' : 'bg-white border-slate-200 text-slate-500 hover:border-emerald-300'}`}
              >
                <i className="fa-solid fa-mobile-screen-button text-sm mb-1"></i>
                <span className="text-[9px] font-bold">M-Pesa</span>
              </button>
              <button 
                onClick={() => setPaymentMethod('Card')}
                className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all ${paymentMethod === 'Card' ? 'bg-sky-600 border-sky-600 text-white shadow-md' : 'bg-white border-slate-200 text-slate-500 hover:border-sky-300'}`}
              >
                <i className="fa-solid fa-credit-card text-sm mb-1"></i>
                <span className="text-[9px] font-bold">Card</span>
              </button>
            </div>

            {paymentMethod === 'M-Pesa' && (
              <div className="animate-in slide-in-from-top-2 duration-200">
                <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest ml-1">M-Pesa Phone Number</label>
                <div className="relative mt-1">
                  <i className="fa-solid fa-phone absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[10px]"></i>
                  <input 
                    type="tel" 
                    placeholder="07xx xxx xxx" 
                    className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:ring-1 focus:ring-emerald-500"
                    value={mpesaPhone}
                    onChange={e => setMpesaPhone(e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-500"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between text-xs text-emerald-600 font-bold"><span>Discount</span><span>-${totalSavings.toFixed(2)}</span></div>
            <div className="flex justify-between text-xs text-slate-500"><span>Tax (8%)</span><span>${tax.toFixed(2)}</span></div>
            {activeDeposit > 0 && <div className="flex justify-between text-xs text-indigo-600 font-bold"><span>Deposit Applied</span><span>-${activeDeposit.toFixed(2)}</span></div>}
            <div className="flex justify-between text-lg font-bold text-slate-900 pt-2 border-t border-slate-200"><span>Total Due</span><span>${finalTotal.toFixed(2)}</span></div>
          </div>
          <button disabled={basket.length === 0} onClick={handleCheckoutClick} className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition-all ${basket.length > 0 ? 'bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98]' : 'bg-slate-300'}`}>
            {paymentMethod === 'M-Pesa' ? 'Initiate STK Push' : 'Checkout'}
          </button>
        </div>
      </div>
      
      {/* M-Pesa Processing Modal */}
      {isProcessingPayment && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-sm overflow-hidden p-8 text-center space-y-6 animate-in zoom-in duration-300">
            <div className="relative w-24 h-24 mx-auto">
              {paymentStep === 'pushing' && (
                <div className="absolute inset-0 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin"></div>
              )}
              {paymentStep === 'waiting' && (
                <div className="absolute inset-0 border-4 border-emerald-600 rounded-full animate-pulse"></div>
              )}
              {paymentStep === 'success' && (
                <div className="absolute inset-0 bg-emerald-600 rounded-full flex items-center justify-center text-white text-4xl animate-in zoom-in">
                  <i className="fa-solid fa-check"></i>
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center">
                <i className={`fa-solid ${paymentStep === 'pushing' ? 'fa-cloud-arrow-up' : paymentStep === 'waiting' ? 'fa-mobile-screen' : 'fa-check'} text-3xl text-emerald-600 ${paymentStep === 'success' ? 'text-white' : ''}`}></i>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-black text-slate-900">
                {paymentStep === 'pushing' && 'Initiating Payment...'}
                {paymentStep === 'waiting' && 'Waiting for PIN'}
                {paymentStep === 'success' && 'Payment Received!'}
              </h3>
              <p className="text-sm text-slate-500 font-medium">
                {paymentStep === 'pushing' && `Sending STK Push to ${mpesaPhone}`}
                {paymentStep === 'waiting' && 'Please check your phone and enter your M-Pesa PIN to authorize the transaction.'}
                {paymentStep === 'success' && 'Transaction confirmed successfully. Finalizing your order...'}
              </p>
            </div>

            {paymentStep === 'waiting' && (
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="flex justify-between items-center text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
                  <span>Amount</span>
                  <span>Phone</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-lg font-black text-slate-900">${finalTotal.toFixed(2)}</span>
                  <span className="text-sm font-bold text-emerald-600">{mpesaPhone}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Receipt Modal */}
      {showReceipt && lastInvoice && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[110] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-4xl p-8 animate-in zoom-in duration-300">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-black text-slate-900">Transaction Complete</h3>
              <button 
                onClick={() => setShowReceipt(false)}
                className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-all flex items-center justify-center"
              >
                <i className="fa-solid fa-xmark text-xl"></i>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Client Copy */}
              <div className="bg-slate-50 p-8 rounded-[32px] border border-slate-200 relative overflow-hidden">
                <div className="absolute top-0 right-0 px-4 py-1 bg-indigo-600 text-white text-[8px] font-black uppercase tracking-widest rounded-bl-xl">Client Copy</div>
                <div className="text-center mb-6">
                  <div className="w-12 h-12 bg-indigo-600 text-white rounded-xl flex items-center justify-center text-xl font-bold mx-auto mb-2">B</div>
                  <h4 className="font-black text-slate-900 uppercase tracking-tight">BWMS Pro Receipt</h4>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Downtown Wellness Spa</p>
                </div>
                
                <div className="space-y-4">
                  <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase">
                    <span>Invoice: {lastInvoice.id}</span>
                    <span>{new Date(lastInvoice.createdAt).toLocaleDateString()}</span>
                  </div>
                  
                  <div className="border-t border-b border-dashed border-slate-300 py-4 space-y-2">
                    {lastInvoice.items.map((item, i) => (
                      <div key={i} className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{item.name} x{item.quantity}</span>
                        <span className="font-bold text-slate-900">${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs"><span>Subtotal</span><span>${lastInvoice.subtotal.toFixed(2)}</span></div>
                    {lastInvoice.discount > 0 && <div className="flex justify-between text-xs text-emerald-600"><span>Discount</span><span>-${lastInvoice.discount.toFixed(2)}</span></div>}
                    <div className="flex justify-between text-xs"><span>Tax</span><span>${lastInvoice.tax.toFixed(2)}</span></div>
                    {lastInvoice.depositApplied! > 0 && <div className="flex justify-between text-xs text-indigo-600"><span>Deposit</span><span>-${lastInvoice.depositApplied?.toFixed(2)}</span></div>}
                    {lastInvoice.pointsApplied! > 0 && <div className="flex justify-between text-xs text-indigo-600"><span>Points</span><span>-${lastInvoice.pointsApplied?.toFixed(2)}</span></div>}
                    {lastInvoice.walletApplied! > 0 && <div className="flex justify-between text-xs text-indigo-600"><span>Wallet</span><span>-${lastInvoice.walletApplied?.toFixed(2)}</span></div>}
                    <div className="flex justify-between text-lg font-black text-slate-900 pt-2 border-t border-slate-300">
                      <span>Total Paid</span>
                      <span>${lastInvoice.total.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="pt-4 text-center">
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Payment Method</p>
                    <p className="text-xs font-black text-indigo-600 uppercase tracking-widest">{lastInvoice.paymentMethod}</p>
                  </div>
                </div>
              </div>

              {/* Business Copy */}
              <div className="bg-white p-8 rounded-[32px] border-2 border-slate-900 relative overflow-hidden">
                <div className="absolute top-0 right-0 px-4 py-1 bg-slate-900 text-white text-[8px] font-black uppercase tracking-widest rounded-bl-xl">Business Copy</div>
                <div className="mb-6">
                  <h4 className="font-black text-slate-900 uppercase tracking-tight text-lg">Internal Audit Log</h4>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Transaction Record</p>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">Customer</p>
                      <p className="text-xs font-bold text-slate-900">{customers.find(c => c.id === lastInvoice.customerId)?.name || 'Guest'}</p>
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase">Terminal</p>
                      <p className="text-xs font-bold text-slate-900">POS-01 (Downtown)</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase mb-2">Staff Allocations</p>
                    <div className="space-y-2">
                      {lastInvoice.items.flatMap(item => item.staffAssignments || []).map((as, i) => (
                        <div key={i} className="flex items-center justify-between text-[10px] bg-slate-50 p-2 rounded-lg">
                          <span className="font-bold text-slate-700">{staff.find(s => s.id === as.staffId)?.name}</span>
                          <span className="text-indigo-600 font-black">{as.splitPercentage}% Split</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-black text-slate-900 uppercase">Gross Revenue</span>
                      <span className="text-xl font-black text-slate-900">${(lastInvoice.total + (lastInvoice.walletApplied || 0) + (lastInvoice.pointsApplied || 0)).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Settlement ({lastInvoice.paymentMethod})</span>
                      <span className="text-sm font-bold text-slate-600">${lastInvoice.total.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="h-16 border-2 border-dashed border-slate-200 rounded-xl flex items-center justify-center">
                    <p className="text-[8px] font-black text-slate-300 uppercase tracking-[0.3em]">Signature Line</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-center space-x-4">
              <button className="px-8 py-4 bg-slate-900 text-white font-black rounded-2xl hover:bg-black transition-all flex items-center space-x-2 uppercase tracking-widest text-xs">
                <i className="fa-solid fa-print"></i>
                <span>Print Both Copies</span>
              </button>
              <button onClick={() => setShowReceipt(false)} className="px-8 py-4 bg-indigo-600 text-white font-black rounded-2xl hover:bg-indigo-700 transition-all uppercase tracking-widest text-xs">
                New Transaction
              </button>
            </div>
          </div>
        </div>
      )}
      {assigningIdx !== null && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
           <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in duration-200">
             <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-black text-slate-900 text-sm uppercase">Service Allocation</h3>
                <button onClick={() => setAssigningIdx(null)}><i className="fa-solid fa-xmark text-slate-400"></i></button>
             </div>
             <div className="p-6 space-y-2 max-h-96 overflow-y-auto custom-scrollbar">
                {staff.map(s => {
                  const isAssigned = basket[assigningIdx].staffAssignments?.some(a => a.staffId === s.id);
                  return (
                    <button key={s.id} onClick={() => toggleStaffAssignment(assigningIdx, s.id)} className={`w-full p-3 rounded-2xl border flex items-center justify-between transition-all ${isAssigned ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-sm' : 'border-slate-100 hover:bg-slate-50 text-slate-600'}`}>
                        <div className="flex items-center space-x-3">
                            <img src={`https://picsum.photos/seed/${s.id}/40`} className="w-10 h-10 rounded-xl" />
                            <span className="text-sm font-bold">{s.name}</span>
                        </div>
                        {isAssigned && <i className="fa-solid fa-circle-check text-indigo-600"></i>}
                    </button>
                  );
                })}
             </div>
             <div className="p-4 border-t border-slate-50">
               <button onClick={() => setAssigningIdx(null)} className="w-full py-4 bg-indigo-600 text-white font-black rounded-2xl active:scale-95 transition-all shadow-xl shadow-indigo-500/20">Apply Changes</button>
             </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default POSView;
