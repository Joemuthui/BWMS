
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BRANCHES, 
  SERVICES, 
  STAFF, 
  PRODUCTS, 
  CUSTOMERS,
  TENANTS,
  MOCK_INVOICES,
  MOCK_COMMISSIONS
} from './constants';
import { supabase } from './services/supabase';
import ClockStation from './components/ClockStation';
import SettingsView from './components/SettingsView';
import PublicPaymentPortal from './components/PublicPaymentPortal';
import { 
  Branch, 
  UserRole, 
  BookingStatus, 
  Appointment, 
  Invoice, 
  CommissionEntry, 
  Product, 
  StockRequest,
  Customer,
  Staff,
  Service,
  Promotion,
  CheckInSession,
  ClockEvent,
  Tenant,
  FineReward
} from './types';
import Dashboard from './components/Dashboard';
import CalendarView from './components/CalendarView';
import POSView from './components/POSView';
import InventoryView from './components/InventoryView';
import CustomerCRM from './components/CustomerCRM';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import CustomerPortal from './components/CustomerPortal';
import Login from './components/Login';
import Register from './components/Register';
import BranchesView from './components/BranchesView';
import EmployeesView from './components/EmployeesView';
import { PayrollView } from './components/PayrollView';
import ServicesView from './components/ServicesView';
import PromotionsView from './components/PromotionsView';
import FrontDeskView from './components/FrontDeskView';
import ResetPassword from './components/ResetPassword';
import SubscriptionView from './components/SubscriptionView';
import CommissionsView from './components/CommissionsView';
import HistoryView from './components/HistoryView';

