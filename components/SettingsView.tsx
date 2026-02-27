
import React, { useState } from 'react';
import { Tenant } from '../types';
import SubscriptionView from './SubscriptionView';

interface SettingsViewProps {
  tenant: Tenant;
  onUpdateTenant: (updated: Tenant) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ tenant, onUpdateTenant }) => {
  const [activeTab, setActiveTab] = useState<'GENERAL' | 'SUBSCRIPTION'>('GENERAL');
  const [settings, setSettings] = useState(tenant.paymentSettings || {
    mpesaShortcode: '',
    mpesaConsumerKey: '',
    mpesaConsumerSecret: '',
    mpesaPasskey: '',
    bankName: '',
    bankAccountNumber: '',
    bankPaybill: '',
    welfareFundAmount: 50
  });

  const [isSaved, setIsSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateTenant({
      ...tenant,
      paymentSettings: settings
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Corporate Settings</h1>
          <p className="text-slate-500">Manage global payment integrations and banking details</p>
        </div>
        {isSaved && (
          <div className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold border border-emerald-100 animate-in fade-in slide-in-from-top-2">
            <i className="fa-solid fa-circle-check mr-2"></i>
            Settings Saved Successfully
          </div>
        )}
      </div>

      <div className="flex p-1 bg-slate-100 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('GENERAL')}
          className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'GENERAL' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'
          }`}
        >
          General Settings
        </button>
        <button
          onClick={() => setActiveTab('SUBSCRIPTION')}
          className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'SUBSCRIPTION' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'
          }`}
        >
          Subscription & Billing
        </button>
      </div>

      {activeTab === 'SUBSCRIPTION' ? (
        <SubscriptionView tenant={tenant} onUpdateTenant={onUpdateTenant} />
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* M-Pesa Integration */}
        <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-8 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-[#3EB344] rounded-2xl flex items-center justify-center text-white text-xl">
                <i className="fa-solid fa-mobile-screen-button"></i>
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">M-Pesa Daraja Integration</h3>
                <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">STK Push & C2B Configuration</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Active API</span>
            </div>
          </div>
          
          <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Business Shortcode / Till</label>
              <input 
                type="text" 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                value={settings.mpesaShortcode}
                onChange={e => setSettings({...settings, mpesaShortcode: e.target.value})}
                placeholder="e.g. 174379"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">LNM Passkey</label>
              <input 
                type="password" 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                value={settings.mpesaPasskey}
                onChange={e => setSettings({...settings, mpesaPasskey: e.target.value})}
                placeholder="Daraja Passkey"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Consumer Key</label>
              <input 
                type="text" 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                value={settings.mpesaConsumerKey}
                onChange={e => setSettings({...settings, mpesaConsumerKey: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Consumer Secret</label>
              <input 
                type="password" 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                value={settings.mpesaConsumerSecret}
                onChange={e => setSettings({...settings, mpesaConsumerSecret: e.target.value})}
              />
            </div>
          </div>
        </div>

        {/* Banking Details */}
        <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-8 bg-slate-50 border-b border-slate-100 flex items-center space-x-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-xl">
              <i className="fa-solid fa-building-columns"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Banking & Settlement</h3>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">Direct Bank Transfer Details</p>
            </div>
          </div>
          
          <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bank Name</label>
              <input 
                type="text" 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                value={settings.bankName}
                onChange={e => setSettings({...settings, bankName: e.target.value})}
                placeholder="e.g. Equity Bank"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Account Number</label>
              <input 
                type="text" 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                value={settings.bankAccountNumber}
                onChange={e => setSettings({...settings, bankAccountNumber: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bank Paybill (Optional)</label>
              <input 
                type="text" 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                value={settings.bankPaybill}
                onChange={e => setSettings({...settings, bankPaybill: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Weekly Welfare Fund (KES)</label>
              <input 
                type="number" 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                value={settings.welfareFundAmount}
                onChange={e => setSettings({...settings, welfareFundAmount: Number(e.target.value)})}
                placeholder="e.g. 50"
              />
              <p className="text-[10px] text-slate-400">This amount will be automatically deducted from staff weekly commissions.</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <button 
            type="submit"
            className="px-10 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-black shadow-xl shadow-slate-900/10 transition-all active:scale-95"
          >
            Update Global Settings
          </button>
        </div>
      </form>
    )}
  </div>
);
};

export default SettingsView;
