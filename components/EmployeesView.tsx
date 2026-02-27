
import React, { useState, useMemo } from 'react';
import { Staff, Branch, UserRole, Service } from '../types';

interface EmployeesViewProps {
  staff: Staff[];
  branches: Branch[];
  services: Service[];
  onUpdateStaff: (updatedStaff: Staff) => void;
  onAddStaff: (newStaff: Staff) => void;
}

const EmployeesView: React.FC<EmployeesViewProps> = ({ staff, branches, services, onUpdateStaff, onAddStaff }) => {
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [showRelocateModal, setShowRelocateModal] = useState(false);
  const [showExpertiseModal, setShowExpertiseModal] = useState(false);
  const [showHireModal, setShowHireModal] = useState(false);

  const [showBioModal, setShowBioModal] = useState(false);
  const [localBioData, setLocalBioData] = useState<Staff | null>(null);

  // Hire New Staff state
  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    phone: '',
    role: UserRole.SERVICE_PROVIDER,
    branchId: '',
    specialties: [] as string[],
    pin: '',
  });

  // Relocation temporary states
  const [tempBranchId, setTempBranchId] = useState<string>('');
  const [tempRole, setTempRole] = useState<UserRole>(UserRole.SERVICE_PROVIDER);

  // Source of truth for categories
  const allExpertiseOptions = ['Spa', 'Aesthetic', 'Nails', 'Barber', 'Hair', 'Wellness'];

  const filteredStaff = useMemo(() => {
    return staff.filter(s => {
      const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase()) || 
                           s.role.toLowerCase().includes(search.toLowerCase());
      const matchesBranch = branchFilter === 'all' || s.branchId === branchFilter;
      return matchesSearch && matchesBranch;
    });
  }, [staff, search, branchFilter]);

  const handleHireStaff = () => {
    if (!newStaff.name || !newStaff.email) {
      alert("Please provide at least a name and email.");
      return;
    }
    const staffMember: Staff = {
      id: `s-${Date.now()}`,
      tenantId: '', // Will be set in App.tsx
      name: newStaff.name,
      email: newStaff.email,
      phone: newStaff.phone,
      role: newStaff.role,
      branchId: newStaff.branchId,
      specialties: newStaff.specialties,
      pin: newStaff.pin || Math.floor(1000 + Math.random() * 9000).toString(),
      documents: [],
    };
    onAddStaff(staffMember);
    setShowHireModal(false);
    setNewStaff({
      name: '',
      email: '',
      phone: '',
      role: UserRole.SERVICE_PROVIDER,
      branchId: '',
      specialties: [],
      pin: '',
    });
  };

  const openRelocateModal = (s: Staff) => {
    setTempBranchId(s.branchId);
    setTempRole(s.role);
    setShowRelocateModal(true);
  };

  const handleConfirmRelocation = () => {
    if (selectedStaff) {
      const updated = { 
        ...selectedStaff, 
        branchId: tempBranchId, 
        role: tempRole 
      };
      onUpdateStaff(updated);
      setShowRelocateModal(false);
      setSelectedStaff(updated);
    }
  };

  const toggleExpertise = (skill: string) => {
    if (selectedStaff) {
      const hasSkill = selectedStaff.specialties.includes(skill);
      const newSkills = hasSkill 
        ? selectedStaff.specialties.filter(s => s !== skill)
        : [...selectedStaff.specialties, skill];
      
      const updated = { ...selectedStaff, specialties: newSkills };
      onUpdateStaff(updated);
      setSelectedStaff(updated);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
             <i className="fa-solid fa-user-tie text-indigo-600"></i>
             <span>Global Workforce Directory</span>
          </h1>
          <p className="text-slate-500">Managing talent and expertise across {branches.length} locations</p>
        </div>
        <button 
          onClick={() => setShowHireModal(true)}
          className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-black shadow-lg transition-all flex items-center space-x-2"
        >
           <i className="fa-solid fa-user-plus"></i>
           <span>Hire New Staff</span>
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input 
                type="text" 
                placeholder="Search by name or role..." 
                className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <select 
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium"
              value={branchFilter}
              onChange={e => setBranchFilter(e.target.value)}
            >
              <option value="all">All Branches</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              <option value="">Head Office</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredStaff.map(s => {
              const branch = branches.find(b => b.id === s.branchId);
              return (
                <div 
                  key={s.id} 
                  onClick={() => setSelectedStaff(s)}
                  className={`bg-white p-4 rounded-2xl border transition-all cursor-pointer group ${
                    selectedStaff?.id === s.id ? 'border-indigo-600 ring-4 ring-indigo-50' : 'border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <img 
                      src={`https://picsum.photos/seed/${s.id}/80`} 
                      className="w-14 h-14 rounded-xl object-cover grayscale group-hover:grayscale-0 transition-all border border-slate-100" 
                      alt={s.name} 
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-slate-900 truncate">{s.name}</h4>
                      <div className="flex items-center space-x-2">
                        <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">{s.role.replace('_', ' ')}</p>
                        {s.specialties.length > 0 && (
                          <span className="text-[8px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full font-bold">
                            {s.specialties.length} SKILLS
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 truncate mt-1">
                        <i className="fa-solid fa-location-dot mr-1"></i>
                        {branch ? branch.name : 'Corporate Headquarters'}
                      </p>
                    </div>
                    <i className="fa-solid fa-chevron-right text-slate-200 group-hover:text-indigo-600 transition-colors"></i>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Profile Details Panel */}
        <div className="lg:w-96">
          {selectedStaff ? (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-in fade-in slide-in-from-right-4">
              <div className="h-24 bg-gradient-to-r from-indigo-600 to-indigo-800"></div>
              <div className="px-6 pb-6 relative">
                 <div className="absolute -top-12 left-6">
                    <img src={`https://picsum.photos/seed/${selectedStaff.id}/120`} className="w-24 h-24 rounded-2xl border-4 border-white shadow-lg object-cover" alt={selectedStaff.name} />
                 </div>
                 <div className="pt-16">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold text-slate-900">{selectedStaff.name}</h3>
                      <button 
                        onClick={() => setShowExpertiseModal(true)}
                        className="text-[10px] font-bold text-indigo-600 uppercase hover:underline"
                      >
                        Edit Expertise
                      </button>
                    </div>
                    <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-4">{selectedStaff.role.replace('_', ' ')}</p>
                    
                    <div className="space-y-4">
                       <div className="flex items-center space-x-3 text-slate-600 hover:text-indigo-600 transition-colors cursor-pointer group">
                          <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center border border-slate-100 group-hover:bg-indigo-50 group-hover:border-indigo-100 transition-colors">
                            <i className="fa-solid fa-envelope text-xs"></i>
                          </div>
                          <span className="text-sm font-medium">{selectedStaff.email}</span>
                       </div>
                       <div className="flex items-center space-x-3 text-slate-600 hover:text-indigo-600 transition-colors cursor-pointer group">
                          <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center border border-slate-100 group-hover:bg-indigo-50 group-hover:border-indigo-100 transition-colors">
                            <i className="fa-solid fa-phone text-xs"></i>
                          </div>
                          <span className="text-sm font-medium">{selectedStaff.phone}</span>
                       </div>
                       <div className="flex items-center space-x-3 text-slate-600 group">
                          <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center border border-slate-100 transition-colors">
                            <i className="fa-solid fa-building text-xs"></i>
                          </div>
                          <span className="text-sm font-medium">{branches.find(b => b.id === selectedStaff.branchId)?.name || 'Head Office'}</span>
                       </div>
                       <div className="flex items-center space-x-3 text-slate-600 group">
                          <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center border border-slate-100 transition-colors">
                            <i className="fa-solid fa-key text-xs"></i>
                          </div>
                          <div className="flex-1 flex items-center justify-between">
                            <span className="text-sm font-medium">PIN: {selectedStaff.pin}</span>
                            <button 
                              onClick={() => {
                                const newPin = prompt('Enter new 4-digit PIN:', selectedStaff.pin);
                                if (newPin && newPin.length === 4 && !isNaN(Number(newPin))) {
                                  onUpdateStaff({ ...selectedStaff, pin: newPin });
                                  setSelectedStaff({ ...selectedStaff, pin: newPin });
                                } else if (newPin) {
                                  alert('Invalid PIN. Must be 4 digits.');
                                }
                              }}
                              className="text-[10px] font-bold text-indigo-600 uppercase hover:underline"
                            >
                              Change
                            </button>
                          </div>
                       </div>
                    </div>

                    <div className="mt-8">
                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Professional Expertise</p>
                       <div className="flex flex-wrap gap-2">
                          {selectedStaff.specialties.length > 0 ? selectedStaff.specialties.map(spec => (
                            <span key={spec} className="px-3 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded-lg border border-indigo-100 flex items-center space-x-1">
                              <i className="fa-solid fa-check text-[8px]"></i>
                              <span>{spec}</span>
                            </span>
                          )) : (
                            <p className="text-[10px] text-slate-400 italic">No specific expertise assigned.</p>
                          )}
                       </div>
                    </div>

                    <div className="mt-8 pt-8 border-t border-slate-100 grid grid-cols-2 gap-4">
                       <button 
                        onClick={() => {
                          setLocalBioData(selectedStaff);
                          setShowBioModal(true);
                        }}
                        className="py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-black transition-all"
                       >
                         Edit Bio-Data
                       </button>
                       <button 
                        onClick={() => openRelocateModal(selectedStaff)}
                        className="py-2.5 bg-slate-50 text-slate-400 text-xs font-bold rounded-xl hover:bg-rose-50 hover:text-rose-600 border border-slate-100 transition-all"
                       >
                         Relocate / Promote
                       </button>
                    </div>
                 </div>
              </div>
            </div>
          ) : (
            <div className="h-[500px] border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center text-slate-400 space-y-4 text-center p-8">
               <i className="fa-solid fa-id-card text-5xl opacity-20"></i>
               <p className="text-sm font-medium">Select an employee to manage their regional assignment and clinical expertise.</p>
            </div>
          )}
        </div>
      </div>

      {/* Hire New Staff Modal */}
      {showHireModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-lg">Hire New Staff Member</h3>
              <button onClick={() => setShowHireModal(false)}><i className="fa-solid fa-xmark text-slate-400"></i></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Full Name</label>
                <input 
                  type="text" 
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                  placeholder="e.g. Jane Doe"
                  value={newStaff.name}
                  onChange={e => setNewStaff({...newStaff, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email Address</label>
                  <input 
                    type="email" 
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                    placeholder="jane@example.com"
                    value={newStaff.email}
                    onChange={e => setNewStaff({...newStaff, email: e.target.value})}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Phone Number</label>
                  <input 
                    type="tel" 
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                    placeholder="+1 234 567 890"
                    value={newStaff.phone}
                    onChange={e => setNewStaff({...newStaff, phone: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Professional Role</label>
                  <select 
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium"
                    value={newStaff.role}
                    onChange={e => setNewStaff({...newStaff, role: e.target.value as UserRole})}
                  >
                    <option value={UserRole.SERVICE_PROVIDER}>Service Provider</option>
                    <option value={UserRole.RECEPTIONIST}>Receptionist</option>
                    <option value={UserRole.BRANCH_MANAGER}>Branch Manager</option>
                    <option value={UserRole.INVENTORY_OFFICER}>Inventory Officer</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Assign to Branch</label>
                  <select 
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium"
                    value={newStaff.branchId}
                    onChange={e => setNewStaff({...newStaff, branchId: e.target.value})}
                  >
                    <option value="">Head Office</option>
                    {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">4-Digit PIN</label>
                  <input 
                    type="text" 
                    maxLength={4}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-mono"
                    placeholder="1234"
                    value={newStaff.pin}
                    onChange={e => {
                      const val = e.target.value.replace(/\D/g, '');
                      setNewStaff({...newStaff, pin: val});
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Professional Expertise (Categories)</label>
                <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                  {allExpertiseOptions.map(skill => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => {
                        setNewStaff(prev => ({
                          ...prev,
                          specialties: prev.specialties.includes(skill) 
                            ? prev.specialties.filter(s => s !== skill) 
                            : [...prev.specialties, skill]
                        }));
                      }}
                      className={`p-2 rounded-xl border text-[10px] font-bold transition-all text-left flex items-center justify-between ${
                        newStaff.specialties.includes(skill) 
                          ? 'bg-indigo-600 border-indigo-600 text-white' 
                          : 'bg-white border-slate-200 text-slate-500 hover:border-indigo-300'
                      }`}
                    >
                      <span>{skill}</span>
                      {newStaff.specialties.includes(skill) && <i className="fa-solid fa-check"></i>}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl">
                <p className="text-[10px] text-amber-700 leading-relaxed">
                  <i className="fa-solid fa-circle-info mr-1"></i>
                  <strong>Note:</strong> After hiring, the staff member must click <strong>"Join as Staff"</strong> on the registration page using this email address to set their password and access the dashboard.
                </p>
              </div>

              <div className="pt-4">
                <button 
                  onClick={handleHireStaff}
                  className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-500/20 transition-all active:scale-95"
                >
                  Complete Hiring Process
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expertise Management Modal */}
      {showExpertiseModal && selectedStaff && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in duration-200">
             <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">Manage Expertise</h3>
                  <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">{selectedStaff.name}</p>
                </div>
                <button onClick={() => setShowExpertiseModal(false)}><i className="fa-solid fa-xmark text-slate-400"></i></button>
             </div>
             <div className="p-6 space-y-3">
                <p className="text-xs text-slate-500 mb-4">Toggle the categories this employee is qualified to perform. This will affect their eligibility in the schedule and POS.</p>
                <div className="grid grid-cols-2 gap-2">
                  {allExpertiseOptions.map(skill => {
                    const isActive = selectedStaff.specialties.includes(skill);
                    return (
                      <button 
                        key={skill}
                        onClick={() => toggleExpertise(skill)}
                        className={`p-3 rounded-xl border text-xs font-bold transition-all text-left flex items-center justify-between ${
                          isActive 
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' 
                            : 'bg-white border-slate-200 text-slate-400 hover:border-indigo-300'
                        }`}
                      >
                        <span>{skill}</span>
                        {isActive && <i className="fa-solid fa-check text-[10px]"></i>}
                      </button>
                    );
                  })}
                </div>
                <button 
                  onClick={() => setShowExpertiseModal(false)}
                  className="w-full mt-4 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-black transition-all"
                >
                  Save Expertise
                </button>
             </div>
          </div>
        </div>
      )}

      {showBioModal && localBioData && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[80] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">Employee Bio-Data & Compliance</h3>
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">{localBioData.name}</p>
              </div>
              <button onClick={() => setShowBioModal(false)}><i className="fa-solid fa-xmark text-slate-400"></i></button>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div className="space-y-4">
                <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Financial Details</p>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Bank Name</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                      value={localBioData.bankName || ''}
                      onChange={e => setLocalBioData({...localBioData, bankName: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Account Number</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                      value={localBioData.bankAccountNumber || ''}
                      onChange={e => setLocalBioData({...localBioData, bankAccountNumber: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">KRA PIN (for 5% withholding)</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                      value={localBioData.kraPin || ''}
                      onChange={e => setLocalBioData({...localBioData, kraPin: e.target.value})}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Next of Kin</p>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Full Name</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                      value={localBioData.nextOfKinName || ''}
                      onChange={e => setLocalBioData({...localBioData, nextOfKinName: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Phone Number</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                      value={localBioData.nextOfKinPhone || ''}
                      onChange={e => setLocalBioData({...localBioData, nextOfKinPhone: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Relationship</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                      value={localBioData.nextOfKinRelationship || ''}
                      onChange={e => setLocalBioData({...localBioData, nextOfKinRelationship: e.target.value})}
                    />
                  </div>
                </div>
              </div>

              <div className="md:col-span-2 space-y-4 pt-4 border-t border-slate-100">
                <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">Performance & Targets</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Hourly Rate (KES)</label>
                    <input 
                      type="number" 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                      value={localBioData.hourlyRate || 0}
                      onChange={e => setLocalBioData({...localBioData, hourlyRate: Number(e.target.value)})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Daily Revenue Target (KES)</label>
                    <input 
                      type="number" 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                      value={localBioData.dailyTarget || 0}
                      onChange={e => setLocalBioData({...localBioData, dailyTarget: Number(e.target.value)})}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="p-6 bg-slate-50 border-t border-slate-100">
              <button 
                onClick={() => {
                  onUpdateStaff(localBioData);
                  setShowBioModal(false);
                }}
                className="w-full py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all"
              >
                Save Bio-Data
              </button>
            </div>
          </div>
        </div>
      )}
      {showRelocateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in duration-200">
             <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-900">Relocation & Role Assignment</h3>
                <button onClick={() => setShowRelocateModal(false)}><i className="fa-solid fa-xmark text-slate-400"></i></button>
             </div>
             <div className="p-6 space-y-6">
                <div className="flex items-center space-x-3 p-3 bg-indigo-50 rounded-xl border border-indigo-100">
                  <img src={`https://picsum.photos/seed/${selectedStaff?.id}/40`} className="w-10 h-10 rounded-lg shadow-sm" />
                  <div>
                    <p className="text-sm font-bold text-indigo-900">{selectedStaff?.name}</p>
                    <p className="text-[10px] text-indigo-600 uppercase font-bold tracking-widest">Global Talent Mobility</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">1. Set Destination Branch</p>
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    <button 
                      onClick={() => setTempBranchId('')}
                      className={`w-full p-3 text-left border rounded-xl text-sm font-medium flex items-center justify-between transition-all ${
                        tempBranchId === '' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-100 hover:bg-slate-50 text-slate-600'
                      }`}
                    >
                      <span className="flex items-center"><i className="fa-solid fa-building-shield mr-2 opacity-50"></i> Corporate HQ</span>
                      {tempBranchId === '' && <i className="fa-solid fa-check-circle text-indigo-600"></i>}
                    </button>
                    {branches.map(b => (
                      <button 
                        key={b.id}
                        onClick={() => setTempBranchId(b.id)}
                        className={`w-full p-3 text-left border rounded-xl text-sm font-medium flex items-center justify-between transition-all ${
                          tempBranchId === b.id ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-100 hover:bg-slate-50 text-slate-600'
                        }`}
                      >
                        <span className="flex items-center"><i className="fa-solid fa-location-dot mr-2 opacity-50"></i> {b.name}</span>
                        {tempBranchId === b.id && <i className="fa-solid fa-check-circle text-indigo-600"></i>}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">2. Assign Professional Role</p>
                  <div className="grid grid-cols-1 gap-2">
                    {[UserRole.BRANCH_MANAGER, UserRole.RECEPTIONIST, UserRole.SERVICE_PROVIDER, UserRole.INVENTORY_OFFICER].map(role => (
                      <button 
                        key={role}
                        onClick={() => setTempRole(role)}
                        className={`p-3 text-left border rounded-xl text-xs font-bold transition-all flex items-center justify-between ${
                          tempRole === role ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-100 hover:bg-slate-50 text-slate-500'
                        }`}
                      >
                        <span>{role.replace('_', ' ')}</span>
                        {tempRole === role && <i className="fa-solid fa-circle-dot text-indigo-600"></i>}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <button 
                    onClick={handleConfirmRelocation}
                    className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-500/20 transition-all active:scale-95"
                  >
                    Confirm Relocation & Role
                  </button>
                </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeesView;
