
import express from "express";
import { createServer as createViteServer } from "vite";
import cors from "cors";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Supabase Setup
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

async function startServer() {
  app.use(cors());
  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "BWMS API is running" });
  });

  // Example API route to fetch tenants
  app.get("/api/tenants", async (req, res) => {
    try {
      const { data, error } = await supabase.from('tenants').select('*');
      if (error) throw error;
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Payment Initiation Route
  app.post("/api/payments/create-checkout", async (req, res) => {
    const { tenantId, planId, orderId, amount, paymentMethod, phone, type } = req.body;
    
    try {
      // 1. Fetch Tenant Payment Settings
      const { data: tenant, error: tenantError } = await supabase
        .from('tenants')
        .select('name, payment_settings')
        .eq('id', tenantId)
        .single();

      if (tenantError || !tenant) {
        throw new Error("Tenant not found or payment settings missing");
      }

      const settings = tenant.payment_settings || {};
      
      // 2. Log Initiation with Tenant Details
      console.log(`[PAYMENT] Initiating ${paymentMethod} for ${type}:`);
      console.log(`- Business: ${tenant.name} (${tenantId})`);
      console.log(`- Amount: ${amount || 'Plan Price'}`);
      
      if (paymentMethod === 'M-Pesa' && type !== 'SUBSCRIPTION') {
        // For customer payments, use the tenant's own M-Pesa details
        console.log(`- Target M-Pesa Shortcode: ${settings.mpesaShortcode || 'NOT SET'}`);
        
        if (!settings.mpesaShortcode || !settings.mpesaPasskey) {
          // In a real app, you might want to fallback to a platform account or block
          console.warn(`Tenant ${tenant.name} has not configured M-Pesa details.`);
        }
      } else if (type === 'SUBSCRIPTION') {
        // For platform subscriptions, use the platform's own M-Pesa details (from env)
        console.log(`- Target: PLATFORM REVENUE (Shortcode: ${process.env.MPESA_SHORTCODE})`);
      }

      if (orderId) console.log(`- Order: ${orderId}`);
      if (phone) console.log(`- Phone: ${phone}`);
      
      // MOCK INTEGRATION LOGIC:
      // If paymentMethod === 'M-Pesa', you would call Safaricom STK Push API 
      // using either settings.mpesaShortcode (for customers) or process.env.MPESA_SHORTCODE (for subscriptions)
      
      res.json({ 
        success: true, 
        message: paymentMethod === 'M-Pesa' ? "STK Push Sent" : "Checkout Ready", 
        checkoutUrl: paymentMethod === 'Card' ? "https://intasend.com/checkout/demo" : null,
        transactionId: "TXN_" + Math.random().toString(36).substr(2, 9).toUpperCase(),
        targetBusiness: tenant.name
      });
    } catch (error: any) {
      console.error('Payment Initiation Error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Webhook Route (This is where Safaricom/Intasend sends the confirmation)
  app.post("/api/payments/webhook", async (req, res) => {
    const payload = req.body;
    
    console.log('[WEBHOOK] Received payment notification:', JSON.stringify(payload, null, 2));

    try {
      // 1. Verify webhook signature (CRITICAL for production)
      // This prevents people from faking payment confirmations
      // const signature = req.headers['x-intasend-signature'];
      // if (!verifySignature(payload, signature)) return res.status(401).send('Invalid signature');

      // 2. Extract transaction details (Mapping depends on the provider)
      // We assume the provider returns the 'metadata' we sent during initiation
      const { 
        status, 
        invoice_id, // The ID from the payment provider
        metadata // Our custom data: { tenantId, type, orderId, planId }
      } = payload;

      if (status === 'COMPLETED' || status === 'SUCCESS') {
        const { tenantId, type, orderId, planId } = metadata || {};

        console.log(`[WEBHOOK] Processing successful ${type} for tenant ${tenantId}`);

        if (type === 'SUBSCRIPTION' && planId) {
          // Update the tenant's subscription plan
          const { error } = await supabase
            .from('tenants')
            .update({ plan: planId })
            .eq('id', tenantId);
          
          if (error) throw error;
          console.log(`[WEBHOOK] Tenant ${tenantId} upgraded to ${planId}`);
        } 
        else if ((type === 'POS_CHECKOUT' || type === 'ORDER') && orderId) {
          // Update the specific invoice/order status to 'completed'
          const { error } = await supabase
            .from('invoices')
            .update({ payment_status: 'completed' })
            .eq('id', orderId);

          if (error) throw error;
          console.log(`[WEBHOOK] Order ${orderId} marked as COMPLETED`);
        }
      }

      res.json({ received: true, status: 'processed' });
    } catch (error: any) {
      console.error('[WEBHOOK ERROR]:', error.message);
      // We still return 200 to the provider to stop retries, but log the error internally
      res.status(200).json({ received: true, error: error.message });
    }
  });

  // Complete Sale Route (Server-Side Business Logic)
  app.post("/api/sales/complete", async (req, res) => {
    const { invoice, tenantId } = req.body;
    
    try {
      // 1. Insert the Invoice
      const { data: invData, error: invError } = await supabase
        .from('invoices')
        .insert([{
          tenant_id: tenantId,
          customer_id: invoice.customerId,
          branch_id: invoice.branchId,
          items: invoice.items,
          subtotal: invoice.subtotal,
          discount: invoice.discount,
          tax: invoice.tax,
          total: invoice.total,
          payment_method: invoice.paymentMethod,
          payment_status: invoice.paymentStatus,
          check_in_time: invoice.checkInTime,
          check_out_time: invoice.checkOutTime,
          deposit_applied: invoice.depositApplied,
          wallet_applied: invoice.walletApplied,
          points_applied: invoice.pointsApplied,
          promo_code: invoice.promoCode
        }])
        .select()
        .single();

      if (invError) throw invError;

      // 2. Process Stock Deductions & Commissions
      // We fetch all services and products for this tenant to ensure we use authoritative data
      const { data: services } = await supabase.from('services').select('*').eq('tenant_id', tenantId);
      const { data: products } = await supabase.from('products').select('*').eq('tenant_id', tenantId);
      const { data: customer } = await supabase.from('customers').select('*').eq('id', invoice.customerId).single();

      const stockUpdates: { id: string, newStock: number }[] = [];
      const commissionEntries: any[] = [];

      for (const item of invoice.items) {
        if (item.type === 'service') {
          const service = services?.find(s => s.id === item.id);
          if (service) {
            // Calculate Commission
            const baseCommission = item.price * item.quantity * (service.commission_rate || 0);
            if (item.staffAssignments && item.staffAssignments.length > 0) {
              item.staffAssignments.forEach((assignment: any) => {
                commissionEntries.push({
                  tenant_id: tenantId,
                  staff_id: assignment.staffId,
                  invoice_id: invData.id,
                  amount: baseCommission * (assignment.splitPercentage / 100),
                  status: 'pending'
                });
              });
            }

            // Consumables Stock Deduction
            if (service.consumables) {
              for (const consumable of service.consumables) {
                const hqProduct = products?.find(p => p.id === consumable.productId);
                if (hqProduct) {
                  const branchProduct = products?.find(p => p.sku === hqProduct.sku && p.branch_id === invoice.branchId);
                  const targetProduct = branchProduct || hqProduct;
                  const deduction = consumable.quantity * item.quantity;
                  
                  // Track update (handle multiple items affecting same product)
                  const existingUpdate = stockUpdates.find(u => u.id === targetProduct.id);
                  if (existingUpdate) {
                    existingUpdate.newStock -= deduction;
                  } else {
                    stockUpdates.push({ id: targetProduct.id, newStock: targetProduct.stock - deduction });
                  }
                }
              }
            }
          }
        } else if (item.type === 'product') {
          const product = products?.find(p => p.id === item.id);
          if (product) {
            const deduction = item.quantity;
            const existingUpdate = stockUpdates.find(u => u.id === product.id);
            if (existingUpdate) {
              existingUpdate.newStock -= deduction;
            } else {
              stockUpdates.push({ id: product.id, newStock: product.stock - deduction });
            }
          }
        }
      }

      // 3. Execute Stock Updates
      for (const update of stockUpdates) {
        await supabase
          .from('products')
          .update({ stock: Math.max(0, update.newStock) })
          .eq('id', update.id);
      }

      // 4. Execute Commission Inserts
      if (commissionEntries.length > 0) {
        await supabase.from('commissions').insert(commissionEntries);
      }

      // 5. Update Customer Stats
      if (customer) {
        const pointsEarned = Math.floor(invoice.total);
        const pointsRedeemed = (invoice.pointsApplied || 0) * 10;
        const updatedCustomer = {
          wallet_balance: customer.wallet_balance - (invoice.walletApplied || 0),
          loyalty_points: Math.max(0, customer.loyalty_points - pointsRedeemed + pointsEarned),
          total_spent: customer.total_spent + invoice.total,
          visits: customer.visits + 1
        };
        await supabase.from('customers').update(updatedCustomer).eq('id', customer.id);
      }

      // 6. Update Appointment Status
      const { data: appts } = await supabase
        .from('appointments')
        .select('id')
        .eq('customer_id', invoice.customerId)
        .neq('status', 'COMPLETED');
      
      if (appts && appts.length > 0) {
        // Mark the most recent non-completed appointment as completed
        await supabase.from('appointments').update({ status: 'COMPLETED' }).eq('id', appts[0].id);
      }

      res.json({ success: true, invoiceId: invData.id });
    } catch (error: any) {
      console.error('Sale Completion Error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    
    // Catch-all route for SPA
    app.get(/(.*)/, (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
