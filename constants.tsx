
import { Branch, Service, Staff, Product, Customer, UserRole, Tenant, Invoice, CommissionEntry } from './types';

export const TENANTS: Tenant[] = [
  { 
    id: 't1', 
    name: 'Elite Wellness Group', 
    plan: 'PRO', 
    createdAt: '2025-01-01T00:00:00Z',
    paymentSettings: {
      mpesaShortcode: '174379',
      mpesaPasskey: 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919',
      bankName: 'Equity Bank',
      bankAccountNumber: '1234567890'
    }
  },
  { id: 't2', name: 'Serenity Spa Network', plan: 'BASIC', createdAt: '2025-02-01T00:00:00Z' }
];

export const BRANCHES: Branch[] = [
  { id: 'b1', tenantId: 't1', name: 'Downtown Wellness Spa', location: '123 Main St, Central District', phone: '+1 (555) 123-4567', serviceCategories: ['Spa', 'Aesthetic', 'Barber'], type: 'SERVICE', isActive: true },
  { id: 'b2', tenantId: 't1', name: 'Uptown Salon & Beauty', location: '456 High Ridge Blvd', phone: '+1 (555) 987-6543', serviceCategories: ['Nails', 'Spa'], type: 'SERVICE', isActive: true },
  { id: 'b3', tenantId: 't2', name: 'Serenity East', location: '789 East Side Dr', phone: '+1 (555) 111-2222', serviceCategories: ['Spa'], type: 'SERVICE', isActive: true }
];

export const SERVICES: Service[] = [
  { id: 's1', tenantId: 't1', name: 'Swedish Massage', category: 'Spa', duration: 60, price: 80, commissionRate: 0.2, isEnabled: true },
  { id: 's2', tenantId: 't1', name: 'Deep Tissue Massage', category: 'Spa', duration: 90, price: 120, commissionRate: 0.25, isEnabled: true },
  { id: 's3', tenantId: 't1', name: 'Classic Facial', category: 'Aesthetic', duration: 45, price: 65, commissionRate: 0.15, isEnabled: true },
  { id: 's4', tenantId: 't1', name: 'Manicure & Pedicure', category: 'Nails', duration: 75, price: 50, commissionRate: 0.2, isEnabled: true },
  { id: 's5', tenantId: 't1', name: 'Gentleman\'s Haircut', category: 'Barber', duration: 30, price: 35, commissionRate: 0.3, isEnabled: true },
  { id: 's6', tenantId: 't1', name: 'Acrylic Full Set', category: 'Nails', duration: 90, price: 75, commissionRate: 0.2, isEnabled: true },
  { id: 's7', tenantId: 't2', name: 'Basic Massage', category: 'Spa', duration: 60, price: 60, commissionRate: 0.15, isEnabled: true },
];

export const STAFF: Staff[] = [
  { id: 'st1', tenantId: 't1', name: 'Sarah Miller', role: UserRole.SERVICE_PROVIDER, branchId: 'b1', specialties: ['Spa', 'Aesthetic'], email: 'sarah.m@bwms.com', phone: '+1 (555) 001-1122', pin: '1111' },
  { id: 'st2', tenantId: 't1', name: 'David Chen', role: UserRole.SERVICE_PROVIDER, branchId: 'b1', specialties: ['Barber'], email: 'd.chen@bwms.com', phone: '+1 (555) 001-3344', pin: '2222' },
  { id: 'st3', tenantId: 't1', name: 'Elena Rodriguez', role: UserRole.SERVICE_PROVIDER, branchId: 'b2', specialties: ['Nails', 'Spa'], email: 'e.rod@bwms.com', phone: '+1 (555) 002-5566', pin: '3333' },
  { id: 'st4', tenantId: 't1', name: 'James Wilson', role: UserRole.BRANCH_MANAGER, branchId: 'b1', specialties: [], email: 'j.wilson@bwms.com', phone: '+1 (555) 001-9988', pin: '4444' },
  { id: 'st5', tenantId: 't1', name: 'Alex Johnson', role: UserRole.SUPER_ADMIN, branchId: '', specialties: [], email: 'alex.j@bwms.com', phone: '+1 (555) 000-0000', pin: '5555' },
  { id: 'st6', tenantId: 't1', name: 'Monica Geller', role: UserRole.BRANCH_MANAGER, branchId: 'b2', specialties: [], email: 'm.geller@bwms.com', phone: '+1 (555) 002-7788', pin: '6666' },
  { id: 'st7', tenantId: 't2', name: 'Platform Admin', role: UserRole.PLATFORM_ADMIN, branchId: '', specialties: [], email: 'global@bwms.com', phone: '+1 (000) 000-0000', pin: '0000' },
];

