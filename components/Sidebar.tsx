
import React, { useState } from 'react';
import { UserRole } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface SidebarProps {
  activeView: string;
  setActiveView: (view: any) => void;
  isSuperAdmin: boolean;
  isCustomer: boolean;
  role?: UserRole;
  tenantName?: string;
  plan?: string;
}

const Sidebar: React.FC<SidebarProps> = ({ activeView, setActiveView, isSuperAdmin, isCustomer, role, tenantName, plan }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const isManager = role === UserRole.BRANCH_MANAGER;

  const menuItems = isCustomer ? [
    { id: 'portal', label: 'My Dashboard', icon: 'fa-house-user' },
    { id: 'history', label: 'Visit History', icon: 'fa-clock-rotate-left' },
    { id: 'wallet', label: 'Wallet & Points', icon: 'fa-wallet' },
    { id: 'settings', label: 'My Profile', icon: 'fa-user-gear' },
  ] : [
    { id: 'dashboard', label: 'Dashboard', icon: 'fa-chart-pie' },
    { id: 'history', label: 'History', icon: 'fa-clock-rotate-left' },
    ...(!isSuperAdmin ? [
      { id: 'frontdesk', label: 'Front Desk', icon: 'fa-bell-concierge' },
      { id: 'calendar', label: 'Schedule', icon: 'fa-calendar-days' },
      { id: 'pos', label: 'POS Checkout', icon: 'fa-cash-register' }
    ] : []),
    ...(isSuperAdmin ? [
      { id: 'branches', label: 'Branches', icon: 'fa-network-wired' },
      { id: 'employees', label: 'Employees', icon: 'fa-user-tie' },
      { id: 'services', label: 'Services', icon: 'fa-hand-sparkles' },
      ...(plan !== 'BASIC' ? [{ id: 'promotions', label: 'Global Promotions', icon: 'fa-tags' }] : []),
      { id: 'settings', label: 'Settings', icon: 'fa-gears' }
    ] : []),
    ...(isSuperAdmin ? [
      { id: 'subscription', label: 'Subscription', icon: 'fa-crown' }
    ] : []),
    { id: 'customers', label: 'Customers', icon: 'fa-users' },
    { id: 'inventory', label: isSuperAdmin ? 'Master Inventory' : 'Stock Requests', icon: 'fa-box-open' },
    ...(isSuperAdmin || isManager ? [
      { id: 'commissions', label: 'Commissions', icon: 'fa-file-invoice-dollar' },
      { id: 'payroll', label: 'Payroll', icon: 'fa-money-check-dollar' }
    ] : []),
    { id: 'clockstation', label: 'Clock Station', icon: 'fa-fingerprint' },
  ];

  return (
    <motion.aside 
      initial={false}
      animate={{ width: isCollapsed ? '80px' : '260px' }}
      className="hidden lg:flex flex-col bg-slate-900 text-slate-300 border-r border-slate-800 relative transition-all duration-300 ease-in-out"
    >
      <div className={`p-6 flex items-center border-b border-slate-800 ${isCollapsed ? 'justify-center' : 'space-x-3'}`}>
        <div className="w-10 h-10 bg-indigo-600 rounded-lg flex-shrink-0 flex items-center justify-center text-white text-xl font-bold">
          B
        </div>
        {!isCollapsed && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col overflow-hidden"
          >
            <span className="text-lg font-bold text-white tracking-tight whitespace-nowrap">
              {tenantName || 'BWMS Pro'}
            </span>
            <span className="text-[10px] font-medium text-slate-500 uppercase tracking-widest">
              Management System
            </span>
          </motion.div>
        )}
      </div>
      
      <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto custom-scrollbar">
        {menuItems.map((item: any) => (
          <button
            key={item.id}
            onClick={() => setActiveView(item.id)}
            title={isCollapsed ? item.label : ''}
            className={`w-full flex items-center px-4 py-3 rounded-xl transition-all group ${
              isCollapsed ? 'justify-center' : 'space-x-3'
            } ${
              activeView === item.id 
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <i className={`fa-solid ${item.icon} w-5 flex-shrink-0 text-center`}></i>
            {!isCollapsed && (
              <motion.span 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="font-medium whitespace-nowrap"
              >
                {item.label}
              </motion.span>
            )}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className={`flex items-center p-3 bg-slate-800 rounded-xl ${isCollapsed ? 'justify-center' : 'space-x-3'}`}>
          <img 
            src={`https://picsum.photos/seed/${isCustomer ? 'cust' : isSuperAdmin ? 'hq' : 'admin'}/40`} 
            alt="Avatar" 
            className="w-8 h-8 rounded-full border-2 border-slate-700 flex-shrink-0" 
          />
          {!isCollapsed && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 min-w-0"
            >
              <p className="text-sm font-semibold text-white truncate">{isCustomer ? 'Alice Cooper' : isSuperAdmin ? 'HQ Admin' : 'Branch Mgr'}</p>
              <p className="text-xs text-slate-400 truncate">{isCustomer ? 'Premium Customer' : isSuperAdmin ? 'Head Office' : 'Branch Node'}</p>
            </motion.div>
          )}
        </div>
      </div>

      {/* Collapse Toggle Button */}
      <button 
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-20 w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-indigo-500 transition-colors z-50"
      >
        <i className={`fa-solid ${isCollapsed ? 'fa-chevron-right' : 'fa-chevron-left'} text-[10px]`}></i>
      </button>
    </motion.aside>
  );
};

export default Sidebar;
