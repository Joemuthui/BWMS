
import React from 'react';
import { Branch, UserRole } from '../types';

interface HeaderProps {
  currentBranch: Branch;
  setCurrentBranch: (branch: Branch) => void;
  branches: Branch[];
  user: { role: UserRole; name: string; branchId?: string };
  onLogout: () => void;
  onMenuClick?: () => void;
}

const Header: React.FC<HeaderProps> = ({ currentBranch, setCurrentBranch, branches, user, onLogout, onMenuClick }) => {
  const isSuper = user.role === UserRole.SUPER_ADMIN;
  const isCustomer = user.role === UserRole.CUSTOMER;

  return (
    <header className="h-20 bg-white border-b border-slate-200 px-4 md:px-6 flex items-center justify-between sticky top-0 z-30 shadow-sm">
      <div className="flex items-center space-x-4 md:space-x-6">
        <button 
          onClick={onMenuClick}
          className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 text-slate-500 border border-slate-200"
        >
          <i className="fa-solid fa-bars"></i>
        </button>
        <div className="flex flex-col">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
            {isSuper ? 'Head Office Context' : isCustomer ? 'Customer Portal' : 'Branch Context'}
          </span>
          {!isCustomer && (
            isSuper ? (
              <span className="font-bold text-slate-900 text-lg leading-tight">
                Head Office
              </span>
            ) : (
              <select 
                disabled={true}
                className="bg-transparent font-bold text-slate-900 focus:outline-none text-lg opacity-70 cursor-not-allowed"
                value={currentBranch.id}
                onChange={() => {}}
              >
                <option value={currentBranch.id}>{currentBranch.name}</option>
              </select>
            )
          )}
          {isCustomer && <span className="font-bold text-slate-900 text-lg leading-tight">Welcome, {user.name}</span>}
        </div>
      </div>

      <div className="flex items-center space-x-6">
        <div className="hidden sm:flex items-center space-x-4">
           <div className="text-right">
              <p className="text-sm font-bold text-slate-900">{user.name}</p>
              <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">
                {user.role.replace('_', ' ')}
              </p>
           </div>
           <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 font-bold border border-slate-200">
             {user.name.charAt(0)}
           </div>
        </div>

        <button 
          onClick={onLogout}
          className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-all border border-slate-200"
          title="Sign Out"
        >
          <i className="fa-solid fa-right-from-bracket"></i>
        </button>
      </div>
    </header>
  );
};

export default Header;