export const PRODUCTS: Product[] = [
  // HQ Products (Master Catalog)
  { id: 'p1', tenantId: 't1', name: 'Organic Lavender Oil', category: 'Oils', sku: 'SKU-001', price: 25, stock: 45, reorderLevel: 10 },
  { id: 'p2', tenantId: 't1', name: 'Rejuvenating Face Cream', category: 'Skincare', sku: 'SKU-002', price: 45, stock: 12, reorderLevel: 15 },
  { id: 'p3', tenantId: 't1', name: 'Matte Hair Wax', category: 'Styling', sku: 'SKU-003', price: 18, stock: 30, reorderLevel: 5 },
  { id: 'p4', tenantId: 't2', name: 'Basic Lotion', category: 'Skincare', sku: 'SKU-T2-001', price: 10, stock: 100, reorderLevel: 20 },
  
  // Branch 1 (Downtown) Products
  { id: 'p1-b1', tenantId: 't1', branchId: 'b1', name: 'Organic Lavender Oil', category: 'Oils', sku: 'SKU-001', price: 25, stock: 15, reorderLevel: 5 },
  { id: 'p2-b1', tenantId: 't1', branchId: 'b1', name: 'Rejuvenating Face Cream', category: 'Skincare', sku: 'SKU-002', price: 45, stock: 8, reorderLevel: 5 },
  { id: 'p3-b1', tenantId: 't1', branchId: 'b1', name: 'Matte Hair Wax', category: 'Styling', sku: 'SKU-003', price: 18, stock: 10, reorderLevel: 3 },
  
  // Branch 2 (Uptown) Products
  { id: 'p1-b2', tenantId: 't1', branchId: 'b2', name: 'Organic Lavender Oil', category: 'Oils', sku: 'SKU-001', price: 25, stock: 5, reorderLevel: 5 },
  { id: 'p2-b2', tenantId: 't1', branchId: 'b2', name: 'Rejuvenating Face Cream', category: 'Skincare', sku: 'SKU-002', price: 45, stock: 4, reorderLevel: 5 }
];

export const CUSTOMERS: Customer[] = [
  { id: 'c1', tenantId: 't1', name: 'Alice Cooper', phone: '555-0101', email: 'alice@example.com', dob: '1990-05-15', visits: 12, totalSpent: 980, tags: ['Regular', 'VIP'], walletBalance: 150, loyaltyPoints: 450 },
  { id: 'c2', tenantId: 't1', name: 'Bob Marley', phone: '555-0202', email: 'bob@example.com', dob: '1985-11-20', visits: 3, totalSpent: 210, tags: ['New'], walletBalance: 0, loyaltyPoints: 50 },
  { id: 'c3', tenantId: 't1', name: 'Charlie Davis', phone: '555-0303', email: 'charlie@example.com', dob: '1978-02-10', visits: 25, totalSpent: 2500, tags: ['Regular'], walletBalance: 45, loyaltyPoints: 1200 },
];

