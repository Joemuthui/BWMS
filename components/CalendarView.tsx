
import React, { useState, useMemo } from 'react';
import { Appointment, BookingStatus, Staff, Service, Customer, StaffAssignment } from '../types';

interface CalendarViewProps {
  appointments: Appointment[];
  staff: Staff[];
  services: Service[];
  customers: Customer[];
  onAddAppointment: (appt: Appointment) => void;
  onUpdateAppointment: (appt: Appointment) => void;
  onSendReminder: (id: string) => void;
}

const CalendarView: React.FC<CalendarViewProps> = ({ 
  appointments, staff, services, customers, onAddAppointment, onUpdateAppointment, onSendReminder
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState<Appointment | null>(null);
  const [newAppt, setNewAppt] = useState<Partial<Appointment>>({
    status: BookingStatus.PENDING,
    startTime: new Date().toISOString(),
    deposit: 0,
    staffAssignments: []
  });

  const hours = Array.from({ length: 12 }, (_, i) => i + 8); // 8 AM to 8 PM

  const getApptsForStaffHour = (staffId: string, hour: number) => {
    return appointments.filter(a => {
      const date = new Date(a.startTime);
      return a.staffAssignments.some(as => as.staffId === staffId) && date.getHours() === hour;
    });
  };

  const getUnassignedApptsForHour = (hour: number) => {
    return appointments.filter(a => {
      const date = new Date(a.startTime);
      return a.staffAssignments.length === 0 && date.getHours() === hour;
    });
  };

  const selectedService = useMemo(() => 
    services.find(s => s.id === newAppt.serviceId), 
  [services, newAppt.serviceId]);

  const filteredStaffByExpertise = useMemo(() => {
    if (!selectedService) return staff;
    return staff.filter(s => s.specialties.includes(selectedService.category));
  }, [staff, selectedService]);

  const statusColors: any = {
    [BookingStatus.PENDING]: 'bg-amber-100 border-amber-300 text-amber-800',
    [BookingStatus.CONFIRMED]: 'bg-indigo-100 border-indigo-300 text-indigo-800',
    [BookingStatus.CHECKED_IN]: 'bg-sky-100 border-sky-300 text-sky-800',
    [BookingStatus.IN_SERVICE]: 'bg-purple-100 border-purple-300 text-purple-800',
    [BookingStatus.COMPLETED]: 'bg-emerald-100 border-emerald-300 text-emerald-800',
    [BookingStatus.CANCELLED]: 'bg-slate-100 border-slate-300 text-slate-400'
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newAppt.customerId && newAppt.serviceId && newAppt.startTime) {
      const firstStaffId = newAppt.staffAssignments?.[0]?.staffId;
      const branchId = firstStaffId ? staff.find(s => s.id === firstStaffId)?.branchId : staff[0]?.branchId;

      onAddAppointment({
        id: `a${Date.now()}`,
        branchId: branchId || '',
        customerId: newAppt.customerId,
        serviceId: newAppt.serviceId,
        staffAssignments: newAppt.staffAssignments || [],
        startTime: newAppt.startTime,
        status: BookingStatus.CONFIRMED,
        deposit: newAppt.deposit || 0,
        reminderSent: false
      } as Appointment);
      setShowAddModal(false);
      setNewAppt({ status: BookingStatus.PENDING, startTime: new Date().toISOString(), deposit: 0, staffAssignments: [] });
    } else {
      alert("Please select a customer, service, and time.");
    }
  };

  const toggleStaffInNewAppt = (staffId: string) => {
    const current = newAppt.staffAssignments || [];
    const exists = current.find(a => a.staffId === staffId);
    let updated: StaffAssignment[] = [];
    if (exists) {
      updated = current.filter(a => a.staffId !== staffId);
    } else {
      updated = [...current, { staffId, splitPercentage: 0 }];
    }
    
    if (updated.length > 0) {
      const split = 100 / updated.length;
      updated = updated.map(a => ({ ...a, splitPercentage: split }));
    }
    setNewAppt({ ...newAppt, staffAssignments: updated });
  };

  const handleCheckInAndAssign = (appt: Appointment) => {
    onUpdateAppointment({ ...appt, status: BookingStatus.CHECKED_IN });
    setShowAssignModal(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Schedule</h1>
          <p className="text-slate-500">Manage branch bookings with expertise-aware resource allocation</p>
        </div>
        <div className="flex items-center space-x-2">
          <button 
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-shadow shadow-lg shadow-indigo-500/20 flex items-center space-x-2"
          >
            <i className="fa-solid fa-plus"></i>
            <span>New Booking</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest min-w-[100px] sticky left-0 bg-slate-50 z-10">Time</th>
              <th className="p-4 text-left min-w-[200px] border-l border-slate-200 bg-amber-50/30">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center border border-amber-200">
                    <i className="fa-solid fa-user-slash text-xs"></i>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-amber-900">Unassigned</p>
                    <p className="text-[10px] text-amber-500 uppercase tracking-wider">Awaiting Check-in</p>
                  </div>
                </div>
              </th>
              {staff.map(s => (
                <th key={s.id} className="p-4 text-left min-w-[200px] border-l border-slate-200">
                  <div className="flex items-center space-x-3">
                    <img src={`https://picsum.photos/seed/${s.id}/32`} className="w-8 h-8 rounded-full border border-slate-200" alt={s.name} />
                    <div className="text-left">
                      <p className="text-sm font-bold text-slate-900">{s.name}</p>
                      <p className="text-[10px] text-slate-400 uppercase tracking-wider">{s.specialties.join(', ')}</p>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hours.map(hour => (
              <tr key={hour} className="border-b border-slate-100 group">
                <td className="p-4 text-sm font-medium text-slate-500 sticky left-0 bg-white group-hover:bg-slate-50 z-10">
                  {hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
                </td>
                <td className="p-2 h-20 border-l border-amber-100 bg-amber-50/10 group-hover:bg-amber-50/20 transition-colors relative">
                  {getUnassignedApptsForHour(hour).map(appt => {
                    const customer = customers.find(c => c.id === appt?.customerId);
                    const service = services.find(sv => sv.id === appt?.serviceId);
                    return (
                      <div key={appt.id} onClick={() => setShowAssignModal(appt)} className={`h-full p-2 rounded-lg border-l-4 shadow-sm text-xs flex flex-col justify-between cursor-pointer transition-transform hover:scale-[1.02] mb-1 last:mb-0 ${statusColors[appt.status]}`}>
                        <div className="flex justify-between items-start">
                          <div className="min-w-0">
                            <p className="font-bold truncate">{customer?.name}</p>
                            <p className="opacity-80 truncate">{service?.name}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[9px] font-bold uppercase">{appt.status}</span>
                          <button 
                            onClick={(e) => { e.stopPropagation(); setShowAssignModal(appt); }}
                            className="w-5 h-5 flex items-center justify-center bg-white/40 hover:bg-white/60 rounded"
                          >
                            <i className="fa-solid fa-user-plus text-[10px]"></i>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </td>
                {staff.map(s => {
                  const slots = getApptsForStaffHour(s.id, hour);
                  return (
                    <td key={`${s.id}-${hour}`} className="p-2 h-20 border-l border-slate-100 group-hover:bg-slate-50/50 transition-colors relative">
                      {slots.length > 0 ? slots.map(appt => {
                        const customer = customers.find(c => c.id === appt?.customerId);
                        const service = services.find(sv => sv.id === appt?.serviceId);
                        const isShared = appt.staffAssignments.length > 1;

                        return (
                          <div key={appt.id} onClick={() => setShowAssignModal(appt)} className={`h-full p-2 rounded-lg border-l-4 shadow-sm text-xs flex flex-col justify-between cursor-pointer transition-transform hover:scale-[1.02] mb-1 last:mb-0 ${statusColors[appt.status]}`}>
                            <div className="flex justify-between items-start">
                              <div className="min-w-0">
                                <p className="font-bold truncate">{customer?.name}</p>
                                <p className="opacity-80 truncate">{service?.name}</p>
                              </div>
                              {isShared && <i className="fa-solid fa-people-group text-indigo-400" title="Split Task"></i>}
                            </div>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-[9px] font-bold uppercase">{appt.status}</span>
                              <div className="flex space-x-1">
                                 {appt.status === BookingStatus.CONFIRMED && (
                                   <button 
                                     onClick={(e) => { e.stopPropagation(); setShowAssignModal(appt); }}
                                     className="w-5 h-5 flex items-center justify-center bg-white/40 hover:bg-white/60 rounded"
                                   >
                                     <i className="fa-solid fa-user-plus text-[10px]"></i>
                                   </button>
                                 )}
                              </div>
                            </div>
                          </div>
                        );
                      }) : (
                        <div className="w-full h-full opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity">
                          <button 
                            onClick={() => {
                              setNewAppt({ ...newAppt, staffAssignments: [{ staffId: s.id, splitPercentage: 100 }], startTime: new Date(new Date().setHours(hour, 0, 0, 0)).toISOString() });
                              setShowAddModal(true);
                            }}
                            className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                          >
                            <i className="fa-solid fa-plus text-xs"></i>
                          </button>
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform animate-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-lg">New Skilled Booking</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <i className="fa-solid fa-xmark text-xl"></i>
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Customer</label>
                <select 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm"
                  value={newAppt.customerId || ''}
                  onChange={e => setNewAppt({...newAppt, customerId: e.target.value})}
                  required
                >
                  <option value="">Select Customer</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Service</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm"
                    value={newAppt.serviceId || ''}
                    onChange={e => setNewAppt({...newAppt, serviceId: e.target.value})}
                    required
                  >
                    <option value="">Select Service</option>
                    {services.map(s => <option key={s.id} value={s.id}>{s.name} (${s.price})</option>)}
                  </select>
                </div>
              <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Team Assignment (Split Commission)</label>
                  <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                    {filteredStaffByExpertise.map(s => {
                      const active = newAppt.staffAssignments?.some(a => a.staffId === s.id);
                      return (
                        <button 
                          type="button"
                          key={s.id} 
                          onClick={() => toggleStaffInNewAppt(s.id)}
                          className={`p-2 rounded-lg border text-xs font-bold transition-all ${active ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-indigo-300'}`}
                        >
                           {s.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Time Slot</label>
                  <input type="datetime-local" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" required onChange={e => setNewAppt({...newAppt, startTime: new Date(e.target.value).toISOString()})} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Deposit ($)</label>
                  <input type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm" value={newAppt.deposit} onChange={e => setNewAppt({...newAppt, deposit: parseFloat(e.target.value)})} />
                </div>
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 shadow-lg mt-4">Book Appointment</button>
            </form>
          </div>
        </div>
      )}

      {/* Check-in / Manage Assignment Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in duration-200">
             <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div>
                   <h3 className="font-bold text-slate-900">Check-in & Assign Team</h3>
                   <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Client: {customers.find(c => c.id === showAssignModal.customerId)?.name}</p>
                </div>
                <button onClick={() => setShowAssignModal(null)}><i className="fa-solid fa-xmark text-slate-400"></i></button>
             </div>
             <div className="p-6 space-y-4">
                <p className="text-xs text-slate-500">Confirm which employees will handle this visit for commission splitting purposes.</p>
                <div className="space-y-2">
                   {staff.map(s => {
                     const isAssigned = showAssignModal.staffAssignments.some(a => a.staffId === s.id);
                     return (
                       <button 
                        key={s.id} 
                        onClick={() => {
                          const current = showAssignModal.staffAssignments;
                          const exists = current.find(a => a.staffId === s.id);
                          let updated: StaffAssignment[] = [];
                          if (exists) updated = current.filter(a => a.staffId !== s.id);
                          else updated = [...current, { staffId: s.id, splitPercentage: 0 }];
                          
                          if (updated.length > 0) {
                            const split = 100 / updated.length;
                            updated = updated.map(a => ({ ...a, splitPercentage: split }));
                          }
                          onUpdateAppointment({ ...showAssignModal, staffAssignments: updated });
                        }}
                        className={`w-full p-3 rounded-xl border flex items-center justify-between transition-all ${
                          isAssigned ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-100 hover:bg-slate-50 text-slate-600'
                        }`}
                       >
                          <div className="flex items-center space-x-3">
                             <img src={`https://picsum.photos/seed/${s.id}/40`} className="w-8 h-8 rounded-lg" />
                             <span className="text-sm font-bold">{s.name}</span>
                          </div>
                          {isAssigned && <i className="fa-solid fa-circle-check text-indigo-600"></i>}
                       </button>
                     );
                   })}
                </div>
                <div className="pt-4 flex flex-col space-y-2">
                   <button 
                    onClick={() => handleCheckInAndAssign(showAssignModal)}
                    className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl shadow-lg hover:bg-indigo-700"
                   >
                     Confirm Check-in
                   </button>
                   <button 
                    onClick={() => onUpdateAppointment({ ...showAssignModal, status: BookingStatus.CANCELLED })}
                    className="w-full py-2 text-xs font-bold text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                   >
                     Cancel Appointment
                   </button>
                </div>
             </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default CalendarView;
