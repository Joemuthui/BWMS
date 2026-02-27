
import React, { useState, useMemo, useEffect } from 'react';
import { Customer, Staff, Service, CheckInSession, BookingStatus, Appointment, StaffAssignment, CheckInItem } from '../types';
import { QRCodeSVG } from 'qrcode.react';

interface FrontDeskViewProps {
  branchId: string;
  customers: Customer[];
  onAddCustomer: (customer: Customer) => void;
  services: Service[];
  staff: Staff[];
  checkInSessions: CheckInSession[];
  onUpdateSessions: (sessions: CheckInSession[]) => void;
  appointments: Appointment[];
  onUpdateAppointments: (appts: Appointment[]) => void;
  onNavigateToCheckout: (customerId: string) => void;
  tenantId: string;
}

const FrontDeskView: React.FC<FrontDeskViewProps> = ({
  branchId,
  customers,
  onAddCustomer,
  services,
  staff,
  checkInSessions,
  onUpdateSessions,
  appointments,
  onUpdateAppointments,
  onNavigateToCheckout,
  tenantId
}) => {
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [showAddTaskModal, setShowAddTaskModal] = useState<string | null>(null); // session ID
  const [confirmingCheckIn, setConfirmingCheckIn] = useState<Appointment | null>(null);
  const [walkInStep, setWalkInStep] = useState<'customer' | 'services'>('customer');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [wizardServiceSearch, setWizardServiceSearch] = useState('');
  const [selectedItems, setSelectedItems] = useState<CheckInItem[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Floor Management States
  const [floorViewMode, setFloorViewMode] = useState<'grid' | 'list'>('grid');
  const [floorSearch, setFloorSearch] = useState('');
  const [showQRModal, setShowQRModal] = useState<CheckInSession | null>(null);

  // Tick current time for real-time busy checks
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const filteredCustomers = useMemo(() => {
    return customers.filter(c => 
      c.name.toLowerCase().includes(customerSearch.toLowerCase()) || 
      c.phone.includes(customerSearch)
    ).slice(0, 5);
  }, [customers, customerSearch]);

  const activeArrivals = useMemo(() => {
    return appointments.filter(a => a.status === BookingStatus.CONFIRMED);
  }, [appointments]);

  const busyStaffIds = useMemo(() => {
    const busy = new Set<string>();
    const now = currentTime.getTime();
    checkInSessions.forEach(session => {
      session.items.forEach(item => {
        if (item.startTime && item.endTime) {
          const start = new Date(item.startTime).getTime();
          const end = new Date(item.endTime).getTime();
          if (now >= start && now <= end) {
            item.staffAssignments.forEach(as => busy.add(as.staffId));
          }
        }
      });
    });
    appointments.forEach(a => {
      if (a.status === BookingStatus.CONFIRMED || a.status === BookingStatus.IN_SERVICE) {
        const srv = services.find(s => s.id === a.serviceId);
        const start = new Date(a.startTime).getTime();
        const end = start + (srv?.duration || 0) * 60000;
        if (now >= start && now <= end) {
          a.staffAssignments.forEach(as => busy.add(as.staffId));
        }
      }
    });
    return busy;
  }, [checkInSessions, appointments, services, currentTime]);

  const draftTimeline = useMemo(() => {
    let lastEndTime = currentTime.getTime();
    return selectedItems.map((item, index) => {
      const srv = services.find(s => s.id === item.serviceId);
      const durationMs = (srv?.duration || 0) * 60000;
      let start = (index === 0 || item.timingMode === 'sequential') ? lastEndTime : currentTime.getTime();
      const end = start + durationMs;
      if (item.timingMode === 'sequential' || index === 0) lastEndTime = end;
      return { ...item, startTime: new Date(start).toISOString(), endTime: new Date(end).toISOString() };
    });
  }, [selectedItems, services, currentTime]);

  const floorStats = useMemo(() => {
    const sessions = checkInSessions.length;
    const itemsInProgress = checkInSessions.flatMap(s => s.items).filter(it => it.endTime && new Date(it.endTime) > currentTime).length;
    return { total: sessions, inTreatment: itemsInProgress, waiting: sessions - itemsInProgress, staffBusy: busyStaffIds.size };
  }, [checkInSessions, currentTime, busyStaffIds]);

  const filteredFloorSessions = useMemo(() => {
    if (!floorSearch) return checkInSessions;
    return checkInSessions.filter(s => {
      const cust = customers.find(c => c.id === s.customerId);
      return cust?.name.toLowerCase().includes(floorSearch.toLowerCase());
    });
  }, [checkInSessions, floorSearch, customers]);

  const servicesByCategory = useMemo<Record<string, Service[]>>(() => {
    const grouped: Record<string, Service[]> = {};
    services.forEach(s => {
      if (wizardServiceSearch && !s.name.toLowerCase().includes(wizardServiceSearch.toLowerCase())) return;
      if (!grouped[s.category]) grouped[s.category] = [];
      grouped[s.category].push(s);
    });
    return grouped;
  }, [services, wizardServiceSearch]);

  const handleCheckInScheduled = (appt: Appointment) => {
    // Instead of immediate check-in, we open the confirmation flow
    setConfirmingCheckIn(appt);
    setSelectedCustomerId(appt.customerId);
    const srv = services.find(s => s.id === appt.serviceId);
    if (srv) {
      setSelectedItems([{
        serviceId: appt.serviceId,
        staffAssignments: appt.staffAssignments,
        timingMode: 'sequential'
      }]);
    }
  };

  const handleConfirmCheckIn = () => {
    if (!confirmingCheckIn || draftTimeline.length === 0) return;
    const session: CheckInSession = {
      id: `session-${Date.now()}`,
      tenantId,
      customerId: confirmingCheckIn.customerId,
      branchId: confirmingCheckIn.branchId,
      items: draftTimeline.map(item => ({
        ...item,
        startTime: new Date().toISOString(), // Start NOW
        endTime: new Date(Date.now() + (services.find(s => s.id === item.serviceId)?.duration || 60) * 60000).toISOString()
      })),
      status: BookingStatus.CHECKED_IN,
      createdAt: new Date().toISOString()
    };
    onUpdateSessions([...checkInSessions, session]);
    onUpdateAppointments(appointments.map(a => a.id === confirmingCheckIn.id ? { ...a, status: BookingStatus.CHECKED_IN } : a));
    setConfirmingCheckIn(null);
    setSelectedCustomerId(null);
    setSelectedItems([]);
  };

  const handleFinalizeWalkIn = () => {
    if (!selectedCustomerId || draftTimeline.length === 0) return;
    const session: CheckInSession = {
      id: `session-${Date.now()}`,
      tenantId,
      customerId: selectedCustomerId,
      branchId,
      items: draftTimeline,
      status: BookingStatus.CHECKED_IN,
      createdAt: new Date().toISOString()
    };
    onUpdateSessions([...checkInSessions, session]);
    setShowWalkInModal(false);
    setWalkInStep('customer');
    setSelectedCustomerId(null);
    setSelectedItems([]);
  };

  const handleUpdateActiveSession = () => {
    if (!showAddTaskModal || draftTimeline.length === 0) return;
    const updatedSessions = checkInSessions.map(s => {
      if (s.id === showAddTaskModal) {
        return {
          ...s,
          items: [...s.items, ...draftTimeline]
        };
      }
      return s;
    });
    onUpdateSessions(updatedSessions);
    setShowAddTaskModal(null);
    setSelectedItems([]);
  };

  const addServiceToDraft = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    if (!service) return;
    const qualifiedAvailable = staff.find(s => s.specialties.includes(service.category) && !busyStaffIds.has(s.id));
    const assignments = qualifiedAvailable ? [{ staffId: qualifiedAvailable.id, splitPercentage: 100 }] : [];
    setSelectedItems([...selectedItems, { serviceId, staffAssignments: assignments, timingMode: 'sequential' }]);
  };

  const toggleStaffForService = (itemIdx: number, staffId: string) => {
    const updated = [...selectedItems];
    const item = updated[itemIdx];
    const exists = item.staffAssignments.find(a => a.staffId === staffId);
    if (exists) item.staffAssignments = item.staffAssignments.filter(a => a.staffId !== staffId);
    else item.staffAssignments = [...item.staffAssignments, { staffId, splitPercentage: 0 }];
    if (item.staffAssignments.length > 0) {
      const split = 100 / item.staffAssignments.length;
      item.staffAssignments = item.staffAssignments.map(a => ({ ...a, splitPercentage: split }));
    }
    setSelectedItems(updated);
  };

  const toggleTimingMode = (idx: number) => {
    const updated = [...selectedItems];
    updated[idx].timingMode = updated[idx].timingMode === 'sequential' ? 'parallel' : 'sequential';
    setSelectedItems(updated);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
            <i className="fa-solid fa-bell-concierge text-indigo-600"></i>
            <span>Front Desk Intelligence</span>
          </h1>
          <p className="text-slate-500 font-medium">Scalable coordination for multi-service environments</p>
        </div>
        <button 
          onClick={() => setShowWalkInModal(true)}
          className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-sm font-bold hover:bg-indigo-700 shadow-xl shadow-indigo-500/20 transition-all flex items-center space-x-2 active:scale-95"
        >
          <i className="fa-solid fa-person-walking"></i>
          <span>Check-in Walk-in</span>
        </button>
      </div>

      {/* Floor Status Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
         <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">On Floor</p>
            <p className="text-xl font-bold text-slate-900">{floorStats.total} Clients</p>
         </div>
         <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">In Treatment</p>
            <p className="text-xl font-bold text-emerald-700">{floorStats.inTreatment}</p>
         </div>
         <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest mb-1">Waiting</p>
            <p className="text-xl font-bold text-indigo-700">{floorStats.waiting}</p>
         </div>
         <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-1">Staff Busy</p>
            <p className="text-xl font-bold text-amber-700">{floorStats.staffBusy} / {staff.length}</p>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Arrivals Column */}
        <div className="space-y-4">
          <h3 className="font-bold text-slate-900 text-xs uppercase tracking-widest flex items-center space-x-2">
            <i className="fa-solid fa-calendar-check text-slate-400"></i>
            <span>Expected Arrivals ({activeArrivals.length})</span>
          </h3>
          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1 custom-scrollbar">
            {activeArrivals.length > 0 ? activeArrivals.map(appt => {
              const cust = customers.find(c => c.id === appt.customerId);
              const srv = services.find(s => s.id === appt.serviceId);
              return (
                <div key={appt.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between group hover:border-indigo-400 transition-colors">
                  <div className="flex-1 min-w-0 mr-4">
                    <p className="font-bold text-slate-900 truncate">{cust?.name}</p>
                    <p className="text-[10px] text-indigo-600 font-bold uppercase">{srv?.name}</p>
                    <div className="flex items-center space-x-2 mt-1">
                       <i className="fa-solid fa-clock text-[9px] text-slate-400"></i>
                       <span className="text-[10px] text-slate-500">{new Date(appt.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                  <button onClick={() => handleCheckInScheduled(appt)} className="px-4 py-2 bg-slate-900 text-white text-[10px] font-bold rounded-xl hover:bg-black uppercase tracking-widest transition-all shadow-md active:scale-95">Check In</button>
                </div>
              );
            }) : (
              <div className="p-8 text-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl text-slate-400">
                <p className="text-[10px] uppercase font-bold tracking-widest">No pending arrivals</p>
              </div>
            )}
          </div>
        </div>

        {/* Active Visits Column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-xs uppercase tracking-widest flex items-center space-x-2">
              <i className="fa-solid fa-users text-indigo-600"></i>
              <span>Floor Directory</span>
            </h3>
            <div className="flex items-center space-x-3">
              <div className="relative">
                <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[10px]"></i>
                <input 
                  type="text" 
                  placeholder="Find on floor..." 
                  className="pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:border-indigo-500 w-40"
                  value={floorSearch}
                  onChange={e => setFloorSearch(e.target.value)}
                />
              </div>
              <div className="flex bg-white p-1 rounded-lg border border-slate-200">
                <button onClick={() => setFloorViewMode('grid')} className={`p-1.5 rounded text-xs ${floorViewMode === 'grid' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400'}`}><i className="fa-solid fa-table-cells-large"></i></button>
                <button onClick={() => setFloorViewMode('list')} className={`p-1.5 rounded text-xs ${floorViewMode === 'list' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400'}`}><i className="fa-solid fa-list-ul"></i></button>
              </div>
            </div>
          </div>

          {floorViewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {filteredFloorSessions.length > 0 ? filteredFloorSessions.map(session => {
                  const cust = customers.find(c => c.id === session.customerId);
                  return (
                    <div key={session.id} className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm flex flex-col hover:shadow-lg transition-all border-l-4 border-l-indigo-600">
                       <div className="flex justify-between items-start mb-6">
                          <div className="flex items-center space-x-3">
                             <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center font-bold text-lg shadow-inner">
                                {cust?.name.charAt(0)}
                             </div>
                             <div>
                                <p className="font-bold text-slate-900">{cust?.name}</p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Live Session</p>
                             </div>
                          </div>
                          <button onClick={() => setShowAddTaskModal(session.id)} className="text-slate-300 hover:text-indigo-600 transition-colors"><i className="fa-solid fa-pen-to-square"></i></button>
                       </div>
                       <div className="space-y-3 mb-6 flex-1">
                          {session.items.map((item, idx) => {
                             const srv = services.find(s => s.id === item.serviceId);
                             const isOngoing = item.endTime && new Date(item.endTime) > currentTime;
                             return (
                               <div key={idx} className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${isOngoing ? 'bg-indigo-50/30 border-indigo-100' : 'bg-slate-50 border-slate-100 opacity-60'}`}>
                                  <div className="flex-1 min-w-0 pr-2">
                                     <p className="text-xs font-bold text-slate-800 truncate">{srv?.name}</p>
                                     <div className="flex items-center space-x-2 mt-1">
                                        <div className="flex -space-x-1.5">
                                           {item.staffAssignments.map(as => (
                                             <img key={as.staffId} className="w-5 h-5 rounded-full ring-2 ring-white" src={`https://picsum.photos/seed/${as.staffId}/20`} />
                                           ))}
                                        </div>
                                     </div>
                                  </div>
                                  {isOngoing ? <div className="w-16 h-1 bg-slate-200 rounded-full overflow-hidden"><div className="h-full bg-indigo-600 animate-progress"></div></div> : <i className="fa-solid fa-circle-check text-emerald-500 text-xs"></i>}
                               </div>
                             );
                          })}
                       </div>
                       <div className="flex space-x-3 pt-4 border-t border-slate-50">
                          <button 
                            onClick={() => setShowQRModal(session)}
                            className="w-12 h-12 bg-slate-50 text-slate-400 rounded-xl hover:bg-indigo-50 hover:text-indigo-600 transition-all flex items-center justify-center border border-slate-100"
                            title="Generate Payment QR"
                          >
                            <i className="fa-solid fa-qrcode"></i>
                          </button>
                          <button 
                            onClick={() => setShowAddTaskModal(session.id)}
                            className="flex-1 py-3 bg-slate-50 text-slate-600 text-[10px] font-bold rounded-xl hover:bg-slate-100 uppercase tracking-widest transition-colors"
                          >
                            Add Task
                          </button>
                          <button 
                            onClick={() => onNavigateToCheckout(session.customerId)}
                            className="flex-1 py-3 bg-indigo-600 text-white text-[10px] font-bold rounded-xl hover:bg-indigo-700 shadow-xl shadow-indigo-500/20 uppercase tracking-widest"
                          >
                            Checkout
                          </button>
                       </div>
                    </div>
                  );
               }) : <div className="col-span-2 p-16 text-center bg-white border border-slate-200 rounded-[48px] shadow-sm text-slate-400">No active floor sessions match your search.</div>}
            </div>
          ) : (
            <div className="space-y-3">
               {filteredFloorSessions.length > 0 ? filteredFloorSessions.map(session => {
                  const cust = customers.find(c => c.id === session.customerId);
                  const activeTask = session.items.find(it => it.endTime && new Date(it.endTime) > currentTime) || session.items[session.items.length - 1];
                  const srv = services.find(s => s.id === activeTask.serviceId);
                  return (
                    <div 
                      key={session.id} 
                      onClick={() => setShowAddTaskModal(session.id)}
                      className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:border-indigo-400 hover:shadow-md transition-all cursor-pointer flex items-center justify-between group"
                    >
                       <div className="flex items-center space-x-4 flex-1 min-w-0">
                          <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-xl flex items-center justify-center font-bold group-hover:bg-indigo-600 group-hover:text-white transition-all">
                             {cust?.name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                             <p className="font-bold text-slate-900 truncate">{cust?.name}</p>
                             <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">
                               Joined {new Date(session.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                             </p>
                          </div>
                          <div className="hidden md:flex items-center space-x-4 ml-8">
                             <div className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-bold border border-indigo-100 uppercase">
                                {srv?.name}
                             </div>
                             <div className="flex -space-x-1.5">
                                {activeTask.staffAssignments.map(as => (
                                  <img key={as.staffId} className="w-6 h-6 rounded-full border-2 border-white ring-1 ring-slate-100" src={`https://picsum.photos/seed/${as.staffId}/24`} title={staff.find(s => s.id === as.staffId)?.name} />
                                ))}
                             </div>
                          </div>
                       </div>
                       <div className="flex items-center space-x-4">
                          <div className="text-right hidden sm:block">
                             <p className="text-[10px] font-bold text-slate-400 uppercase">Status</p>
                             <p className={`text-xs font-bold ${new Date(activeTask.endTime!) > currentTime ? 'text-emerald-600' : 'text-slate-400'}`}>
                                {new Date(activeTask.endTime!) > currentTime ? 'In Progress' : 'Completed'}
                             </p>
                          </div>
                          <button 
                            onClick={(e) => { e.stopPropagation(); onNavigateToCheckout(session.customerId); }}
                            className="px-4 py-2 bg-indigo-600 text-white text-[10px] font-bold rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 uppercase tracking-widest"
                          >
                            Checkout
                          </button>
                       </div>
                    </div>
                  );
               }) : <div className="p-16 text-center bg-white border border-slate-200 rounded-[48px] shadow-sm text-slate-400">No active floor sessions match your search.</div>}
            </div>
          )}
        </div>
      </div>

      {/* Walk-in Advanced Check-in Wizard or Add Task Modal */}
      {(showWalkInModal || showAddTaskModal || confirmingCheckIn) && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-4xl overflow-hidden animate-in zoom-in duration-300">
             <div className="p-8 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-2xl tracking-tight">
                    {showAddTaskModal ? 'Append Services' : confirmingCheckIn ? 'Confirm Check-in' : 'Enterprise Walk-in Console'}
                  </h3>
                  <div className="flex items-center space-x-2 mt-1">
                     {!showAddTaskModal && !confirmingCheckIn && (
                       <>
                         <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${walkInStep === 'customer' ? 'bg-indigo-600 text-white' : 'bg-emerald-500 text-white'}`}>Step 1: Identity</div>
                         <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${walkInStep === 'services' ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-400'}`}>Step 2: Configuration</div>
                       </>
                     )}
                     {(showAddTaskModal || confirmingCheckIn) && (
                       <div className="px-2 py-0.5 rounded text-[8px] font-black uppercase bg-indigo-600 text-white">
                         Client: {customers.find(c => c.id === (confirmingCheckIn?.customerId || checkInSessions.find(s => s.id === showAddTaskModal)?.customerId))?.name}
                       </div>
                     )}
                  </div>
                </div>
                <button onClick={() => { setShowWalkInModal(false); setShowAddTaskModal(null); setConfirmingCheckIn(null); setWalkInStep('customer'); setSelectedItems([]); }} className="w-12 h-12 rounded-2xl hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center text-slate-400 transition-all"><i className="fa-solid fa-xmark text-2xl"></i></button>
             </div>

             <div className="p-8">
                {walkInStep === 'customer' && !showAddTaskModal && !confirmingCheckIn ? (
                  <div className="space-y-8 py-10">
                    <div className="relative max-w-lg mx-auto">
                      <i className="fa-solid fa-magnifying-glass absolute left-6 top-1/2 -translate-y-1/2 text-slate-400"></i>
                      <input 
                        type="text" 
                        placeholder="Search for client (Name, Email, or Phone)..." 
                        className="w-full pl-14 pr-6 py-5 bg-white border-2 border-slate-100 rounded-[28px] outline-none font-bold text-slate-900 focus:border-indigo-600 transition-all shadow-sm"
                        value={customerSearch}
                        onChange={e => setCustomerSearch(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl mx-auto">
                       {filteredCustomers.map(c => (
                         <button key={c.id} onClick={() => { setSelectedCustomerId(c.id); setWalkInStep('services'); }} className="w-full p-4 bg-white border border-slate-100 rounded-2xl flex items-center justify-between group hover:border-indigo-600 hover:shadow-xl transition-all">
                            <div className="flex items-center space-x-4">
                               <div className="w-12 h-12 bg-slate-50 text-slate-400 rounded-xl flex items-center justify-center font-bold text-lg group-hover:bg-indigo-600 group-hover:text-white transition-all">{c.name.charAt(0)}</div>
                               <div className="text-left"><p className="font-bold text-slate-900 group-hover:text-indigo-600">{c.name}</p><p className="text-xs text-slate-400">{c.phone}</p></div>
                            </div>
                         </button>
                       ))}
                       {customerSearch.length > 2 && filteredCustomers.length === 0 && (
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
                             setCustomerSearch('');
                           }}
                           className="col-span-2 py-10 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[32px] font-bold text-indigo-600 hover:bg-indigo-50 transition-colors"
                         >
                           + Register "{customerSearch}" as new client
                         </button>
                       )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-5 gap-8 h-[600px]">
                    {/* Left: Searchable Categorized Catalog */}
                    <div className="col-span-2 flex flex-col space-y-4">
                       <div className="relative">
                          <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                          <input 
                            type="text" 
                            placeholder="Search catalog..." 
                            className="w-full pl-10 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500"
                            value={wizardServiceSearch}
                            onChange={e => setWizardServiceSearch(e.target.value)}
                          />
                       </div>
                       <div className="flex-1 overflow-y-auto space-y-6 pr-2 custom-scrollbar">
                          {(Object.entries(servicesByCategory) as [string, Service[]][]).map(([cat, srvs]) => (
                            <div key={cat} className="space-y-2">
                               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{cat}</p>
                               <div className="grid grid-cols-1 gap-2">
                                  {srvs.map(s => (
                                    <button key={s.id} onClick={() => addServiceToDraft(s.id)} className="w-full text-left p-3 rounded-xl border border-slate-100 bg-white hover:border-indigo-500 hover:shadow-md transition-all group flex justify-between items-center">
                                       <div className="min-w-0 pr-2"><p className="text-xs font-black text-slate-800 truncate">{s.name}</p><p className="text-[9px] text-slate-400 font-bold uppercase">${s.price} • {s.duration}m</p></div>
                                       <div className="w-6 h-6 rounded-lg bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-indigo-600 group-hover:text-white transition-all"><i className="fa-solid fa-plus text-[8px]"></i></div>
                                    </button>
                                  ))}
                               </div>
                            </div>
                          ))}
                       </div>
                    </div>

                    {/* Right: Compact Timeline & Assignment */}
                    <div className="col-span-3 flex flex-col bg-slate-50 rounded-[32px] p-6 border border-slate-200">
                       <div className="flex items-center justify-between mb-4">
                          <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Scheduled Logic</h4>
                          <span className="text-[10px] font-bold text-slate-400">{selectedItems.length} Experiences</span>
                       </div>
                       <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar mb-4">
                          {selectedItems.length > 0 ? (selectedItems as CheckInItem[]).map((item, idx) => {
                             const srv = services.find(s => s.id === item.serviceId);
                             const calcItem = draftTimeline[idx];
                             // Ensure item is treated as CheckInItem and provide fallback for staffAssignments
                             const assignments = (item.staffAssignments || []) as StaffAssignment[];

                             return (
                               <div key={idx} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm animate-in slide-in-from-right-4">
                                  <div className="flex justify-between items-start mb-3">
                                     <div className="min-w-0 pr-2">
                                        <p className="text-sm font-black text-slate-900 truncate">{srv?.name}</p>
                                        <p className="text-[9px] font-bold text-indigo-600">Finish: {new Date(calcItem?.endTime || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                     </div>
                                     <div className="flex items-center space-x-2">
                                        {idx > 0 && <button onClick={() => toggleTimingMode(idx)} className={`px-2 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest border transition-all ${item.timingMode === 'sequential' ? 'bg-white text-slate-400 border-slate-100' : 'bg-indigo-600 text-white border-indigo-600'}`}>{item.timingMode}</button>}
                                        <button onClick={() => setSelectedItems(selectedItems.filter((_, i) => i !== idx))} className="text-slate-200 hover:text-rose-500 transition-colors"><i className="fa-solid fa-circle-xmark"></i></button>
                                     </div>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                     {/* Use the prop staff directly and provide fallback array to fix inference issues */}
                                     {(staff || []).map((s: Staff) => {
                                        const isAssigned = assignments.some(as => as.staffId === s.id);
                                        const qualified = s.specialties.includes(srv?.category || '');
                                        const isBusy = busyStaffIds.has(s.id);
                                        if (!qualified && !isAssigned) return null;
                                        return (
                                          <button 
                                            key={s.id} 
                                            onClick={() => toggleStaffForService(idx, s.id)}
                                            className={`px-2 py-1.5 rounded-xl border text-[9px] font-black flex items-center space-x-1.5 transition-all relative ${isAssigned ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-slate-50 border-slate-100 text-slate-400 hover:border-indigo-300'}`}
                                          >
                                             <img src={`https://picsum.photos/seed/${s.id}/20`} className={`w-3.5 h-3.5 rounded-full ${isAssigned ? '' : 'grayscale'}`} />
                                             <span className="truncate">{s.name.split(' ')[0]}</span>
                                             {isBusy && !isAssigned && (
                                               <span className="text-[7px] bg-rose-100 text-rose-600 px-1 rounded uppercase">Busy</span>
                                             )}
                                             {isBusy && !isAssigned && <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-rose-500 rounded-full border border-white"></span>}
                                          </button>
                                        );
                                     })}
                                  </div>
                               </div>
                             );
                          }) : <div className="h-full flex flex-col items-center justify-center text-slate-300 space-y-2 italic text-xs text-center p-10"><i className="fa-solid fa-list-check text-4xl opacity-10"></i><p>Select services from the catalog<br/>to build the visit flow</p></div>}
                       </div>
                       <button 
                        onClick={showAddTaskModal ? handleUpdateActiveSession : confirmingCheckIn ? handleConfirmCheckIn : handleFinalizeWalkIn} 
                        disabled={selectedItems.length === 0} 
                        className="w-full py-4 bg-slate-900 text-white font-black rounded-2xl shadow-xl hover:bg-black transition-all disabled:opacity-30 flex items-center justify-center space-x-3 uppercase tracking-[0.2em] text-sm"
                       >
                         <span>{showAddTaskModal ? 'Update Experience Flow' : confirmingCheckIn ? 'Confirm & Start Service' : 'Execute Check-in'}</span>
                         <i className="fa-solid fa-rocket text-indigo-400"></i>
                       </button>
                    </div>
                  </div>
                )}
             </div>
          </div>
        </div>
      )}

      {/* QR Code Modal */}
      {showQRModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in duration-300 p-8 text-center space-y-6">
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-slate-900">Customer Payment QR</h3>
              <p className="text-sm text-slate-500">Scan this code to pay via M-Pesa or Bank</p>
            </div>
            
            <div className="p-6 bg-slate-50 rounded-[2.5rem] border border-slate-100 flex items-center justify-center">
              <QRCodeSVG 
                value={`${window.location.origin}/pay?sessionId=${showQRModal.id}&tenantId=${showQRModal.tenantId}`} 
                size={200}
                level="H"
                includeMargin={true}
              />
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100 text-left">
                <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest mb-1">Session Details</p>
                <p className="text-sm font-bold text-slate-900">{customers.find(c => c.id === showQRModal.customerId)?.name}</p>
                <p className="text-[10px] text-slate-400 font-medium">{showQRModal.items.length} Services • ${showQRModal.items.reduce((sum, it) => sum + (services.find(s => s.id === it.serviceId)?.price || 0), 0)}</p>
              </div>
              
              <button 
                onClick={() => setShowQRModal(null)}
                className="w-full py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-black transition-all"
              >
                Close Station
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes progress { from { width: 0%; } to { width: 100%; } }
        .animate-progress { animation: progress 60s linear infinite; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default FrontDeskView;
