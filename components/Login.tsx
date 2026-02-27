
import React, { useState } from 'react';
import { UserRole } from '../types';
import { supabase } from '../services/supabase';

interface LoginProps {
  onLogin: (session: { role: UserRole; id: string; tenantId: string; branchId?: string; name: string }) => void;
  onRegister: () => void;
}

const Login: React.FC<LoginProps> = ({ onLogin, onRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) throw resetError;
      setResetSent(true);
    } catch (err: any) {
      setError(err.message || 'Failed to send reset email.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) throw authError;

      if (data.user) {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();

        if (profileError) throw profileError;

        onLogin({
          role: profile.role as UserRole,
          id: profile.id,
          tenantId: profile.tenant_id,
          branchId: profile.branch_id,
          name: profile.name
        });
      }
    } catch (err: any) {
      setError(err.message || 'Failed to sign in. Please check your credentials.');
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
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">BWMS Pro</h2>
          <p className="mt-2 text-sm text-slate-500">Wellness Management Simplified</p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={isResetting ? handleForgotPassword : handleLogin}>
          {error && (
            <div className="bg-rose-50 text-rose-600 p-3 rounded-xl text-xs font-bold border border-rose-100 flex items-center space-x-2 animate-in slide-in-from-top-2">
              <i className="fa-solid fa-triangle-exclamation"></i>
              <span>{error}</span>
            </div>
          )}

          {resetSent ? (
            <div className="bg-emerald-50 text-emerald-600 p-4 rounded-2xl border border-emerald-100 text-center animate-in zoom-in-95">
              <i className="fa-solid fa-paper-plane text-2xl mb-2"></i>
              <p className="text-sm font-bold">Reset link sent!</p>
              <p className="text-xs mt-1">Check your email to set your password.</p>
              <button 
                type="button"
                onClick={() => { setIsResetting(false); setResetSent(false); }}
                className="mt-4 text-xs font-bold text-emerald-700 underline"
              >
                Back to Sign In
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Email Address</label>
                  <input
                    type="email"
                    required
                    className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                    placeholder="name@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>
                {!isResetting && (
                  <div>
                    <div className="flex justify-between items-center ml-1">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Password</label>
                      <button 
                        type="button"
                        onClick={() => setIsResetting(true)}
                        className="text-[10px] font-bold text-indigo-600 hover:underline uppercase tracking-widest"
                      >
                        Forgot?
                      </button>
                    </div>
                    <input
                      type="password"
                      required
                      className="w-full mt-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                      placeholder="••••••••"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex justify-center py-4 px-4 border border-transparent rounded-xl shadow-lg shadow-indigo-500/20 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all active:scale-95 disabled:opacity-50"
                >
                  {isLoading ? (
                    <i className="fa-solid fa-circle-notch fa-spin"></i>
                  ) : (
                    isResetting ? 'Send Reset Link' : 'Sign In'
                  )}
                </button>
                {isResetting && (
                  <button 
                    type="button"
                    onClick={() => setIsResetting(false)}
                    className="w-full text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </>
          )}
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={onRegister}
            className="text-sm font-bold text-indigo-600 hover:text-indigo-500 transition-colors"
          >
            New here? Create a business account
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;
