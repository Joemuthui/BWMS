
import React, { useState } from 'react';
import { Customer, Appointment, Branch, Service, Staff, BookingStatus, Invoice } from '../types';

interface CustomerPortalProps {
  customer: Customer;
  appointments: Appointment[];
  invoices: Invoice[];
  branches: Branch[];
  services: Service[];
  staff: Staff[];
  onBook: (appt: Appointment) => void;
  onCancel: (id: string) => void;
  onTopUp: (amount: number) => void;
  onLeaveFeedback: (invoiceId: string, rating: number, comment: string) => void;
  tenantId: string;
  activeView: string;
}

const CustomerPortal: React.FC<CustomerPortalProps> = ({ 
  customer, appointments, invoices, branches, services, staff, onBook, onCancel, onTopUp, onLeaveFeedback, tenantId, activeView 
}) => {
  const [showBookModal, setShowBookModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState<string | null>(null);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [bookingStep, setBookingStep] = useState(1);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedService, setSelectedService] = useState('');
  const [selectedTime, setSelectedTime] = useState('');

  const getTierInfo = (points: number) => {
    if (points >= 1500) return { name: 'VIP', color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-100', progress: 100, next: 'MAX' };
    if (points >= 500) return { name: 'Gold', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100', progress: ((points - 500) / 1000) * 100, next: 1500 - points };
    return { name: 'Silver', color: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-100', progress: (points / 500) * 100, next: 500 - points };
  };

  const tier = getTierInfo(customer.loyaltyPoints);

  const handleBooking = () => {
    const newAppt: Appointment = {
      id: `a-cust-${Date.now()}`,
      tenantId,
      branchId: selectedBranch,
      customerId: customer.id,
      serviceId: selectedService,
      staffAssignments: [],
      startTime: selectedTime,
      status: BookingStatus.PENDING,
      deposit: 0,
      reminderSent: false
    };
    onBook(newAppt);
    setShowBookModal(false);
    setBookingStep(1);
    alert("Appointment requested! You'll receive a confirmation SMS soon.");
  };

  const handleFeedbackSubmit = () => {
    if (showFeedbackModal) {
      onLeaveFeedback(showFeedbackModal, feedbackRating, feedbackComment);
      setShowFeedbackModal(null);
      setFeedbackRating(5);
      setFeedbackComment('');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {activeView === 'portal' && (
        <>
          {/* Top Banner Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* ... (wallet card) */}
            <div className="bg-gradient-to-br from-indigo-600 to-indigo-700 p-6 rounded-3xl text-white shadow-xl shadow-indigo-500/20 relative overflow-hidden">
              <div className="absolute -right-4 -bottom-4 opacity-10">
                 <i className="fa-solid fa-wallet text-9xl"></i>
              </div>
              <p className="text-indigo-100 text-sm font-medium mb-1">Prepaid Wallet</p>
              <p className="text-4xl font-bold mb-4">${customer.walletBalance.toFixed(2)}</p>
              <div className="flex space-x-2">
                <button 
                  onClick={() => onTopUp(50)}
                  className="px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-xl text-sm font-bold transition-all"
                >
                  Top Up $50
                </button>
                <button 
                  onClick={() => onTopUp(100)}
                  className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md rounded-xl text-sm font-bold transition-all"
                >
                  $100
                </button>
              </div>
            </div>

            <div className={`p-6 rounded-3xl border ${tier.border} ${tier.bg} shadow-sm flex flex-col justify-between transition-all`}>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-slate-500 text-sm font-medium">Royalty Points</p>
                  <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${tier.bg} ${tier.color} border ${tier.border}`}>
                    {tier.name} Tier
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <p className={`text-4xl font-bold ${tier.color}`}>{customer.loyaltyPoints}</p>
                  <i className={`fa-solid fa-crown ${tier.color}`}></i>
                </div>
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className={`${tier.color} font-bold`}>{tier.name} Status</span>
                  <span className="text-slate-400">
                    {tier.next === 'MAX' ? 'Ultimate Tier reached!' : `${tier.next} pts to next level`}
                  </span>
                </div>
                <div className="h-2 bg-white rounded-full overflow-hidden border border-slate-100">
                  <div 
                    className={`h-full transition-all duration-1000 ${tier.name === 'VIP' ? 'bg-rose-500' : tier.name === 'Gold' ? 'bg-amber-500' : 'bg-slate-500'}`} 
                    style={{ width: `${tier.progress}%` }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100 flex flex-col items-center justify-center text-center space-y-2">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center text-xl shadow-inner">
                 <i className="fa-solid fa-calendar-check"></i>
              </div>
              <h4 className="font-bold text-emerald-900 leading-tight">Book your next<br/>wellness experience</h4>
              <button 
                onClick={() => setShowBookModal(true)}
                className="px-6 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-500/20 transition-all active:scale-95"
              >
                Quick Book
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Appointments List */}
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
                <i className="fa-solid fa-clock-rotate-left text-slate-400"></i>
                <span>My Upcoming Visits</span>
              </h3>
              <div className="space-y-3">
                {appointments.filter(a => a.status !== BookingStatus.COMPLETED && a.status !== BookingStatus.CANCELLED).length === 0 ? (
                  <div className="p-8 text-center bg-white rounded-3xl border border-dashed border-slate-300 text-slate-400">
                    No upcoming visits scheduled.
                  </div>
                ) : appointments.filter(a => a.status !== BookingStatus.COMPLETED && a.status !== BookingStatus.CANCELLED).map(appt => {
                  const service = services.find(s => s.id === appt.serviceId);
                  const branch = branches.find(b => b.id === appt.branchId);
                  const provider = staff.find(s => s.id === appt.staffAssignments[0]?.staffId);
                  return (
                    <div key={appt.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between group hover:border-indigo-500 transition-all">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center text-lg">
                          <i className={`fa-solid ${service?.category === 'Spa' ? 'fa-spa' : service?.category === 'Barber' ? 'fa-scissors' : 'fa-wand-magic-sparkles'}`}></i>
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{service?.name}</p>
                          <p className="text-xs text-slate-500">{branch?.name} • {new Date(appt.startTime).toLocaleString()}</p>
                          <p className="text-[10px] text-slate-400 font-medium">Provider: {provider?.name || 'Assigned soon'}</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end space-y-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          appt.status === BookingStatus.CONFIRMED ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {appt.status}
                        </span>
                        <button 
                          onClick={() => onCancel(appt.id)}
                          className="text-xs text-rose-500 font-bold hover:underline opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          Cancel Booking
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Member Benefits */}
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-slate-900">Member Exclusive Benefits</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={`p-5 rounded-2xl border ${tier.name === 'Gold' ? 'border-amber-200 bg-amber-50/30' : 'border-slate-200 bg-white'} hover:shadow-md transition-shadow`}>
                   <i className="fa-solid fa-percent text-indigo-600 mb-3 text-xl"></i>
                   <h4 className="font-bold mb-1">Point Redemption</h4>
                   <p className="text-xs text-slate-500 leading-relaxed">Redeem 10 points for $1 discount at checkout. No minimum spend!</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 hover:shadow-md transition-shadow">
                   <i className="fa-solid fa-gift text-rose-500 mb-3 text-xl"></i>
                   <h4 className="font-bold mb-1">Gift Vouchers</h4>
                   <p className="text-xs text-slate-500 leading-relaxed">Send digital gift cards. Earn 2x points on all voucher purchases.</p>
                </div>
                <div className={`p-5 rounded-2xl border ${tier.name === 'VIP' ? 'border-rose-200 bg-rose-50/30' : 'border-slate-200 bg-white'} hover:shadow-md transition-shadow`}>
                   <i className="fa-solid fa-users-viewfinder text-sky-500 mb-3 text-xl"></i>
                   <h4 className="font-bold mb-1">Priority Waitlist</h4>
                   <p className="text-xs text-slate-500 leading-relaxed">{tier.name === 'Silver' ? 'Upgrade to Gold for priority booking.' : 'You have active priority for all slots.'}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 hover:shadow-md transition-shadow">
                   <i className="fa-solid fa-bottle-droplet text-emerald-500 mb-3 text-xl"></i>
                   <h4 className="font-bold mb-1">Retail Discounts</h4>
                   <p className="text-xs text-slate-500 leading-relaxed">Get points for product purchases too! 1 point per $1 spent.</p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {activeView === 'history' && (
        <div className="space-y-6">
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">Visit History</h3>
          <div className="grid grid-cols-1 gap-4">
            {invoices.length === 0 ? (
              <div className="p-20 text-center bg-white rounded-[32px] border border-dashed border-slate-300 text-slate-400">
                <i className="fa-solid fa-clock-rotate-left text-5xl opacity-10 mb-4 block"></i>
                <p className="text-sm font-medium italic">You haven't visited us yet. We look forward to seeing you!</p>
              </div>
            ) : invoices.map(inv => (
              <div key={inv.id} className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center space-x-6">
                  <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-2xl text-slate-400 border border-slate-100">
                    <i className="fa-solid fa-receipt"></i>
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">{new Date(inv.createdAt).toLocaleDateString()}</p>
                    <div className="flex items-center gap-3 mb-1">
                      <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100">
                        <i className="fa-solid fa-right-to-bracket text-[8px]"></i>
                        <span>{inv.checkInTime ? new Date(inv.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-100">
                        <i className="fa-solid fa-right-from-bracket text-[8px]"></i>
                        <span>{inv.checkOutTime ? new Date(inv.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date(inv.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                    <p className="font-bold text-slate-900 text-lg">{inv.items.map(it => it.name).join(', ')}</p>
                    <p className="text-sm text-slate-500">{branches.find(b => b.id === inv.branchId)?.name}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-8">
                  <div className="text-right">
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Amount Paid</p>
                    <p className="text-xl font-black text-slate-900">${inv.total.toFixed(2)}</p>
                  </div>
                  {inv.feedback ? (
                    <div className="bg-amber-50 px-4 py-2 rounded-2xl border border-amber-100">
                      <div className="flex text-amber-400 text-[10px] mb-1">
                        {[...Array(5)].map((_, i) => (
                          <i key={i} className={`fa-solid fa-star ${i < inv.feedback!.rating ? '' : 'opacity-20'}`}></i>
                        ))}
                      </div>
                      <p className="text-[10px] text-amber-800 font-bold italic">"{inv.feedback.comment}"</p>
                    </div>
                  ) : (
                    <button 
                      onClick={() => setShowFeedbackModal(inv.id)}
                      className="px-6 py-3 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-500/20 active:scale-95 text-sm"
                    >
                      Leave Feedback
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeView === 'wallet' && (
        <div className="space-y-6">
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">Wallet & Loyalty</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900">Wallet Balance</h4>
                <i className="fa-solid fa-wallet text-indigo-600 text-xl"></i>
              </div>
              <p className="text-5xl font-black text-slate-900">${customer.walletBalance.toFixed(2)}</p>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => onTopUp(50)} className="py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-black transition-all">Add $50</button>
                <button onClick={() => onTopUp(100)} className="py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 transition-all">Add $100</button>
              </div>
            </div>
            <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900">Loyalty Points</h4>
                <i className="fa-solid fa-crown text-amber-500 text-xl"></i>
              </div>
              <p className="text-5xl font-black text-slate-900">{customer.loyaltyPoints}</p>
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
                <p className="text-xs text-amber-800 font-medium leading-relaxed">
                  You are currently in the <span className="font-black underline">{tier.name}</span> tier. 
                  {tier.next === 'MAX' ? ' You have reached the highest tier!' : ` Earn ${tier.next} more points to reach the next tier.`}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeView === 'settings' && (
        <div className="max-w-2xl mx-auto bg-white p-10 rounded-[40px] border border-slate-200 shadow-sm space-y-8">
          <div className="text-center">
            <div className="w-24 h-24 bg-slate-100 rounded-[32px] flex items-center justify-center text-4xl text-slate-300 mx-auto mb-4 border-4 border-white shadow-xl">
              {customer.name.charAt(0)}
            </div>
            <h3 className="text-2xl font-black text-slate-900">{customer.name}</h3>
            <p className="text-sm text-slate-500 font-medium">{customer.email}</p>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Phone Number</label>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-sm font-bold text-slate-700">{customer.phone}</div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Date of Birth</label>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-sm font-bold text-slate-700">{customer.dob || 'Not set'}</div>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Member Since</label>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-sm font-bold text-slate-700">January 2025</div>
            </div>
          </div>
          <button className="w-full py-4 bg-slate-900 text-white font-black rounded-2xl hover:bg-black transition-all uppercase tracking-widest text-xs">Update Profile</button>
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
            <div className="p-8 text-center space-y-6">
              <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-[28px] flex items-center justify-center text-3xl mx-auto shadow-inner">
                <i className="fa-solid fa-comment-dots"></i>
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-slate-900">How was your visit?</h3>
                <p className="text-sm text-slate-500 font-medium">Your feedback helps us improve our services.</p>
              </div>
              
              <div className="flex justify-center space-x-3">
                {[1, 2, 3, 4, 5].map(star => (
                  <button 
                    key={star} 
                    onClick={() => setFeedbackRating(star)}
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-all ${star <= feedbackRating ? 'bg-amber-400 text-white shadow-lg shadow-amber-200' : 'bg-slate-100 text-slate-300'}`}
                  >
                    <i className="fa-solid fa-star"></i>
                  </button>
                ))}
              </div>

              <textarea 
                placeholder="Tell us about your experience..."
                className="w-full p-6 bg-slate-50 border border-slate-200 rounded-3xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm font-medium min-h-[120px]"
                value={feedbackComment}
                onChange={e => setFeedbackComment(e.target.value)}
              />

              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => setShowFeedbackModal(null)}
                  className="py-4 bg-slate-100 text-slate-500 font-bold rounded-2xl hover:bg-slate-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleFeedbackSubmit}
                  className="py-4 bg-indigo-600 text-white font-black rounded-2xl hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-500/20"
                >
                  Submit Review
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {showBookModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-200">
             <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">Book Appointment</h3>
                  <p className="text-xs text-slate-500">Step {bookingStep} of 3</p>
                </div>
                <button onClick={() => setShowBookModal(false)} className="text-slate-400 hover:text-slate-600">
                  <i className="fa-solid fa-xmark text-xl"></i>
                </button>
             </div>

             <div className="p-8">
                {bookingStep === 1 && (
                  <div className="space-y-4 animate-in slide-in-from-right-4">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Select Location</label>
                    <div className="grid grid-cols-1 gap-3">
                      {branches.map(b => (
                        <button 
                          key={b.id}
                          onClick={() => { setSelectedBranch(b.id); setBookingStep(2); }}
                          className={`p-4 rounded-2xl border-2 text-left transition-all ${selectedBranch === b.id ? 'border-indigo-600 bg-indigo-50' : 'border-slate-100 hover:border-slate-200'}`}
                        >
                          <p className="font-bold text-slate-900">{b.name}</p>
                          <p className="text-xs text-slate-500">{b.location}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {bookingStep === 2 && (
                  <div className="space-y-4 animate-in slide-in-from-right-4">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Select Service</label>
                    <div className="grid grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-2">
                      {services.map(s => (
                        <button 
                          key={s.id}
                          onClick={() => { setSelectedService(s.id); setBookingStep(3); }}
                          className={`p-4 rounded-2xl border-2 text-left transition-all ${selectedService === s.id ? 'border-indigo-600 bg-indigo-50' : 'border-slate-100 hover:border-slate-200'}`}
                        >
                          <p className="font-bold text-slate-900 text-sm leading-tight">{s.name}</p>
                          <p className="text-xs text-indigo-600 font-bold">${s.price}</p>
                        </button>
                      ))}
                    </div>
                    <button onClick={() => setBookingStep(1)} className="text-xs text-slate-400 hover:text-indigo-600 mt-4">← Back to branches</button>
                  </div>
                )}

                {bookingStep === 3 && (
                  <div className="space-y-4 animate-in slide-in-from-right-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Preferred Time</label>
                      <input 
                        type="datetime-local" 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
                        onChange={e => setSelectedTime(new Date(e.target.value).toISOString())}
                      />
                    </div>
                    <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
                      <p className="text-[10px] text-amber-700 font-bold leading-relaxed">
                        <i className="fa-solid fa-circle-info mr-1"></i>
                        Staff will be assigned upon arrival to ensure the best available specialist is ready for you.
                      </p>
                    </div>
                    <button 
                      onClick={handleBooking}
                      disabled={!selectedTime}
                      className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition-all disabled:opacity-50"
                    >
                      Confirm Booking
                    </button>
                    <button onClick={() => setBookingStep(2)} className="w-full text-xs text-slate-400 hover:text-indigo-600 mt-2">← Back to services</button>
                  </div>
                )}
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerPortal;
