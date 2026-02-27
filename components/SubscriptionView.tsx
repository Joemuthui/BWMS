
import React, { useState } from 'react';
import { Tenant } from '../types';
import { supabase } from '../services/supabase';

interface SubscriptionViewProps {
  tenant: Tenant;
  onUpdateTenant: (updated: Tenant) => void;
}

const SubscriptionView: React.FC<SubscriptionViewProps> = ({ tenant, onUpdateTenant }) => {
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'PRO' | 'ENTERPRISE' | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'CARD' | 'MPESA'>('CARD');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<'PLANS' | 'PAYMENT' | 'SUCCESS'>('PLANS');

  const plans = [
    { id: 'BASIC', name: 'Basic', price: 0, branches: 1, features: ['Core POS', 'Inventory', '1 Branch'] },
    { id: 'PRO', name: 'Pro', price: 49, branches: 10, features: ['Multi-branch', '10 Branches', 'Priority Support'] },
    { id: 'ENTERPRISE', name: 'Enterprise', price: 199, branches: 100, features: ['White-label', 'API Access', 'Unlimited Branches', 'Dedicated Manager'] },
  ];

  const handleUpgrade = async () => {
    if (!selectedPlan) return;
    setIsProcessing(true);

    try {
      const response = await fetch('/api/payments/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: tenant.id,
          planId: selectedPlan,
          paymentMethod,
          phone: paymentMethod === 'MPESA' ? mpesaPhone : null
        })
      });

      const result = await response.json();

      if (!response.ok) throw new Error(result.error || 'Failed to initiate payment');

      if (paymentMethod === 'CARD' && result.checkoutUrl) {
        // In a real app, redirect to the payment gateway
        window.location.href = result.checkoutUrl;
        return;
      }

      // For M-Pesa or simulated success
      if (result.success) {
        // In a real app with webhooks, we'd poll for status or wait for the webhook
        // For this demo, we'll simulate the successful update after initiation
        const { data, error } = await supabase
          .from('tenants')
          .update({ plan: selectedPlan })
          .eq('id', tenant.id)
          .select()
          .single();

        if (error) throw error;
        
        onUpdateTenant(data);
        setStep('SUCCESS');
      }
    } catch (err: any) {
      alert(`Upgrade failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Subscription</h2>
            <p className="text-slate-500">Manage your plan and billing</p>
          </div>
          <div className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-xl font-bold text-sm border border-indigo-100">
            Current Plan: {tenant.plan}
          </div>
        </div>

        {step === 'PLANS' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((p) => (
              <div 
                key={p.id}
                className={`p-6 rounded-3xl border-2 transition-all ${
                  tenant.plan === p.id 
                    ? 'border-indigo-600 bg-indigo-50/30' 
                    : 'border-slate-100 hover:border-slate-200'
                }`}
              >
                <h3 className="text-lg font-bold text-slate-900 mb-1">{p.name}</h3>
                <div className="text-3xl font-black text-slate-900 mb-4">
                  ${p.price}<span className="text-sm font-medium text-slate-400">/mo</span>
                </div>
                <ul className="space-y-3 mb-8">
                  {p.features.map((f, i) => (
                    <li key={i} className="flex items-center text-sm text-slate-600">
                      <i className="fa-solid fa-check text-emerald-500 mr-2"></i>
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  disabled={tenant.plan === p.id || (tenant.plan === 'PRO' && p.id === 'BASIC')}
                  onClick={() => {
                    setSelectedPlan(p.id as any);
                    setStep('PAYMENT');
                  }}
                  className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${
                    tenant.plan === p.id
                      ? 'bg-slate-100 text-slate-400 cursor-default'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200'
                  }`}
                >
                  {tenant.plan === p.id ? 'Current Plan' : 'Upgrade Now'}
                </button>
              </div>
            ))}
          </div>
        )}

        {step === 'PAYMENT' && selectedPlan && (
          <div className="max-w-md mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4">
            <div className="text-center">
              <h3 className="text-xl font-bold text-slate-900">Complete Payment</h3>
              <p className="text-slate-500">Upgrading to {selectedPlan} Plan</p>
            </div>

            <div className="flex p-1 bg-slate-100 rounded-2xl">
              <button
                onClick={() => setPaymentMethod('CARD')}
                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${
                  paymentMethod === 'CARD' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'
                }`}
              >
                <i className="fa-solid fa-credit-card mr-2"></i> Card
              </button>
              <button
                onClick={() => setPaymentMethod('MPESA')}
                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${
                  paymentMethod === 'MPESA' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500'
                }`}
              >
                <i className="fa-solid fa-mobile-screen mr-2"></i> M-Pesa
              </button>
            </div>

            {paymentMethod === 'CARD' ? (
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Card Details</span>
                    <div className="flex space-x-2">
                      <i className="fa-brands fa-cc-visa text-slate-400 text-xl"></i>
                      <i className="fa-brands fa-cc-mastercard text-slate-400 text-xl"></i>
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="Card Number"
                    className="w-full bg-transparent border-b border-slate-200 py-2 outline-none focus:border-indigo-500 transition-colors mb-4"
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <input
                      type="text"
                      placeholder="MM/YY"
                      className="w-full bg-transparent border-b border-slate-200 py-2 outline-none focus:border-indigo-500 transition-colors"
                    />
                    <input
                      type="text"
                      placeholder="CVC"
                      className="w-full bg-transparent border-b border-slate-200 py-2 outline-none focus:border-indigo-500 transition-colors"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white font-bold">M</div>
                    <div>
                      <p className="text-sm font-bold text-emerald-900">M-Pesa Express</p>
                      <p className="text-[10px] text-emerald-600 font-medium">STK Push will be sent to your phone</p>
                    </div>
                  </div>
                  <input
                    type="tel"
                    placeholder="2547XXXXXXXX"
                    value={mpesaPhone}
                    onChange={e => setMpesaPhone(e.target.value)}
                    className="w-full bg-white border border-emerald-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                  />
                </div>
              </div>
            )}

            <div className="flex space-x-3">
              <button
                onClick={() => setStep('PLANS')}
                className="flex-1 py-4 rounded-2xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all"
              >
                Back
              </button>
              <button
                onClick={handleUpgrade}
                disabled={isProcessing}
                className={`flex-[2] py-4 rounded-2xl font-bold text-white shadow-lg transition-all active:scale-95 flex items-center justify-center ${
                  paymentMethod === 'CARD' 
                    ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' 
                    : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
                }`}
              >
                {isProcessing ? (
                  <i className="fa-solid fa-circle-notch fa-spin"></i>
                ) : (
                  `Pay $${plans.find(p => p.id === selectedPlan)?.price}`
                )}
              </button>
            </div>
          </div>
        )}

        {step === 'SUCCESS' && (
          <div className="text-center py-12 animate-in zoom-in-95 duration-500">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-4xl mx-auto mb-6">
              <i className="fa-solid fa-check"></i>
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">Upgrade Successful!</h3>
            <p className="text-slate-500 mb-8">Your account has been upgraded to the {tenant.plan} plan.</p>
            <button
              onClick={() => setStep('PLANS')}
              className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all"
            >
              Return to Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SubscriptionView;
