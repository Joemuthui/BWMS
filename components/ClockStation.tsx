
import React, { useState, useEffect } from 'react';
import { Staff, ClockEvent } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface ClockStationProps {
  staff: Staff[];
  onClockEvent: (event: ClockEvent) => void;
  clockHistory: ClockEvent[];
  branchId: string;
  tenantId: string;
}

const ClockStation: React.FC<ClockStationProps> = ({ staff, onClockEvent, clockHistory, branchId, tenantId }) => {
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleNumberClick = (num: string) => {
    if (pin.length < 4) {
      setPin(prev => prev + num);
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    setPin('');
  };

  const handleSubmit = () => {
    if (pin.length !== 4) return;

    const employee = staff.find(s => s.pin === pin);
    if (!employee) {
      setMessage({ text: 'Invalid PIN. Please try again.', type: 'error' });
      setPin('');
      setTimeout(() => setMessage(null), 3000);
      return;
    }

    // Determine if clocking in or out
    const lastEvent = [...clockHistory]
      .filter(e => e.staffId === employee.id)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];

    const type = lastEvent?.type === 'IN' ? 'OUT' : 'IN';

    const event: ClockEvent = {
      id: `clk-${Date.now()}`,
      tenantId,
      staffId: employee.id,
      branchId: branchId || employee.branchId,
      type,
      timestamp: new Date().toISOString(),
    };

    onClockEvent(event);
    setMessage({ 
      text: `${employee.name} successfully clocked ${type === 'IN' ? 'IN' : 'OUT'} at ${new Date().toLocaleTimeString()}`, 
      type: 'success' 
    });
    setPin('');
    setTimeout(() => setMessage(null), 5000);
  };

  useEffect(() => {
    if (pin.length === 4) {
      handleSubmit();
    }
  }, [pin]);

  return (
    <div className="max-w-4xl mx-auto h-full flex flex-col items-center justify-center space-y-8 p-4">
      <div className="text-center space-y-2">
        <h1 className="text-5xl font-black text-slate-900 tracking-tighter">
          {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </h1>
        <p className="text-slate-400 font-medium uppercase tracking-widest text-xs">
          {currentTime.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <div className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-100 p-8 space-y-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
        
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-50 text-slate-900 border border-slate-100 mb-2">
            <i className="fa-solid fa-fingerprint text-xl"></i>
          </div>
          <h2 className="text-xl font-bold text-slate-900">Staff Clock Station</h2>
          <p className="text-sm text-slate-400">Enter your 4-digit PIN to record your attendance</p>
        </div>

        <div className="flex justify-center space-x-4">
          {[0, 1, 2, 3].map(i => (
            <div 
              key={i} 
              className={`w-4 h-4 rounded-full transition-all duration-300 ${
                pin.length > i ? 'bg-indigo-600 scale-125 shadow-lg shadow-indigo-200' : 'bg-slate-100'
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
            <button
              key={num}
              onClick={() => handleNumberClick(num)}
              className="h-16 rounded-2xl bg-slate-50 text-slate-900 text-xl font-bold hover:bg-slate-100 active:scale-95 transition-all border border-slate-100"
            >
              {num}
            </button>
          ))}
          <button
            onClick={handleClear}
            className="h-16 rounded-2xl bg-rose-50 text-rose-600 text-xs font-bold uppercase tracking-widest hover:bg-rose-100 active:scale-95 transition-all border border-rose-100"
          >
            Clear
          </button>
          <button
            onClick={() => handleNumberClick('0')}
            className="h-16 rounded-2xl bg-slate-50 text-slate-900 text-xl font-bold hover:bg-slate-100 active:scale-95 transition-all border border-slate-100"
          >
            0
          </button>
          <button
            onClick={handleDelete}
            className="h-16 rounded-2xl bg-slate-50 text-slate-400 text-xl hover:bg-slate-100 active:scale-95 transition-all border border-slate-100"
          >
            <i className="fa-solid fa-delete-left"></i>
          </button>
        </div>

        <AnimatePresence mode="wait">
          {message && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`p-4 rounded-2xl text-center text-sm font-bold border ${
                message.type === 'success' 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                  : message.type === 'error'
                  ? 'bg-rose-50 text-rose-700 border-rose-100'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-100'
              }`}
            >
              <i className={`fa-solid ${message.type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'} mr-2`}></i>
              {message.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-between px-2">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Recent Activity</h3>
          <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Live Feed</span>
        </div>
        <div className="bg-white rounded-3xl border border-slate-100 p-2 space-y-1">
          {clockHistory.slice(0, 3).map(event => {
            const employee = staff.find(s => s.id === event.staffId);
            return (
              <div key={event.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-2xl transition-colors">
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-[10px] font-bold ${
                    event.type === 'IN' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
                  }`}>
                    {event.type}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{employee?.name}</p>
                    <p className="text-[10px] text-slate-400">{new Date(event.timestamp).toLocaleTimeString()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                    {new Date(event.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </p>
                </div>
              </div>
            );
          })}
          {clockHistory.length === 0 && (
            <div className="p-8 text-center text-slate-300 italic text-sm">
              No activity recorded today
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClockStation;
