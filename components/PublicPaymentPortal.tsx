
import React, { useState, useEffect } from 'react';
import { CheckInSession, Tenant, Service, Product, Invoice } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface PublicPaymentPortalProps {
  sessions: CheckInSession[];
  tenants: Tenant[];
  services: Service[];
  products: Product[];
  onPaymentComplete: (invoice: Invoice) => void;
}

const PublicPaymentPortal: React.FC<PublicPaymentPortalProps> = ({ sessions, tenants, services, products, onPaymentComplete }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [session, setSession] = useState<CheckInSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'identify' | 'review' | 'processing' | 'success'>('identify');
  const [error, setError] = useState<string | null>(null);

  // Get sessionId from URL
  const queryParams = new URLSearchParams(window.location.search);
  const sessionId = queryParams.get('sessionId');
  const tenantId = queryParams.get('tenantId');

  const activeTenant = tenants.find(t => t.id === tenantId);

  useEffect(() => {
    if (sessionId) {
      const found = sessions.find(s => s.id === sessionId);
      if (found) {
        setSession(found);
        setPaymentStep('review');
      } else {
        setError('Session not found or already completed.');
      }
    }
  }, [sessionId, sessions]);

  const calculateTotal = () => {
    if (!session) return 0;
    return session.items.reduce((sum, item) => {
      const service = services.find(s => s.id === item.serviceId);
      return sum + (service?.price || 0);
    }, 0);
  };

  const handleIdentify = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real app, we'd search for the session by phone number if sessionId isn't in URL
    setError('Please scan the QR code provided at the front desk.');
  };

  const handlePay = async () => {
    if (!phoneNumber) return;
    setLoading(true);
    setPaymentStep('processing');

    try {
      const response = await fetch('/api/payments/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: session?.tenantId,
          orderId: session?.id,
          amount: calculateTotal(),
          paymentMethod: 'M-Pesa',
          phone: phoneNumber,
          type: 'ORDER'
        })
      });

      const result = await response.json();

      if (!response.ok) throw new Error(result.error || 'Failed to initiate payment');

      if (result.success) {
        // In a real app with webhooks, we'd poll for status
        // For this demo, we'll simulate the successful finalization
        if (session) {
          const total = calculateTotal();
          const invoice: Invoice = {
            id: `inv-qr-${Date.now()}`,
            tenantId: session.tenantId,
            customerId: session.customerId,
            branchId: session.branchId,
            items: session.items.map(item => {
              const service = services.find(s => s.id === item.serviceId);
              return {
                id: item.serviceId,
                type: 'service',
                name: service?.name || 'Service',
                price: service?.price || 0,
                quantity: 1,
                staffAssignments: item.staffAssignments
              };
            }),
            subtotal: total,
            discount: 0,
            tax: 0,
            total: total,
            paymentMethod: 'M-Pesa',
            paymentStatus: 'completed',
            createdAt: new Date().toISOString(),
            checkInTime: session.createdAt,
            checkOutTime: new Date().toISOString()
          };

          onPaymentComplete(invoice);
          setPaymentStep('success');
        }
      }
    } catch (err: any) {
      setError(`Payment failed: ${err.message}`);
      setPaymentStep('review');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
        <div className="p-8 bg-slate-900 text-white text-center space-y-2">
          <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 flex items-center justify-center mx-auto text-2xl mb-2">
            <i className="fa-solid fa-wallet"></i>
          </div>
          <h1 className="text-xl font-bold">{activeTenant?.name || 'Beauty & Wellness'}</h1>
          <p className="text-xs text-indigo-300 font-medium uppercase tracking-widest">Secure Checkout Portal</p>
        </div>

        <div className="p-8">
          <AnimatePresence mode="wait">
            {paymentStep === 'identify' && (
              <motion.div 
                key="identify"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="text-center space-y-2">
                  <h2 className="text-lg font-bold text-slate-900">Retrieve Your Cart</h2>
                  <p className="text-sm text-slate-500">Enter your phone number to find your active session</p>
                </div>
                <form onSubmit={handleIdentify} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Phone Number</label>
                    <input 
                      type="tel" 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                      placeholder="e.g. 0712345678"
                      value={phoneNumber}
                      onChange={e => setPhoneNumber(e.target.value)}
                    />
                  </div>
                  {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
                  <button className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-black transition-all">
                    Find My Cart
                  </button>
                </form>
              </motion.div>
            )}

            {paymentStep === 'review' && session && (
              <motion.div 
                key="review"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-slate-900">Review Your Services</h2>
                  <div className="space-y-2">
                    {session.items.map((item, idx) => {
                      const service = services.find(s => s.id === item.serviceId);
                      return (
                        <div key={idx} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                          <span className="text-sm font-medium text-slate-700">{service?.name}</span>
                          <span className="text-sm font-bold text-slate-900">${service?.price}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                    <span className="text-sm font-bold text-slate-500 uppercase tracking-widest">Total Amount</span>
                    <span className="text-2xl font-black text-indigo-600">${calculateTotal()}</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">M-Pesa Number for Payment</label>
                    <input 
                      type="tel" 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                      placeholder="e.g. 0712345678"
                      value={phoneNumber}
                      onChange={e => setPhoneNumber(e.target.value)}
                    />
                  </div>
                  <button 
                    onClick={handlePay}
                    disabled={!phoneNumber}
                    className="w-full py-4 bg-[#3EB344] text-white font-bold rounded-xl hover:bg-[#2e8a34] shadow-xl shadow-emerald-500/20 transition-all active:scale-95 disabled:opacity-50"
                  >
                    Pay with M-Pesa STK Push
                  </button>
                </div>
              </motion.div>
            )}

            {paymentStep === 'processing' && (
              <motion.div 
                key="processing"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12 space-y-6"
              >
                <div className="relative w-24 h-24 mx-auto">
                  <div className="absolute inset-0 border-4 border-slate-100 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center text-indigo-600">
                    <i className="fa-solid fa-mobile-screen animate-bounce"></i>
                  </div>
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-slate-900">Check Your Phone</h2>
                  <p className="text-sm text-slate-500 px-8">We've sent an M-Pesa STK Push to <span className="font-bold text-slate-900">{phoneNumber}</span>. Please enter your PIN to complete the payment.</p>
                </div>
              </motion.div>
            )}

            {paymentStep === 'success' && (
              <motion.div 
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12 space-y-6"
              >
                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-3xl">
                  <i className="fa-solid fa-check"></i>
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-slate-900">Payment Successful!</h2>
                  <p className="text-sm text-slate-500">Thank you for your visit. Your receipt has been generated and sent to the front desk.</p>
                </div>
                <button 
                  onClick={() => window.location.href = '/'}
                  className="px-8 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-black transition-all"
                >
                  Return to Home
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      
      <p className="mt-8 text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Powered by BWMS Secure Pay</p>
    </div>
  );
};

export default PublicPaymentPortal;