// Mock data for initial setup
export const MOCK_INVOICES: Invoice[] = [
  {
    id: 'inv-1',
    tenantId: 't1',
    customerId: 'c1',
    branchId: 'b1',
    items: [
      { id: 's1', name: 'Swedish Massage', type: 'service', quantity: 1, price: 80, staffAssignments: [{ staffId: 'st1', splitPercentage: 100 }] }
    ],
    subtotal: 80,
    discount: 0,
    tax: 0,
    total: 80,
    paymentMethod: 'Cash',
    paymentStatus: 'completed',
    createdAt: '2026-02-22T10:00:00Z',
    checkInTime: '2026-02-22T09:00:00Z',
    checkOutTime: '2026-02-22T10:00:00Z',
    feedback: { rating: 5, comment: 'Excellent service!' }
  },
  {
    id: 'inv-2',
    tenantId: 't1',
    customerId: 'c2',
    branchId: 'b1',
    items: [
      { id: 's5', name: 'Gentleman\'s Haircut', type: 'service', quantity: 1, price: 35, staffAssignments: [{ staffId: 'st2', splitPercentage: 100 }] }
    ],
    subtotal: 35,
    discount: 5,
    tax: 0,
    total: 30,
    paymentMethod: 'M-Pesa',
    paymentStatus: 'completed',
    createdAt: '2026-02-15T14:30:00Z',
    checkInTime: '2026-02-15T13:45:00Z',
    checkOutTime: '2026-02-15T14:30:00Z',
    feedback: { rating: 4, comment: 'Very professional.' }
  },
  {
    id: 'inv-3',
    tenantId: 't1',
    customerId: 'c3',
    branchId: 'b2',
    items: [
      { id: 's4', name: 'Manicure & Pedicure', type: 'service', quantity: 1, price: 50, staffAssignments: [{ staffId: 'st3', splitPercentage: 100 }] }
    ],
    subtotal: 50,
    discount: 0,
    tax: 0,
    total: 50,
    paymentMethod: 'Card',
    paymentStatus: 'completed',
    createdAt: '2026-01-20T11:15:00Z',
    checkInTime: '2026-01-20T10:30:00Z',
    checkOutTime: '2026-01-20T11:15:00Z'
  },
  {
    id: 'inv-4',
    tenantId: 't1',
    customerId: 'c1',
    branchId: 'b2',
    items: [
      { id: 's2', name: 'Deep Tissue Massage', type: 'service', quantity: 1, price: 120, staffAssignments: [{ staffId: 'st3', splitPercentage: 100 }] }
    ],
    subtotal: 120,
    discount: 20,
    tax: 0,
    total: 100,
    paymentMethod: 'Wallet',
    walletApplied: 100,
    paymentStatus: 'completed',
    createdAt: '2025-06-10T09:00:00Z',
    checkInTime: '2025-06-10T08:00:00Z',
    checkOutTime: '2025-06-10T09:00:00Z',
    feedback: { rating: 5, comment: 'Best massage ever.' }
  },
  {
    id: 'inv-5',
    tenantId: 't1',
    customerId: 'c2',
    branchId: 'b1',
    items: [
      { id: 'p1', name: 'Organic Lavender Oil', type: 'product', quantity: 2, price: 25 }
    ],
    subtotal: 50,
    discount: 0,
    tax: 0,
    total: 50,
    paymentMethod: 'Cash',
    paymentStatus: 'completed',
    createdAt: '2026-02-21T16:45:00Z',
    checkInTime: '2026-02-21T16:30:00Z',
    checkOutTime: '2026-02-21T16:45:00Z'
  },
  {
    id: 'inv-6',
    tenantId: 't1',
    customerId: 'c3',
    branchId: 'b1',
    items: [
      { id: 's2', name: 'Deep Tissue Massage', type: 'service', quantity: 1, price: 120, staffAssignments: [{ staffId: 'st1', splitPercentage: 100 }] }
    ],
    subtotal: 120,
    discount: 0,
    tax: 0,
    total: 120,
    paymentMethod: 'Card',
    paymentStatus: 'completed',
    createdAt: '2026-02-22T11:30:00Z',
    checkInTime: '2026-02-22T10:15:00Z',
    checkOutTime: '2026-02-22T11:30:00Z'
  },
  {
    id: 'inv-7',
    tenantId: 't1',
    customerId: 'c1',
    branchId: 'b1',
    items: [
      { id: 's5', name: 'Gentleman\'s Haircut', type: 'service', quantity: 1, price: 35, staffAssignments: [{ staffId: 'st2', splitPercentage: 100 }] }
    ],
    subtotal: 35,
    discount: 0,
    tax: 0,
    total: 35,
    paymentMethod: 'M-Pesa',
    paymentStatus: 'completed',
    createdAt: '2026-02-22T13:15:00Z',
    checkInTime: '2026-02-22T12:45:00Z',
    checkOutTime: '2026-02-22T13:15:00Z'
  },
  {
    id: 'inv-8',
    tenantId: 't1',
    customerId: 'c2',
    branchId: 'b2',
    items: [
      { id: 's1', name: 'Swedish Massage', type: 'service', quantity: 1, price: 80, staffAssignments: [{ staffId: 'st3', splitPercentage: 100 }] }
    ],
    subtotal: 80,
    discount: 0,
    tax: 0,
    total: 80,
    paymentMethod: 'Cash',
    paymentStatus: 'completed',
    createdAt: '2026-02-22T14:45:00Z',
    checkInTime: '2026-02-22T13:30:00Z',
    checkOutTime: '2026-02-22T14:45:00Z'
  }
];

export const MOCK_COMMISSIONS: CommissionEntry[] = [
  { id: 'comm-1', tenantId: 't1', staffId: 'st1', invoiceId: 'inv-1', amount: 16, status: 'pending', createdAt: '2026-02-22T10:00:00Z', payoutType: 'weekly' },
  { id: 'comm-2', tenantId: 't1', staffId: 'st2', invoiceId: 'inv-2', amount: 10.5, status: 'paid', createdAt: '2026-02-15T14:30:00Z', payoutType: 'weekly' },
  { id: 'comm-3', tenantId: 't1', staffId: 'st3', invoiceId: 'inv-3', amount: 10, status: 'pending', createdAt: '2026-01-20T11:15:00Z', payoutType: 'weekly' },
  { id: 'comm-4', tenantId: 't1', staffId: 'st3', invoiceId: 'inv-4', amount: 30, status: 'paid', createdAt: '2025-06-10T09:00:00Z', payoutType: 'weekly' }
];