const App: React.FC = () => {
  // Auth State
  const [userSession, setUserSession] = useState<{
    role: UserRole;
    id: string;
    tenantId: string;
    branchId?: string;
    name: string;
  } | null>(null);

  // Business State
  const [branches, setBranches] = useState<Branch[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [currentBranch, setCurrentBranch] = useState<Branch | null>(null);
  const [activeView, setActiveView] = useState<'dashboard' | 'calendar' | 'pos' | 'inventory' | 'customers' | 'requests' | 'portal' | 'branches' | 'employees' | 'services' | 'promotions' | 'frontdesk' | 'commissions' | 'history' | 'settings' | 'subscription' | 'payroll'>('dashboard');
  
  // State for automatic checkout navigation
  const [autoSelectCustomerId, setAutoSelectCustomerId] = useState<string | null>(null);

  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const [checkInSessions, setCheckInSessions] = useState<CheckInSession[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [commissions, setCommissions] = useState<CommissionEntry[]>([]);
  const [masterStock, setMasterStock] = useState<Product[]>([]);
  const [stockRequests, setStockRequests] = useState<StockRequest[]>([]);
  const [customerList, setCustomerList] = useState<Customer[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [serviceCatalog, setServiceCatalog] = useState<Service[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [clockHistory, setClockHistory] = useState<ClockEvent[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);

  // Auth Check
  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        // In a real app, we'd fetch the user profile from a 'profiles' table
        // For now, we'll map the Supabase user to our session structure
        // This is a simplification for the demo
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (profile) {
          setUserSession({
            id: profile.id,
            role: profile.role as UserRole,
            tenantId: profile.tenant_id,
            branchId: profile.branch_id,
            name: profile.name
          });
        } else if (session.user.email) {
          // Check if this user was onboarded as staff
          const { data: staffRecord } = await supabase
            .from('staff')
            .select('*')
            .eq('email', session.user.email)
            .single();

          if (staffRecord) {
            // Create profile for onboarded staff
            const { data: newProfile, error: profileError } = await supabase
              .from('profiles')
              .insert([{
                id: session.user.id,
                tenant_id: staffRecord.tenant_id,
                branch_id: staffRecord.branch_id,
                role: staffRecord.role,
                name: staffRecord.name
              }])
              .select()
              .single();

            if (newProfile) {
              setUserSession({
                id: newProfile.id,
                role: newProfile.role as UserRole,
                tenantId: newProfile.tenant_id,
                branchId: newProfile.branch_id,
                name: newProfile.name
              });
            }
          }
        }
      }
      setIsInitialLoading(false);
    };

    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setUserSession(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch Data from Supabase
  const fetchData = useCallback(async (tenantId: string) => {
    const [
      { data: tenantsData },
      { data: branchesData },
      { data: servicesData },
      { data: branchConfigsData },
      { data: staffData },
      { data: customersData },
      { data: appointmentsData },
      { data: invoicesData },
      { data: productsData },
      { data: promotionsData },
      { data: commissionsData },
      { data: stockRequestsData },
      { data: clockEventsData },
      { data: welfareData },
      { data: finesData }
    ] = await Promise.all([
      supabase.from('tenants').select('*'),
      supabase.from('branches').select('*').eq('tenant_id', tenantId),
      supabase.from('services').select('*').eq('tenant_id', tenantId),
      supabase.from('branch_service_configs').select('*').eq('tenant_id', tenantId),
      supabase.from('staff').select('*').eq('tenant_id', tenantId),
      supabase.from('customers').select('*').eq('tenant_id', tenantId),
      supabase.from('appointments').select('*').eq('tenant_id', tenantId),
      supabase.from('invoices').select('*').eq('tenant_id', tenantId),
      supabase.from('products').select('*').eq('tenant_id', tenantId),
      supabase.from('promotions').select('*').eq('tenant_id', tenantId),
      supabase.from('commissions').select('*').eq('tenant_id', tenantId),
      supabase.from('stock_requests').select('*').eq('tenant_id', tenantId),
      supabase.from('clock_events').select('*').eq('tenant_id', tenantId),
      supabase.from('welfare_deductions').select('*').eq('tenant_id', tenantId),
      supabase.from('fines_rewards').select('*').eq('tenant_id', tenantId)
    ]);

    if (tenantsData) setTenants(tenantsData.map((t: any) => ({
      id: t.id,
      name: t.name,
      domain: t.domain,
      plan: t.plan,
      createdAt: t.created_at,
      paymentSettings: t.payment_settings
    })));

    if (branchesData) {
      const mappedBranches = branchesData.map((b: any) => ({
        id: b.id,
        tenantId: b.tenant_id,
        name: b.name,
        location: b.location,
        phone: b.phone,
        serviceCategories: b.service_categories || [],
        type: b.type || 'SERVICE',
        isActive: b.is_active ?? true
      }));
      setBranches(mappedBranches);
      if (mappedBranches.length > 0 && !currentBranch) {
        setCurrentBranch(mappedBranches[0]);
      }
    }

    const configs = (branchConfigsData || []).map((c: any) => ({
      id: c.id,
      tenantId: c.tenant_id,
      branchId: c.branch_id,
      serviceId: c.service_id,
      price: c.price,
      commissionRate: c.commission_rate,
      isEnabled: c.is_enabled
    }));

    if (servicesData) setServiceCatalog(servicesData.map((s: any) => ({
      id: s.id,
      tenantId: s.tenant_id,
      name: s.name,
      category: s.category,
      duration: s.duration,
      price: s.price,
      commissionRate: s.commission_rate,
      consumables: s.consumables || [],
      isEnabled: s.is_enabled ?? true,
      description: s.description,
      branchConfigs: configs.filter(c => c.serviceId === s.id)
    })));

    if (staffData) {
      setStaffList(staffData.map((s: any) => ({
        id: s.id,
        tenantId: s.tenant_id,
        name: s.name,
        email: s.email,
        phone: s.phone,
        role: s.role,
        branchId: s.branch_id,
        specialties: s.specialties || [],
        pin: s.pin,
        bankName: s.bank_name,
        bankAccountNumber: s.bank_account_number,
        kraPin: s.kra_pin,
        nextOfKinName: s.next_of_kin_name,
        nextOfKinPhone: s.next_of_kin_phone,
        nextOfKinRelationship: s.next_of_kin_relationship,
        documents: s.documents || [],
        hourlyRate: s.hourly_rate,
        dailyTarget: s.daily_target
      })));
    }

    if (customersData) setCustomerList(customersData.map((c: any) => ({
      id: c.id,
      tenantId: c.tenant_id,
      name: c.name,
      phone: c.phone,
      email: c.email,
      dob: c.dob,
      visits: c.visits || 0,
      totalSpent: c.total_spent || 0,
      tags: c.tags || [],
      walletBalance: c.wallet_balance || 0,
      loyaltyPoints: c.loyalty_points || 0,
      preferredStaffId: c.preferred_staff_id,
      notes: c.notes
    })));

    if (appointmentsData) setAppointments(appointmentsData.map((a: any) => ({
      id: a.id,
      tenantId: a.tenant_id,
      branchId: a.branch_id,
      customerId: a.customer_id,
      serviceId: a.service_id,
      staffAssignments: a.staff_assignments || [],
      startTime: a.start_time,
      status: a.status,
      notes: a.notes,
      deposit: a.deposit || 0,
      reminderSent: a.reminder_sent
    })));

    if (productsData) setMasterStock(productsData.map((p: any) => ({
      id: p.id,
      tenantId: p.tenant_id,
      branchId: p.branch_id,
      name: p.name,
      category: p.category,
      sku: p.sku,
      price: p.price,
      costPrice: p.cost_price,
      stock: p.stock,
      reorderLevel: p.reorder_level
    })));

    if (invoicesData) setInvoices(invoicesData.map((i: any) => ({
      id: i.id,
      tenantId: i.tenant_id,
      customerId: i.customer_id,
      branchId: i.branch_id,
      items: i.items || [],
      subtotal: i.subtotal,
      discount: i.discount || 0,
      tax: i.tax || 0,
      total: i.total,
      paymentMethod: i.payment_method,
      paymentStatus: i.payment_status,
      createdAt: i.created_at,
      checkInTime: i.check_in_time,
      checkOutTime: i.check_out_time,
      depositApplied: i.deposit_applied || 0,
      walletApplied: i.wallet_applied || 0,
      pointsApplied: i.points_applied || 0,
      promoCode: i.promo_code,
      feedback: i.feedback
    })));

    if (promotionsData) setPromotions(promotionsData.map((p: any) => ({
      id: p.id,
      tenantId: p.tenant_id,
      name: p.name,
      description: p.description,
      code: p.code,
      discountType: p.discount_type,
      discountValue: p.discount_value,
      targetType: p.target_type,
      targetId: p.target_id,
      branchId: p.branch_id,
      isActive: p.is_active,
      startDate: p.start_date,
      endDate: p.end_date
    })));

    if (commissionsData) setCommissions(commissionsData.map((c: any) => ({
      id: c.id,
      tenantId: c.tenant_id,
      staffId: c.staff_id,
      invoiceId: c.invoice_id,
      amount: c.amount,
      status: c.status,
      createdAt: c.created_at,
      payoutType: c.payout_type || 'weekly'
    })));

    if (stockRequestsData) setStockRequests(stockRequestsData.map((s: any) => ({
      id: s.id,
      tenantId: s.tenant_id,
      branchId: s.branch_id,
      productId: s.product_id,
      quantity: s.quantity,
      status: s.status,
      createdAt: s.created_at,
      note: s.note
    })));

    if (clockEventsData) setClockHistory(clockEventsData.map((e: any) => ({
      id: e.id,
      tenantId: e.tenant_id,
      staffId: e.staff_id,
      branchId: e.branch_id,
      type: e.type,
      timestamp: e.created_at
    })));
  }, [currentBranch]);

  useEffect(() => {
    if (!userSession) return;
    fetchData(userSession.tenantId);
  }, [userSession, fetchData]);

  // Computed data - Scoped to Tenant
  const isPlatformAdmin = userSession?.role === UserRole.PLATFORM_ADMIN;
  const isSuperAdmin = userSession?.role === UserRole.SUPER_ADMIN;
  const isCustomer = userSession?.role === UserRole.CUSTOMER;

  // Reset activeView on login
  useEffect(() => {
    if (userSession) {
      setActiveView(userSession.role === UserRole.CUSTOMER ? 'portal' : 'dashboard');
    }
  }, [userSession?.id]);

  // Enforce view access
  useEffect(() => {
    if (!userSession) return;
    
    const isHQ = userSession.role === UserRole.SUPER_ADMIN || userSession.role === UserRole.PLATFORM_ADMIN;
    const branchSpecificViews = ['frontdesk', 'calendar', 'pos', 'clockstation'];
    const allowedHQViews = ['dashboard', 'history', 'branches', 'employees', 'services', 'promotions', 'inventory', 'customers', 'commissions', 'clockstation', 'settings', 'subscription'];
    
    if (isHQ && branchSpecificViews.includes(activeView) && !allowedHQViews.includes(activeView)) {
      setActiveView('dashboard');
    }
    
    if (userSession.role === UserRole.CUSTOMER) {
      const allowedCustomerViews = ['portal', 'history', 'wallet', 'settings'];
      if (!allowedCustomerViews.includes(activeView)) {
        setActiveView('portal');
      }
    }
  }, [activeView, userSession]);

  const activeTenant = useMemo(() => 
    tenants.find(t => t.id === userSession?.tenantId),
  [tenants, userSession]);

  const tenantBranches = useMemo(() => 
    branches.filter(b => b.tenantId === userSession?.tenantId),
  [branches, userSession]);

  const tenantServices = useMemo(() => {
    const base = serviceCatalog.filter(s => s.tenantId === userSession?.tenantId);
    
    // If Super Admin or Platform Admin, show master prices in the catalog
    if (isSuperAdmin || isPlatformAdmin) return base;

    // Apply branch overrides for Branch Managers, Staff, and Customers
    const branchId = userSession?.branchId || currentBranch?.id;
    const mapped = base.map(s => {
      const config = s.branchConfigs?.find(c => c.branchId === branchId);
      if (config) {
        return {
          ...s,
          price: config.price,
          commissionRate: config.commissionRate,
          isEnabled: config.isEnabled
        };
      }
      return s;
    });

    if (isCustomer) return mapped;
    
    const branch = branches.find(b => b.id === branchId);
    if (!branch) return mapped;
    return mapped.filter(s => branch.serviceCategories.includes(s.category));
  }, [serviceCatalog, userSession, branches, isSuperAdmin, isPlatformAdmin, isCustomer, currentBranch]);

  const tenantProducts = useMemo(() => {
    const base = masterStock.filter(p => p.tenantId === userSession?.tenantId);
    if (isSuperAdmin || isPlatformAdmin) return base.filter(p => !p.branchId);
    return base.filter(p => p.branchId === userSession?.branchId);
  }, [masterStock, userSession, isSuperAdmin, isPlatformAdmin]);

  const tenantCustomers = useMemo(() => 
    customerList.filter(c => c.tenantId === userSession?.tenantId),
  [customerList, userSession]);

  const tenantStaff = useMemo(() => 
    staffList.filter(s => s.tenantId === userSession?.tenantId),
  [staffList, userSession]);

  const tenantPromotions = useMemo(() => 
    promotions.filter(p => p.tenantId === userSession?.tenantId),
  [promotions, userSession]);

  const tenantAppointments = useMemo(() => 
    appointments.filter(a => a.tenantId === userSession?.tenantId),
  [appointments, userSession]);

  const branchAppointments = useMemo(() => {
    if (isCustomer) return tenantAppointments.filter(a => a.customerId === userSession?.id);
    if (isSuperAdmin || isPlatformAdmin) return tenantAppointments;
    return tenantAppointments.filter(a => a.branchId === userSession?.branchId);
  }, [tenantAppointments, userSession, isSuperAdmin, isCustomer, isPlatformAdmin]);

  const activeCustomer = useMemo(() => 
    tenantCustomers.find(c => c.id === userSession?.id) || tenantCustomers[0], 
  [tenantCustomers, userSession]);

  // Actions
  const handleUpdateStaff = async (updatedStaff: Staff) => {
    const { 
      id, tenantId, branchId, phone, pin, 
      bankName, bankAccountNumber, kraPin, 
      nextOfKinName, nextOfKinPhone, nextOfKinRelationship,
      hourlyRate, dailyTarget,
      ...rest 
    } = updatedStaff;

    const staffToUpdate: any = { 
      ...rest,
      tenant_id: tenantId,
      branch_id: branchId || null,
      phone: phone || null,
      pin: pin || null,
      bank_name: bankName,
      bank_account_number: bankAccountNumber,
      kra_pin: kraPin,
      next_of_kin_name: nextOfKinName,
      next_of_kin_phone: nextOfKinPhone,
      next_of_kin_relationship: nextOfKinRelationship,
      documents: updatedStaff.documents || []
    };

    if (hourlyRate !== undefined && hourlyRate !== null && (hourlyRate as any) !== "") {
      const val = Number(hourlyRate);
      if (!isNaN(val)) staffToUpdate.hourly_rate = val;
    }
    if (dailyTarget !== undefined && dailyTarget !== null && (dailyTarget as any) !== "") {
      const val = Number(dailyTarget);
      if (!isNaN(val)) staffToUpdate.daily_target = val;
    }

    const { error } = await supabase
      .from('staff')
      .update(staffToUpdate)
      .eq('id', id);

    if (!error) {
      setStaffList(prev => prev.map(s => s.id === id ? updatedStaff : s));
    } else {
      console.error('Error updating staff:', error);
      alert(`Failed to update staff: ${error.message}`);
    }
  };

  const handleAddStaff = async (newStaff: Staff) => {
    // Map to snake_case for Supabase and omit client-side temporary ID
    const { id, tenantId, branchId, phone, pin, hourlyRate, dailyTarget, ...rest } = newStaff;
    const staffToInsert: any = { 
      ...rest,
      tenant_id: userSession?.tenantId || '',
      branch_id: branchId || null,
      phone: phone || null,
      pin: pin || null,
      bank_name: newStaff.bankName,
      bank_account_number: newStaff.bankAccountNumber,
      kra_pin: newStaff.kraPin,
      next_of_kin_name: newStaff.nextOfKinName,
      next_of_kin_phone: newStaff.nextOfKinPhone,
      next_of_kin_relationship: newStaff.nextOfKinRelationship,
      documents: newStaff.documents || []
    };

    if (hourlyRate !== undefined && hourlyRate !== null && (hourlyRate as any) !== "") {
      const val = Number(hourlyRate);
      if (!isNaN(val)) staffToInsert.hourly_rate = val;
    }
    if (dailyTarget !== undefined && dailyTarget !== null && (dailyTarget as any) !== "") {
      const val = Number(dailyTarget);
      if (!isNaN(val)) staffToInsert.daily_target = val;
    }
    
    // Persist to Supabase
    const { data, error } = await supabase
      .from('staff')
      .insert([staffToInsert])
      .select()
      .single();

    if (!error && data) {
      // Map back to camelCase for state
      const mappedStaff: Staff = {
        id: data.id,
        tenantId: data.tenant_id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        role: data.role,
        branchId: data.branch_id,
        specialties: data.specialties || [],
        pin: data.pin,
        bankName: data.bank_name,
        bankAccountNumber: data.bank_account_number,
        kraPin: data.kra_pin,
        nextOfKinName: data.next_of_kin_name,
        nextOfKinPhone: data.next_of_kin_phone,
        nextOfKinRelationship: data.next_of_kin_relationship,
        documents: data.documents || [],
        hourlyRate: data.hourly_rate,
        dailyTarget: data.daily_target
      };
      setStaffList(prev => [...prev, mappedStaff]);
    } else if (error) {
      console.error('Error adding staff:', error);
      alert(`Failed to add staff: ${error.message}`);
    }
  };

  const handleUpdateService = async (updatedService: Service) => {
    const { id, tenantId, commissionRate, price, duration, branchConfigs, ...rest } = updatedService;
    const serviceToUpdate = {
      ...rest,
      tenant_id: tenantId,
      commission_rate: (commissionRate as any) !== "" ? Number(commissionRate) : 0,
      price: (price as any) !== "" ? Number(price) : 0,
      duration: (duration as any) !== "" ? Number(duration) : 0
    };

    // 1. Update Master Service
    const { error: serviceError } = await supabase
      .from('services')
      .update(serviceToUpdate)
      .eq('id', id);

    if (serviceError) {
      console.error('Error updating service:', serviceError);
      alert(`Failed to update service: ${serviceError.message}`);
      return;
    }

    // 2. Update Branch Overrides
    // For simplicity, we'll delete existing and re-insert or upsert
    // In a real app, you'd do a more surgical upsert
    if (branchConfigs) {
      // Delete all existing configs for this service
      await supabase.from('branch_service_configs').delete().eq('service_id', id);

      if (branchConfigs.length > 0) {
        const configsToInsert = branchConfigs.map(c => ({
          tenant_id: tenantId,
          branch_id: c.branchId,
          service_id: id,
          price: c.price,
          commission_rate: c.commissionRate,
          is_enabled: c.isEnabled
        }));

        const { error: configError } = await supabase
          .from('branch_service_configs')
          .insert(configsToInsert);

        if (configError) {
          console.error('Error updating branch configs:', configError);
        }
      }
    }

    setServiceCatalog(prev => prev.map(s => s.id === id ? updatedService : s));
  };

  const handleAddService = async (newService: Service) => {
    const { id, tenantId, commissionRate, price, duration, branchConfigs, ...rest } = newService;
    const serviceToInsert = {
      ...rest,
      tenant_id: userSession?.tenantId || '',
      commission_rate: (commissionRate as any) !== "" ? Number(commissionRate) : 0,
      price: (price as any) !== "" ? Number(price) : 0,
      duration: (duration as any) !== "" ? Number(duration) : 0,
      is_enabled: newService.isEnabled ?? true
    };

    const { data, error } = await supabase
      .from('services')
      .insert([serviceToInsert])
      .select()
      .single();

    if (!error && data) {
      if (branchConfigs && branchConfigs.length > 0) {
        const configsToInsert = branchConfigs.map(c => ({
          tenant_id: data.tenant_id,
          branch_id: c.branchId,
          service_id: data.id,
          price: c.price,
          commission_rate: c.commissionRate,
          is_enabled: c.isEnabled
        }));

        await supabase.from('branch_service_configs').insert(configsToInsert);
      }

      const mapped: Service = {
        id: data.id,
        tenantId: data.tenant_id,
        name: data.name,
        category: data.category,
        duration: data.duration,
        price: data.price,
        commissionRate: data.commission_rate,
        consumables: data.consumables || [],
        isEnabled: data.is_enabled ?? true,
        description: data.description,
        branchConfigs: branchConfigs || []
      };
      setServiceCatalog(prev => [...prev, mapped]);
    } else if (error) {
      console.error('Error adding service:', error);
      alert(`Failed to add service: ${error.message}`);
    }
  };

  const handleCheckout = async (invoice: Invoice) => {
    try {
      const response = await fetch('/api/sales/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoice, tenantId: userSession?.tenantId })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to complete sale');
      }

      const result = await response.json();
      const invoiceId = result.invoiceId;

      // Update local state to reflect changes immediately
      setInvoices(prev => [...prev, { ...invoice, id: invoiceId }]);
      setCheckInSessions(prev => prev.filter(s => s.customerId !== invoice.customerId));
      
      // Update local stock
      const stockDeductions: Record<string, number> = {};
      invoice.items.forEach(item => {
        if (item.type === 'product') {
          stockDeductions[item.id] = (stockDeductions[item.id] || 0) + item.quantity;
        } else if (item.type === 'service') {
          const service = serviceCatalog.find(s => s.id === item.id);
          service?.consumables?.forEach(c => {
            const hqProduct = masterStock.find(p => p.id === c.productId);
            if (hqProduct) {
              const branchProduct = masterStock.find(p => p.sku === hqProduct.sku && p.branchId === invoice.branchId);
              const targetId = branchProduct ? branchProduct.id : hqProduct.id;
              stockDeductions[targetId] = (stockDeductions[targetId] || 0) + (c.quantity * item.quantity);
            }
          });
        }
      });
      setMasterStock(prev => prev.map(p => {
        const deduction = stockDeductions[p.id];
        return deduction ? { ...p, stock: Math.max(0, p.stock - deduction) } : p;
      }));

      // Update local customer
      const customer = customerList.find(c => c.id === invoice.customerId);
      if (customer) {
        const pointsEarned = Math.floor(invoice.total);
        const pointsRedeemed = (invoice.pointsApplied || 0) * 10;
        setCustomerList(prev => prev.map(c => c.id === invoice.customerId ? {
          ...c,
          walletBalance: c.walletBalance - (invoice.walletApplied || 0),
          loyaltyPoints: Math.max(0, c.loyaltyPoints - pointsRedeemed + pointsEarned),
          totalSpent: c.totalSpent + invoice.total,
          visits: c.visits + 1
        } : c));
      }

      // Update local commissions
      const newCommissions: CommissionEntry[] = [];
      invoice.items.forEach((item, itemIdx) => {
        const service = serviceCatalog.find(s => s.id === item.id);
        const baseCommission = item.price * item.quantity * (service?.commissionRate || 0);
        item.staffAssignments?.forEach((assignment, assignIdx) => {
          newCommissions.push({
            id: `comm-${invoiceId}-${itemIdx}-${assignIdx}`,
            tenantId: userSession?.tenantId || '',
            staffId: assignment.staffId,
            invoiceId: invoiceId,
            amount: baseCommission * (assignment.splitPercentage / 100),
            status: 'pending',
            createdAt: new Date().toISOString(),
            payoutType: 'weekly'
          });
        });
      });
      setCommissions(prev => [...prev, ...newCommissions]);

      // Update local appointments
      setAppointments(prev => prev.map(a => 
        (a.customerId === invoice.customerId && a.status !== BookingStatus.COMPLETED) 
        ? { ...a, status: BookingStatus.COMPLETED } : a
      ));

      setAutoSelectCustomerId(null);
    } catch (error: any) {
      console.error('Error completing sale:', error);
      alert(`Failed to complete sale: ${error.message}`);
    }
  };

  const handleAddCustomer = async (newCustomer: Customer) => {
    const { id, tenantId, ...rest } = newCustomer;
    const customerToInsert = {
      name: rest.name,
      phone: rest.phone || null,
      email: rest.email || null,
      dob: rest.dob || null,
      visits: rest.visits,
      total_spent: rest.totalSpent,
      tags: rest.tags,
      wallet_balance: rest.walletBalance,
      loyalty_points: rest.loyaltyPoints,
      tenant_id: userSession?.tenantId || ''
    };

    const { data, error } = await supabase
      .from('customers')
      .insert([customerToInsert])
      .select()
      .single();

    if (!error && data) {
      const mapped: Customer = {
        id: data.id,
        tenantId: data.tenant_id,
        name: data.name,
        phone: data.phone,
        email: data.email,
        dob: data.dob,
        visits: data.visits || 0,
        totalSpent: data.total_spent || 0,
        tags: data.tags || [],
        walletBalance: data.wallet_balance || 0,
        loyaltyPoints: data.loyalty_points || 0
      };
      setCustomerList(prev => [...prev, mapped]);
    } else if (error) {
      console.error('Error adding customer:', error);
      alert(`Failed to add customer: ${error.message}`);
    }
  };

  const handleUpdateAppointment = async (updated: Appointment) => {
    const { id, tenantId, branchId, customerId, serviceId, staffAssignments, startTime, reminderSent } = updated;
    const apptToUpdate = {
      tenant_id: tenantId,
      branch_id: branchId,
      customer_id: customerId,
      service_id: serviceId,
      staff_assignments: staffAssignments,
      start_time: startTime,
      status: updated.status,
      notes: updated.notes,
      deposit: updated.deposit,
      reminder_sent: reminderSent
    };

    const { error } = await supabase
      .from('appointments')
      .update(apptToUpdate)
      .eq('id', id);

    if (!error) {
      setAppointments(prev => prev.map(a => a.id === id ? updated : a));
    } else {
      console.error('Error updating appointment:', error);
      alert(`Failed to update appointment: ${error.message}`);
    }
  };

  const handleUpdatePromotion = async (updated: Promotion) => {
    const { id, tenantId } = updated;
    const { error } = await supabase
      .from('promotions')
      .update({
        name: updated.name,
        description: updated.description,
        code: updated.code || null,
        tenant_id: tenantId,
        discount_type: updated.discountType,
        discount_value: (updated.discountValue !== undefined && updated.discountValue !== null && (updated.discountValue as any) !== "") ? Number(updated.discountValue) : 0,
        target_type: updated.targetType,
        target_id: updated.targetId || null,
        branch_id: updated.branchId || null,
        is_active: updated.isActive,
        start_date: updated.startDate,
        end_date: updated.endDate
      })
      .eq('id', id);

    if (!error) {
      setPromotions(prev => prev.map(p => p.id === updated.id ? updated : p));
    } else {
      console.error('Error updating promotion:', error);
      alert(`Failed to update promotion: ${error.message}`);
    }
  };

  const handleAddPromotion = async (newP: Promotion) => {
    const { data, error } = await supabase
      .from('promotions')
      .insert([{
        name: newP.name,
        description: newP.description,
        code: newP.code || null,
        tenant_id: userSession?.tenantId || '',
        discount_type: newP.discountType,
        discount_value: (newP.discountValue !== undefined && newP.discountValue !== null && (newP.discountValue as any) !== "") ? Number(newP.discountValue) : 0,
        target_type: newP.targetType,
        target_id: newP.targetId || null,
        branch_id: newP.branchId || null,
        is_active: newP.isActive,
        start_date: newP.startDate,
        end_date: newP.endDate
      }])
      .select()
      .single();

    if (!error && data) {
      const mapped: Promotion = {
        id: data.id,
        tenantId: data.tenant_id,
        name: data.name,
        description: data.description,
        code: data.code,
        discountType: data.discount_type,
        discountValue: data.discount_value,
        targetType: data.target_type,
        targetId: data.target_id,
        branchId: data.branch_id,
        isActive: data.is_active,
        startDate: data.start_date,
        endDate: data.end_date
      };
      setPromotions(prev => [...prev, mapped]);
    } else if (error) {
      console.error('Error adding promotion:', error);
      alert(`Failed to add promotion: ${error.message}`);
    }
  };

  const handleAddAppointment = async (newAppt: Appointment) => {
    const { tenantId, branchId, customerId, serviceId, staffAssignments, startTime, reminderSent } = newAppt;
    const apptToInsert = {
      tenant_id: userSession?.tenantId || '',
      branch_id: branchId,
      customer_id: customerId,
      service_id: serviceId,
      staff_assignments: staffAssignments,
      start_time: startTime,
      status: newAppt.status,
      notes: newAppt.notes,
      deposit: newAppt.deposit || 0,
      reminder_sent: reminderSent || false
    };

    const { data, error } = await supabase
      .from('appointments')
      .insert([apptToInsert])
      .select()
      .single();

    if (!error && data) {
      const mapped: Appointment = {
        id: data.id,
        tenantId: data.tenant_id,
        branchId: data.branch_id,
        customerId: data.customer_id,
        serviceId: data.service_id,
        staffAssignments: data.staff_assignments || [],
        startTime: data.start_time,
        status: data.status,
        notes: data.notes,
        deposit: data.deposit || 0,
        reminderSent: data.reminder_sent
      };
      setAppointments(prev => [...prev, mapped]);
    } else if (error) {
      console.error('Error adding appointment:', error);
      alert(`Failed to add appointment: ${error.message}`);
    }
  };

  const handleLeaveFeedback = async (invoiceId: string, rating: number, comment: string) => {
    const { error } = await supabase
      .from('invoices')
      .update({ feedback: { rating, comment } })
      .eq('id', invoiceId);

    if (!error) {
      setInvoices(prev => prev.map(inv => inv.id === invoiceId ? { ...inv, feedback: { rating, comment } } : inv));
    } else {
      console.error('Error saving feedback:', error);
      alert(`Failed to save feedback: ${error.message}`);
    }
  };

  const handleAddProduct = async (newProduct: Product) => {
    const { branchId, costPrice, reorderLevel, price, stock } = newProduct;
    const productToInsert: any = {
      name: newProduct.name,
      category: newProduct.category,
      sku: newProduct.sku,
      tenant_id: userSession?.tenantId || '',
      branch_id: branchId || null
    };

    if (price !== undefined && price !== null && (price as any) !== "") {
      const val = Number(price);
      if (!isNaN(val)) productToInsert.price = val;
    } else {
      productToInsert.price = 0;
    }

    if (stock !== undefined && stock !== null && (stock as any) !== "") {
      const val = Number(stock);
      if (!isNaN(val)) productToInsert.stock = val;
    } else {
      productToInsert.stock = 0;
    }

    if (costPrice !== undefined && costPrice !== null && (costPrice as any) !== "") {
      const val = Number(costPrice);
      if (!isNaN(val)) productToInsert.cost_price = val;
    }

    if (reorderLevel !== undefined && reorderLevel !== null && (reorderLevel as any) !== "") {
      const val = Number(reorderLevel);
      if (!isNaN(val)) productToInsert.reorder_level = val;
    }

    const { data, error } = await supabase
      .from('products')
      .insert([productToInsert])
      .select()
      .single();

    if (!error && data) {
      const mapped: Product = {
        id: data.id,
        tenantId: data.tenant_id,
        branchId: data.branch_id,
        name: data.name,
        category: data.category,
        sku: data.sku,
        price: data.price,
        costPrice: data.cost_price,
        stock: data.stock,
        reorderLevel: data.reorder_level
      };
      setMasterStock(prev => [...prev, mapped]);
    } else if (error) {
      console.error('Error adding product:', error);
      alert(`Failed to add product: ${error.message}`);
    }
  };

  const handleUpdateStock = async (productId: string, quantity: number) => {
    const product = masterStock.find(p => p.id === productId);
    if (!product) return;

    const newStock = product.stock + quantity;
    const { error } = await supabase
      .from('products')
      .update({ stock: newStock })
      .eq('id', productId);

    if (!error) {
      setMasterStock(prev => prev.map(p => p.id === productId ? { ...p, stock: newStock } : p));
    } else {
      console.error('Error updating stock:', error);
      alert(`Failed to update stock: ${error.message}`);
    }
  };

  const handleRequestStock = async (req: StockRequest) => {
    const { id, tenantId, ...rest } = req;
    const { data, error } = await supabase
      .from('stock_requests')
      .insert([{
        ...rest,
        tenant_id: userSession?.tenantId || '',
        branch_id: rest.branchId,
        product_id: rest.productId
      }])
      .select()
      .single();

    if (!error && data) {
      const mapped: StockRequest = {
        id: data.id,
        tenantId: data.tenant_id,
        branchId: data.branch_id,
        productId: data.product_id,
        quantity: data.quantity,
        status: data.status,
        createdAt: data.created_at,
        note: data.note
      };
      setStockRequests(prev => [mapped, ...prev]);
    } else if (error) {
      console.error('Error requesting stock:', error);
      alert(`Failed to request stock: ${error.message}`);
    }
  };

  const handleUpdateStockRequestStatus = async (id: string, status: StockRequest['status']) => {
    const { error } = await supabase
      .from('stock_requests')
      .update({ status })
      .eq('id', id);

    if (!error) {
      setStockRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
      
      const r = stockRequests.find(req => req.id === id);
      if (!r) return;

      if (status === 'dispatched') {
        const product = masterStock.find(p => p.id === r.productId);
        if (product) {
          await supabase.from('products').update({ stock: product.stock - r.quantity }).eq('id', r.productId);
          setMasterStock(prev => prev.map(p => p.id === r.productId ? {...p, stock: p.stock - r.quantity} : p));
        }
      } else if (status === 'received') {
        // Find the HQ product to get its SKU
        const hqProduct = masterStock.find(p => p.id === r.productId);
        if (hqProduct) {
          // Find the corresponding product in the current branch by SKU
          const branchProduct = masterStock.find(p => p.sku === hqProduct.sku && p.branchId === r.branchId);
          
          if (branchProduct) {
            const newStock = branchProduct.stock + r.quantity;
            await supabase.from('products').update({ stock: newStock }).eq('id', branchProduct.id);
            setMasterStock(prev => prev.map(p => p.id === branchProduct.id ? {...p, stock: newStock} : p));
          } else {
            // If branch product doesn't exist, create it
            const newProd = {
              tenant_id: r.tenantId,
              branch_id: r.branchId,
              name: hqProduct.name,
              category: hqProduct.category,
              sku: hqProduct.sku,
              price: hqProduct.price,
              cost_price: hqProduct.costPrice,
              stock: r.quantity,
              reorder_level: hqProduct.reorderLevel
            };
            const { data: createdProd } = await supabase.from('products').insert([newProd]).select().single();
            if (createdProd) {
              const mapped: Product = {
                id: createdProd.id,
                tenantId: createdProd.tenant_id,
                branchId: createdProd.branch_id,
                name: createdProd.name,
                category: createdProd.category,
                sku: createdProd.sku,
                price: createdProd.price,
                costPrice: createdProd.cost_price,
                stock: createdProd.stock,
                reorderLevel: createdProd.reorder_level
              };
              setMasterStock(prev => [...prev, mapped]);
            }
          }
        }
      }
    } else {
      console.error('Error updating stock request:', error);
      alert(`Failed to update stock request: ${error.message}`);
    }
  };

  const handleAddFineReward = async (fr: Omit<FineReward, 'id' | 'createdAt'>) => {
    const { error } = await supabase
      .from('fines_rewards')
      .insert([{
        ...fr,
        tenant_id: userSession?.tenantId || '',
        staff_id: fr.staffId
      }]);
    
    if (!error) {
      // Refresh data
      fetchData(userSession?.tenantId || '');
    } else {
      console.error('Error adding fine/reward:', error);
      alert(`Failed to add fine/reward: ${error.message}`);
    }
  };

  const handleAddBranch = async (branch: Branch) => {
    const { id, tenantId, serviceCategories, isActive, ...rest } = branch;
    const branchToInsert = {
      ...rest,
      tenant_id: userSession?.tenantId || '',
      service_categories: serviceCategories,
      is_active: isActive ?? true
    };

    const { data, error } = await supabase
      .from('branches')
      .insert([branchToInsert])
      .select()
      .single();

    if (!error && data) {
      const mappedBranch: Branch = {
        id: data.id,
        tenantId: data.tenant_id,
        name: data.name,
        location: data.location,
        phone: data.phone,
        serviceCategories: data.service_categories || [],
        type: data.type || 'SERVICE',
        isActive: data.is_active
      };
      setBranches(prev => [...prev, mappedBranch]);

      // Provision inventory automatically based on categories
      const relevantServices = serviceCatalog.filter(s => mappedBranch.serviceCategories.includes(s.category));
      const requiredProductIds = new Set<string>();
      relevantServices.forEach(s => {
        s.consumables?.forEach(c => requiredProductIds.add(c.productId));
      });

      const hqProducts = masterStock.filter(p => !p.branchId && p.tenantId === userSession?.tenantId);
      const branchProductsToInsert = hqProducts
        .filter(p => requiredProductIds.has(p.id))
        .map(p => ({
          tenant_id: userSession?.tenantId || '',
          branch_id: mappedBranch.id,
          name: p.name,
          category: p.category,
          sku: p.sku,
          price: p.price,
          cost_price: p.costPrice,
          stock: 0,
          reorder_level: p.reorderLevel
        }));
      
      if (branchProductsToInsert.length > 0) {
        const { data: insertedProducts } = await supabase
          .from('products')
          .insert(branchProductsToInsert)
          .select();
        
        if (insertedProducts) {
          const mappedProducts: Product[] = insertedProducts.map((p: any) => ({
            id: p.id,
            tenantId: p.tenant_id,
            branchId: p.branch_id,
            name: p.name,
            category: p.category,
            sku: p.sku,
            price: p.price,
            costPrice: p.cost_price,
            stock: p.stock,
            reorderLevel: p.reorder_level
          }));
          setMasterStock(prev => [...prev, ...mappedProducts]);
        }
      }
    } else if (error) {
      console.error('Error adding branch:', error);
      alert(`Failed to add branch: ${error.message}`);
    }
  };

  const handleMarkCommissionPaid = async (ids: string[]) => {
    const { error } = await supabase
      .from('commissions')
      .update({ status: 'paid' })
      .in('id', ids);

    if (!error) {
      setCommissions(prev => prev.map(c => ids.includes(c.id) ? { ...c, status: 'paid' } : c));
    } else {
      console.error('Error updating commissions:', error);
      alert(`Failed to update commissions: ${error.message}`);
    }
  };

  const handleClockEvent = async (event: ClockEvent) => {
    const { id, tenantId, staffId, branchId, type, timestamp } = event;
    const { data, error } = await supabase
      .from('clock_events')
      .insert([{
        tenant_id: tenantId,
        staff_id: staffId,
        branch_id: branchId,
        type: type,
        timestamp: timestamp
      }])
      .select()
      .single();

    if (!error && data) {
      const mapped: ClockEvent = {
        id: data.id,
        tenantId: data.tenant_id,
        staffId: data.staff_id,
        branchId: data.branch_id,
        type: data.type,
        timestamp: data.timestamp
      };
      setClockHistory(prev => [mapped, ...prev]);
    } else if (error) {
      console.error('Error saving clock event:', error);
      alert(`Failed to save clock event: ${error.message}`);
    }
  };

  const handleUpdateTenant = async (updated: Tenant) => {
    const { id, createdAt, paymentSettings, ...rest } = updated;
    const tenantToUpdate = {
      ...rest,
      payment_settings: paymentSettings
    };

    const { error } = await supabase
      .from('tenants')
      .update(tenantToUpdate)
      .eq('id', id);

    if (!error) {
      setTenants(prev => prev.map(t => t.id === id ? updated : t));
    } else {
      console.error('Error updating tenant:', error);
      alert(`Failed to update tenant: ${error.message}`);
    }
  };

  const handleTopUpWallet = async (customerId: string, amount: number) => {
    const customer = customerList.find(c => c.id === customerId);
    if (!customer) return;

    const newBalance = customer.walletBalance + amount;
    const { error } = await supabase
      .from('customers')
      .update({ wallet_balance: newBalance })
      .eq('id', customerId);

    if (!error) {
      setCustomerList(prev => prev.map(c => c.id === customerId ? { ...c, walletBalance: newBalance } : c));
    } else {
      console.error('Error topping up wallet:', error);
      alert(`Failed to top up wallet: ${error.message}`);
    }
  };

  const handleUpdateAppointmentStatus = async (id: string, status: BookingStatus) => {
    const { error } = await supabase
      .from('appointments')
      .update({ status })
      .eq('id', id);

    if (!error) {
      setAppointments(prev => prev.map(a => a.id === id ? { ...a, status } : a));
    } else {
      console.error('Error updating appointment:', error);
      alert(`Failed to update appointment: ${error.message}`);
    }
  };

  // Check for public routes
  const isPaymentRoute = window.location.pathname === '/pay';
  const isResetPasswordRoute = window.location.pathname === '/reset-password';

  if (isResetPasswordRoute) {
    return <ResetPassword onComplete={() => window.location.href = '/'} />;
  }

  if (isPaymentRoute) {
    return (
      <PublicPaymentPortal 
        sessions={checkInSessions}
        tenants={tenants}
        services={serviceCatalog}
        products={masterStock}
        onPaymentComplete={handleCheckout}
      />
    );
  }

  if (isInitialLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium animate-pulse">Initializing BWMS Intelligence...</p>
        </div>
      </div>
    );
  }

  if (!userSession) {
    if (isRegistering) {
      return <Register onLogin={setUserSession} onBackToLogin={() => setIsRegistering(false)} />;
    }
    return <Login onLogin={setUserSession} onRegister={() => setIsRegistering(true)} />;
  }

  return (
    <div className="flex min-h-screen bg-slate-50 overflow-x-hidden">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar - Desktop & Mobile */}
      <div className={`${isMobileMenuOpen ? 'fixed inset-y-0 left-0 z-50' : 'hidden'} lg:relative lg:flex`}>
        <Sidebar 
          activeView={activeView} 
          setActiveView={(view) => {
            setActiveView(view);
            setIsMobileMenuOpen(false);
            if (view !== 'pos') setAutoSelectCustomerId(null);
          }} 
          isSuperAdmin={isSuperAdmin || isPlatformAdmin}
          isCustomer={isCustomer}
          role={userSession.role}
          tenantName={activeTenant?.name}
          plan={activeTenant?.plan}
        />
      </div>
      
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <Header 
          currentBranch={isSuperAdmin ? currentBranch : (branches.find(b => b.id === userSession.branchId) || currentBranch)} 
          setCurrentBranch={setCurrentBranch} 
          branches={branches} 
          user={userSession}
          onLogout={async () => {
            await supabase.auth.signOut();
            setUserSession(null);
          }}
          onMenuClick={() => setIsMobileMenuOpen(true)}
        />
        
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto custom-scrollbar">
          <div className="max-w-7xl mx-auto space-y-6">
            {activeView === 'clockstation' && (
              <ClockStation 
                staff={tenantStaff}
                onClockEvent={handleClockEvent}
                clockHistory={clockHistory.filter(e => e.tenantId === userSession.tenantId)}
                branchId={userSession.branchId || currentBranch.id}
                tenantId={userSession.tenantId}
              />
            )}
            {activeView === 'dashboard' && !isCustomer && (
              <Dashboard 
                appointments={branchAppointments} 
                invoices={invoices.filter(i => i.tenantId === userSession.tenantId)} 
                commissions={commissions.filter(c => c.tenantId === userSession.tenantId)} 
                isSuperAdmin={isSuperAdmin || isPlatformAdmin}
                branchName={isSuperAdmin || isPlatformAdmin ? "Head Office" : (tenantBranches.find(b => b.id === userSession.branchId)?.name || "Branch")}
                stockRequests={stockRequests.filter(r => r.tenantId === userSession.tenantId && r.status === 'pending')}
                branches={tenantBranches}
                staff={tenantStaff}
              />
            )}
            {activeView === 'frontdesk' && !isCustomer && !isSuperAdmin && !isPlatformAdmin && (
              <FrontDeskView 
                branchId={userSession.branchId || currentBranch.id}
                customers={tenantCustomers}
                onAddCustomer={handleAddCustomer}
                services={tenantServices}
                staff={tenantStaff.filter(s => s.branchId === (userSession.branchId || currentBranch.id))}
                checkInSessions={checkInSessions.filter(s => s.tenantId === userSession.tenantId && s.branchId === (userSession.branchId || currentBranch.id))}
                onUpdateSessions={setCheckInSessions}
                appointments={branchAppointments}
                onUpdateAppointments={setAppointments}
                onNavigateToCheckout={(customerId) => {
                  setAutoSelectCustomerId(customerId);
                  setActiveView('pos');
                }}
                tenantId={userSession.tenantId}
              />
            )}
            {activeView === 'branches' && (isSuperAdmin || isPlatformAdmin) && activeTenant && (
              <BranchesView 
                branches={tenantBranches}
                onAddBranch={handleAddBranch}
                invoices={invoices.filter(i => i.tenantId === userSession.tenantId)}
                staff={tenantStaff}
                onUpdateStaff={handleUpdateStaff}
                services={serviceCatalog}
                tenant={activeTenant}
              />
            )}
            {activeView === 'employees' && (isSuperAdmin || isPlatformAdmin) && (
              <EmployeesView 
                staff={tenantStaff}
                branches={tenantBranches}
                services={tenantServices}
                onUpdateStaff={handleUpdateStaff}
                onAddStaff={handleAddStaff}
              />
            )}
            {activeView === 'settings' && isSuperAdmin && activeTenant && (
              <SettingsView 
                tenant={activeTenant}
                onUpdateTenant={handleUpdateTenant}
              />
            )}
            {activeView === 'subscription' && isSuperAdmin && activeTenant && (
              <SubscriptionView 
                tenant={activeTenant}
                onUpdateTenant={handleUpdateTenant}
              />
            )}
            {activeView === 'services' && (isSuperAdmin || isPlatformAdmin) && (
              <ServicesView 
                services={tenantServices}
                onUpdateService={handleUpdateService}
                onAddService={(s) => handleAddService({...s, tenantId: userSession.tenantId})}
                onUpdateStaff={handleUpdateStaff}
                appointments={tenantAppointments}
                staff={tenantStaff}
                products={tenantProducts}
                branches={tenantBranches}
              />
            )}
            {activeView === 'promotions' && (isSuperAdmin || isPlatformAdmin) && (
              <PromotionsView 
                promotions={tenantPromotions}
                products={tenantProducts}
                services={tenantServices}
                customers={tenantCustomers}
                branches={tenantBranches}
                onUpdate={handleUpdatePromotion}
                onAdd={handleAddPromotion}
              />
            )}
            {activeView === 'calendar' && !isCustomer && !isSuperAdmin && !isPlatformAdmin && (
              <CalendarView 
                appointments={branchAppointments} 
                staff={tenantStaff.filter(s => s.branchId === userSession.branchId)}
                services={tenantServices}
                customers={tenantCustomers}
                onAddAppointment={handleAddAppointment}
                onUpdateAppointment={handleUpdateAppointment}
                onSendReminder={(id) => alert(`SMS Reminder sent for appt ${id}`)}
              />
            )}
            {activeView === 'pos' && !isCustomer && !isSuperAdmin && !isPlatformAdmin && (
              <POSView 
                branchId={userSession.branchId || currentBranch.id}
                tenantId={userSession.tenantId}
                services={tenantServices}
                products={tenantProducts}
                customers={tenantCustomers}
                onAddCustomer={handleAddCustomer}
                staff={tenantStaff.filter(s => s.branchId === (userSession.branchId || currentBranch.id))}
                onCheckout={(inv) => handleCheckout(inv)}
                appointments={branchAppointments}
                checkInSessions={checkInSessions.filter(s => s.tenantId === userSession.tenantId && s.branchId === (userSession.branchId || currentBranch.id))}
                globalPromotions={tenantPromotions}
                autoSelectCustomerId={autoSelectCustomerId}
              />
            )}
            {activeView === 'inventory' && !isCustomer && (
              <InventoryView 
                products={tenantProducts}
                isSuperAdmin={isSuperAdmin || isPlatformAdmin}
                currentBranchId={userSession.branchId || currentBranch.id}
                onRequestStock={handleRequestStock}
                stockRequests={stockRequests.filter(r => r.tenantId === userSession.tenantId && (isSuperAdmin || isPlatformAdmin || r.branchId === userSession.branchId))}
                onUpdateStatus={handleUpdateStockRequestStatus}
                onAddProduct={(p) => handleAddProduct({...p, tenantId: userSession.tenantId})}
                onUpdateStock={handleUpdateStock}
              />
            )}
            {activeView === 'customers' && !isCustomer && (
              <CustomerCRM 
                customers={tenantCustomers}
                onAddCustomer={handleAddCustomer}
              />
            )}
            {(activeView === 'portal' || isCustomer) && (
              <CustomerPortal 
                customer={activeCustomer}
                appointments={branchAppointments}
                invoices={invoices.filter(i => i.customerId === userSession.id)}
                branches={tenantBranches}
                services={tenantServices}
                staff={tenantStaff}
                onBook={handleAddAppointment}
                onCancel={handleUpdateAppointmentStatus}
                onTopUp={(amount) => handleTopUpWallet(userSession.id, amount)}
                onLeaveFeedback={handleLeaveFeedback}
                tenantId={userSession.tenantId}
                activeView={activeView}
              />
            )}
            {activeView === 'history' && !isCustomer && (
              <HistoryView 
                invoices={invoices.filter(i => i.tenantId === userSession.tenantId)}
                commissions={commissions.filter(c => c.tenantId === userSession.tenantId)}
                staff={tenantStaff}
                customers={tenantCustomers}
                services={tenantServices}
                isSuperAdmin={isSuperAdmin || isPlatformAdmin}
                currentBranchId={userSession.branchId || currentBranch.id}
              />
            )}
            {activeView === 'commissions' && (isSuperAdmin || isPlatformAdmin || userSession.role === UserRole.BRANCH_MANAGER) && (
              <CommissionsView 
                commissions={commissions.filter(c => c.tenantId === userSession.tenantId)}
                staff={tenantStaff}
                invoices={invoices.filter(i => i.tenantId === userSession.tenantId)}
                onMarkPaid={handleMarkCommissionPaid}
                isSuperAdmin={isSuperAdmin || isPlatformAdmin}
                currentBranchId={userSession.branchId || currentBranch.id}
              />
            )}
            {activeView === 'payroll' && (isSuperAdmin || isPlatformAdmin || userSession.role === UserRole.BRANCH_MANAGER) && (
              <PayrollView 
                staff={tenantStaff} 
                commissions={commissions.filter(c => c.tenantId === userSession.tenantId)} 
                branches={tenantBranches}
                onAddFineReward={handleAddFineReward}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
