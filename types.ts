
export enum UserRole {
  PLATFORM_ADMIN = 'PLATFORM_ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',
  BUSINESS_OWNER = 'BUSINESS_OWNER',
  BRANCH_MANAGER = 'BRANCH_MANAGER',
  RECEPTIONIST = 'RECEPTIONIST',
  SERVICE_PROVIDER = 'SERVICE_PROVIDER',
  INVENTORY_OFFICER = 'INVENTORY_OFFICER',
  CUSTOMER = 'CUSTOMER'
}

export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CHECKED_IN = 'CHECKED_IN',
  IN_SERVICE = 'IN_SERVICE',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export interface Tenant {
  id: string;
  name: string;
  domain?: string;
  plan: 'BASIC' | 'PRO' | 'ENTERPRISE';
  createdAt: string;
  paymentSettings?: {
    mpesaShortcode?: string;
    mpesaConsumerKey?: string;
    mpesaConsumerSecret?: string;
    mpesaPasskey?: string;
    bankName?: string;
    bankAccountNumber?: string;
    bankPaybill?: string;
  };
}

export interface Branch {
  id: string;
  tenantId: string;
  name: string;
  location: string;
  phone: string;
  serviceCategories: string[];
  type: 'SERVICE' | 'TRAINING' | 'BOTH';
  isActive: boolean;
}

export interface BranchServiceConfig {
  id: string;
  tenantId: string;
  branchId: string;
  serviceId: string;
  price: number;
  commissionRate: number;
  isEnabled: boolean;
}

export interface Service {
  id: string;
  tenantId: string;
  name: string;
  category: string;
  duration: number; // minutes
  price: number; // Master/Default price
  commissionRate: number; // Master/Default rate
  consumables?: { productId: string; quantity: number }[];
  isEnabled: boolean;
  description?: string;
  branchConfigs?: BranchServiceConfig[]; // Optional overrides
}

export interface Product {
  id: string;
  tenantId: string;
  branchId?: string; // Empty means HQ/Master
  name: string;
  category: string;
  sku: string;
  price: number;
  costPrice?: number;
  stock: number; 
  reorderLevel: number;
}

export interface StockRequest {
  id: string;
  tenantId: string;
  branchId: string;
  productId: string;
  quantity: number;
  status: 'pending' | 'approved' | 'dispatched' | 'received' | 'denied';
  createdAt: string;
  note?: string;
}

export interface Staff {
  id: string;
  tenantId: string;
  name: string;
  role: UserRole;
  branchId: string;
  specialties: string[];
  email: string;
  phone: string;
  pin: string; // 4-digit PIN
  // Bio Data from Mind Map
  bankName?: string;
  bankAccountNumber?: string;
  kraPin?: string;
  nextOfKinName?: string;
  nextOfKinPhone?: string;
  nextOfKinRelationship?: string;
  documents?: { name: string; url: string; type: string }[];
  hourlyRate?: number;
  dailyTarget?: number;
}

export interface ClockEvent {
  id: string;
  tenantId: string;
  staffId: string;
  branchId: string;
  type: 'IN' | 'OUT';
  timestamp: string;
}

export interface Customer {
  id: string;
  tenantId: string;
  name: string;
  phone: string;
  email: string;
  dob?: string;
  visits: number;
  totalSpent: number;
  tags: string[];
  walletBalance: number;
  loyaltyPoints: number;
  preferredStaffId?: string;
  notes?: string;
}

export interface StaffAssignment {
  staffId: string;
  splitPercentage: number;
}

export interface Appointment {
  id: string;
  tenantId: string;
  branchId: string;
  customerId: string;
  serviceId: string;
  staffAssignments: StaffAssignment[]; 
  startTime: string; // ISO string
  status: BookingStatus;
  notes?: string;
  deposit?: number;
  reminderSent?: boolean;
}

export interface CheckInItem {
  serviceId: string;
  staffAssignments: StaffAssignment[];
  timingMode: 'sequential' | 'parallel';
  startTime?: string;
  endTime?: string;
}

export interface CheckInSession {
  id: string;
  tenantId: string;
  customerId: string;
  branchId: string;
  items: CheckInItem[];
  createdAt: string;
  status: BookingStatus.CHECKED_IN | BookingStatus.IN_SERVICE;
}

export interface SaleItem {
  id: string;
  type: 'service' | 'product';
  name: string;
  price: number;
  originalPrice?: number;
  quantity: number;
  staffAssignments?: StaffAssignment[]; 
  appliedPromoId?: string;
  technicalDetails?: string; // e.g. "French with glitters"
  upsellFromId?: string;
}

export interface Invoice {
  id: string;
  tenantId: string;
  customerId: string;
  branchId: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMethod: string;
  paymentStatus: 'pending' | 'completed' | 'failed';
  createdAt: string;
  checkInTime?: string;
  checkOutTime?: string;
  depositApplied?: number;
  walletApplied?: number;
  pointsApplied?: number;
  promoCode?: string;
  feedback?: {
    rating: number;
    comment: string;
  };
}

export interface CommissionEntry {
  id: string;
  tenantId: string;
  staffId: string;
  invoiceId: string;
  amount: number;
  status: 'pending' | 'paid';
  createdAt: string;
  payoutType: 'weekly' | 'monthly' | 'savings';
  deductions?: { type: string; amount: number }[];
}

export interface WelfareDeduction {
  id: string;
  tenantId: string;
  staffId: string;
  branchId: string;
  amount: number;
  weekStarting: string;
  status: 'pending' | 'collected';
}

export interface FineReward {
  id: string;
  tenantId: string;
  staffId: string;
  type: 'FINE' | 'REWARD';
  reason: 'LATENESS' | 'OVERTIME' | 'PERFORMANCE' | 'OTHER';
  amount: number;
  createdAt: string;
  note?: string;
}

export interface Promotion {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  code?: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  targetType: 'PRODUCT' | 'SERVICE' | 'CATEGORY' | 'ALL' | 'CUSTOMER' | 'SEGMENT' | 'BIRTHDAY';
  targetId?: string;
  branchId?: string;
  isActive: boolean;
  startDate: string;
  endDate: string;
}
