
import React, { useState } from 'react';
import { UserRole } from '../types';
import { supabase } from '../services/supabase';

interface RegisterProps {
  onLogin: (session: { role: UserRole; id: string; tenantId: string; branchId?: string; name: string }) => void;
  onBackToLogin: () => void;
}

const Register: React.FC<RegisterProps> = ({ onLogin, onBackToLogin }) => {
  const [mode, setMode] = useState<'business' | 'staff'>('business');
  const [businessName, setBusinessName] = useState('');
  const [adminName, setAdminName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [plan, setPlan] = useState<'BASIC' | 'PRO' | 'ENTERPRISE'>('BASIC');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const plans = [
    { id: 'BASIC', name: 'Basic', price: 'Free', branches: '1 Branch', features: ['Core POS', 'Inventory', '1 Branch'] },
    { id: 'PRO', name: 'Pro', price: '$49/mo', branches: 'Up to 10 Branches', features: ['Multi-branch', '10 Branches'] },
    { id: 'ENTERPRISE', name: 'Enterprise', price: 'Custom', branches: 'Unlimited', features: ['White-label', 'API Access', 'Unlimited Branches'] },
  ];

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      if (mode === 'business') {
        // 1. Create Tenant First (so we have the ID for metadata)
        const { data: tenantData, error: tenantError } = await supabase
          .from('tenants')
          .insert([{ 
            name: businessName, 
            plan: plan
          }])
          .select()
          .single();

        if (tenantError) throw tenantError;

        // 2. Create Head Office Branch
        const { data: branchData, error: branchError } = await supabase
          .from('branches')
          .insert([{ 
            tenant_id: tenantData.id, 
            name: 'Head Office', 
            location: 'Main Location',
            is_active: true,
            type: 'SERVICE'
          }])
          .select()
          .single();

        if (branchError) throw branchError;

        // 3. Sign up user with metadata
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              tenant_id: tenantData.id,
              branch_id: branchData.id,
              role: UserRole.SUPER_ADMIN,
              name: adminName
            }
          }
        });

        if (authError) throw authError;
        if (!authData.user) throw new Error('Registration failed');

        // 4. Create Profile manually (only if session exists / verification is OFF)
        if (authData.session) {
          const { error: profileError } = await supabase
            .from('profiles')
            .insert([{
              id: authData.user.id,
              tenant_id: tenantData.id,
              branch_id: branchData.id,
              role: UserRole.SUPER_ADMIN,
              name: adminName
            }]);

          if (profileError) {
            console.warn('Manual profile creation failed (might be handled by trigger):', profileError);
          }

          onLogin({
            role: UserRole.SUPER_ADMIN,
            id: authData.user.id,
            tenantId: tenantData.id,
            branchId: branchData.id,
            name: adminName
          });
        } else {
          setError('Success! Please check your email to verify your account before signing in.');
          setIsLoading(false);
        }
      } else {
        // Staff Joining Mode
        // 1. Check if staff record exists
        const { data: staffRecord, error: staffError } = await supabase
          .from('staff')
          .select('*')
          .eq('email', email)
          .single();

        if (staffError || !staffRecord) {
          throw new Error('No staff record found for this email. Please contact your administrator.');
        }

        // 2. Sign up staff member
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              tenant_id: staffRecord.tenant_id,
              branch_id: staffRecord.branch_id,
              role: staffRecord.role,
              name: staffRecord.name
            }
          }
        });

        if (authError) throw authError;
        if (!authData.user) throw new Error('Registration failed');

        if (authData.session) {
          // 3. Create Profile
          const { error: profileError } = await supabase
            .from('profiles')
            .insert([{
              id: authData.user.id,
              tenant_id: staffRecord.tenant_id,
              branch_id: staffRecord.branch_id,
              role: staffRecord.role,
              name: staffRecord.name
            }]);

          if (profileError) {
            console.warn('Manual profile creation failed:', profileError);
          }

          onLogin({
            role: staffRecord.role as UserRole,
            id: authData.user.id,
            tenantId: staffRecord.tenant_id,
            branchId: staffRecord.branch_id,
            name: staffRecord.name
          });
        } else {
          setError('Success! Please check your email to verify your account before signing in.');
          setIsLoading(false);
        }
      }

    } catch (err: any) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8 bg-white p-10 rounded-3xl shadow-2xl">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-600 rounded-2xl text-white text-3xl font-bold mb-6">
            B
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            {mode === 'business' ? 'Register Business' : 'Join as Staff'}
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {mode === 'business' 
              ? 'Start managing your wellness empire' 
              : 'Access your workspace and start serving customers'}
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="flex p-1 bg-slate-100 rounded-xl">
          <button 
            onClick={() => setMode('business')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${mode === 'business' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Business Owner
          </button>
          <button 
            onClick={() => setMode('staff')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${mode === 'staff' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Staff Member
          </button>
        </div>

        <form className="mt-8 space-y-4" onSubmit={handleRegister}>
          {error && (
            <div className={`p-3 rounded-xl text-xs font-bold border flex items-center space-x-2 ${error.includes('Success') ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
              <i className={`fa-solid ${error.includes('Success') ? 'fa-circle-check' : 'fa-triangle-exclamation'}`}></i>
              <span>{error}</span>
            </div>
          )}
          
          <div className="space-y-3">
            {mode === 'business' && (
              <>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Business Name</label>
                  <input
                    type="text"
                    required
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="e.g. Serenity Spa HQ"
                    value={businessName}
                    onChange={e => setBusinessName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Your Name</label>
                  <input
                    type="text"
                    required
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="Admin Name"
                    value={adminName}
                    onChange={e => setAdminName(e.target.value)}
                  />
                </div>
              </>
            )}
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Email Address</label>
              <input
                type="email"
                required
                className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder={mode === 'business' ? "admin@business.com" : "your.email@company.com"}
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Password</label>
              <input
                type="password"
                required
                className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>
          </div>

          {mode === 'business' && (
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Select Plan</label>
              <div className="grid grid-cols-1 gap-3">
                {plans.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlan(p.id as any)}
                    className={`text-left p-4 rounded-2xl border-2 transition-all ${
                      plan === p.id 
                        ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-600 ring-offset-2' 
                        : 'border-slate-100 bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-slate-900">{p.name}</span>
                      <span className="text-xs font-bold text-indigo-600 bg-white px-2 py-1 rounded-lg border border-indigo-100">{p.price}</span>
                    </div>
                    <p className="text-xs text-slate-500">{p.branches} • {p.features.join(', ')}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex justify-center py-4 px-4 border border-transparent rounded-xl shadow-lg shadow-indigo-500/20 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50"
          >
            {isLoading ? <i className="fa-solid fa-circle-notch fa-spin"></i> : (mode === 'business' ? 'Create Account' : 'Join Workspace')}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={onBackToLogin}
            className="text-sm font-bold text-indigo-600 hover:text-indigo-500 transition-colors"
          >
            Already have an account? Sign In
          </button>
        </div>
      </div>
    </div>
  );
};

export default Register;
