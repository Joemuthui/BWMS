
import React, { useState } from 'react';
import { Product, StockRequest, Branch } from '../types';
import { BRANCHES } from '../constants';

interface InventoryViewProps {
  products: Product[];
  isSuperAdmin: boolean;
  currentBranchId: string;
  onRequestStock: (req: Omit<StockRequest, 'id' | 'createdAt' | 'status'>) => void;
  stockRequests: StockRequest[];
  onUpdateStatus: (id: string, status: StockRequest['status']) => void;
  onAddProduct?: (product: Product) => void;
  onUpdateStock?: (productId: string, quantity: number) => void;
}

const InventoryView: React.FC<InventoryViewProps> = ({ 
  products, 
  isSuperAdmin, 
  currentBranchId, 
  onRequestStock, 
  stockRequests, 
  onUpdateStatus, 
  onAddProduct,
  onUpdateStock
}) => {
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showReplenishModal, setShowReplenishModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [requestQty, setRequestQty] = useState(1);
  const [tab, setTab] = useState<'stock' | 'requests'>('stock');
  const [inventorySearch, setInventorySearch] = useState('');
  const [replenishSearch, setReplenishSearch] = useState('');

  const [newProd, setNewProd] = useState<Partial<Product>>({
    name: '',
    category: 'Skincare',
    sku: '',
    price: 0,
    costPrice: 0,
    stock: 0,
    reorderLevel: 5
  });

  const handleAddProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onAddProduct && newProd.name && newProd.sku) {
      onAddProduct({
        ...newProd,
        id: `p-${Date.now()}`
      } as Product);
      setShowAddProductModal(false);
      setNewProd({ name: '', category: 'Skincare', sku: '', price: 0, costPrice: 0, stock: 0, reorderLevel: 5 });
    }
  };

  const handleReplenishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateStock && selectedProduct && requestQty > 0) {
      onUpdateStock(selectedProduct, requestQty);
      setShowReplenishModal(false);
      setSelectedProduct('');
      setRequestQty(1);
      setReplenishSearch('');
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(inventorySearch.toLowerCase()) || 
    p.sku.toLowerCase().includes(inventorySearch.toLowerCase()) ||
    p.category.toLowerCase().includes(inventorySearch.toLowerCase())
  );

  const replenishOptions = products.filter(p => 
    p.name.toLowerCase().includes(replenishSearch.toLowerCase()) || 
    p.sku.toLowerCase().includes(replenishSearch.toLowerCase())
  ).slice(0, 5);

  const lowStockItems = products.filter(p => p.stock <= p.reorderLevel);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{isSuperAdmin ? 'Master Logistics Center' : 'Branch Inventory'}</h1>
          <p className="text-slate-500">{isSuperAdmin ? 'Control global product catalog and margins' : 'Tracking local availability and replenishment'}</p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="bg-slate-100 p-1 rounded-2xl flex">
            <button onClick={() => setTab('stock')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${tab === 'stock' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}>Inventory</button>
            <button onClick={() => setTab('requests')} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${tab === 'requests' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}>Requests</button>
          </div>
          {isSuperAdmin ? (
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => setShowReplenishModal(true)}
                className="px-5 py-2.5 bg-white text-slate-700 border border-slate-200 rounded-xl text-sm font-bold hover:bg-slate-50 shadow-sm flex items-center space-x-2"
              >
                <i className="fa-solid fa-boxes-stacked"></i>
                <span>Replenish Stock</span>
              </button>
              <button 
                onClick={() => setShowAddProductModal(true)}
                className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 flex items-center space-x-2"
              >
                <i className="fa-solid fa-plus"></i>
                <span>Add Master SKU</span>
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setShowRequestModal(true)}
              className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 flex items-center space-x-2"
            >
              <i className="fa-solid fa-paper-plane"></i>
              <span>Request Replenishment</span>
            </button>
          )}
        </div>
      </div>

      {isSuperAdmin && lowStockItems.length > 0 && (
        <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl flex items-center justify-between animate-in slide-in-from-top-4">
          <div className="flex items-center space-x-3 text-rose-700">
            <i className="fa-solid fa-circle-exclamation text-lg"></i>
            <div>
              <p className="text-sm font-bold uppercase tracking-tight">Critical Low Stock Warning</p>
              <p className="text-xs font-medium opacity-80">{lowStockItems.length} products require bulk procurement immediately.</p>
            </div>
          </div>
          <button className="px-4 py-2 bg-rose-600 text-white text-[10px] font-bold rounded-lg hover:bg-rose-700 uppercase tracking-widest">Generate Purchase Order</button>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {tab === 'stock' ? (
          <>
            <div className="p-4 border-b border-slate-100 bg-slate-50/30">
              <div className="relative max-w-md">
                <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                <input 
                  type="text" 
                  placeholder="Search inventory by name, SKU or category..." 
                  className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm font-medium"
                  value={inventorySearch}
                  onChange={e => setInventorySearch(e.target.value)}
                />
              </div>
            </div>
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-left bg-slate-50/50">
                  <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Product / SKU</th>
                  <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">{isSuperAdmin ? 'Global Stock' : 'Branch Stock'}</th>
                  <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">MSRP Price</th>
                  {isSuperAdmin && <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Margin / Profit</th>}
                  <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map(p => {
                  const margin = p.costPrice ? ((p.price - p.costPrice) / p.price * 100).toFixed(0) : 0;
                  const profit = p.costPrice ? (p.price - p.costPrice).toFixed(2) : 0;
                  return (
                    <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${p.stock <= p.reorderLevel ? 'bg-rose-50 text-rose-500' : 'bg-slate-100 text-slate-400'}`}>
                            <i className="fa-solid fa-box-archive"></i>
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{p.name}</p>
                            <p className="text-[10px] text-slate-400 font-mono uppercase tracking-tighter">{p.sku} • {p.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-center">
                        <p className={`text-sm font-bold ${p.stock <= p.reorderLevel ? 'text-rose-600 underline' : 'text-slate-900'}`}>{p.stock}</p>
                      </td>
                      <td className="p-4 text-right font-bold text-indigo-600">${p.price.toLocaleString()}</td>
                      {isSuperAdmin && (
                        <td className="p-4 text-right">
                          <p className="text-sm font-bold text-emerald-600">+{margin}%</p>
                          <p className="text-[10px] text-slate-400 font-bold">${profit} profit/unit</p>
                        </td>
                      )}
                      <td className="p-4 text-right">
                         <span className={`text-[9px] font-bold px-2 py-1 rounded-full uppercase ${p.stock <= p.reorderLevel ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}`}>
                           {p.stock <= p.reorderLevel ? 'Restock Needed' : 'Healthy'}
                         </span>
                      </td>
                    </tr>
                  );
                })}
                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-10 text-center text-slate-400 font-medium italic">
                      No products found matching your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </>
        ) : (
          <div className="p-10 text-center space-y-4">
             <i className="fa-solid fa-truck-ramp-box text-5xl text-slate-200"></i>
             <p className="text-slate-400 font-medium">No active replenishment requests. Everything is synced.</p>
          </div>
        )}
      </div>

      {/* Replenish Stock Modal */}
      {showReplenishModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Replenish Master Stock</h3>
                <p className="text-xs text-slate-400">Add inventory to existing product SKUs</p>
              </div>
              <button onClick={() => setShowReplenishModal(false)} className="text-slate-400 hover:text-slate-900"><i className="fa-solid fa-xmark text-xl"></i></button>
            </div>
            <form onSubmit={handleReplenishSubmit} className="p-8 space-y-6">
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Search Product</label>
                  <div className="relative">
                    <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                    <input 
                      type="text" 
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none" 
                      placeholder="Type product name or SKU..."
                      value={replenishSearch}
                      onChange={e => setReplenishSearch(e.target.value)}
                    />
                  </div>
                  {replenishSearch && (
                    <div className="mt-2 bg-white border border-slate-100 rounded-xl shadow-lg overflow-hidden">
                      {replenishOptions.map(p => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedProduct(p.id);
                            setReplenishSearch(p.name);
                          }}
                          className={`w-full p-3 text-left hover:bg-slate-50 transition-colors flex items-center justify-between ${selectedProduct === p.id ? 'bg-indigo-50' : ''}`}
                        >
                          <div>
                            <p className="text-sm font-bold text-slate-900">{p.name}</p>
                            <p className="text-[10px] text-slate-400 font-mono">{p.sku}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] font-bold text-slate-500">Current: {p.stock}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Quantity to Add</label>
                  <input 
                    type="number" 
                    min="1"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none font-bold" 
                    value={requestQty} 
                    onChange={e => setRequestQty(parseInt(e.target.value))} 
                    required
                  />
                </div>
              </div>

              <button 
                type="submit" 
                disabled={!selectedProduct}
                className="w-full bg-indigo-600 text-white font-bold py-4 rounded-xl hover:bg-indigo-700 shadow-xl shadow-indigo-500/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Update Stock Levels
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Owner Add Product Modal */}
      {showAddProductModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">New Master Product SKU</h3>
                <p className="text-xs text-slate-400">Defining global catalog and pricing structures</p>
              </div>
              <button onClick={() => setShowAddProductModal(false)} className="text-slate-400 hover:text-slate-900"><i className="fa-solid fa-xmark text-xl"></i></button>
            </div>
            <form onSubmit={handleAddProductSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Display Name</label>
                  <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none" required value={newProd.name} onChange={e => setNewProd({...newProd, name: e.target.value})} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Internal SKU</label>
                  <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none font-mono" required value={newProd.sku} onChange={e => setNewProd({...newProd, sku: e.target.value})} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1 bg-rose-50/30 p-3 rounded-xl border border-rose-100/50">
                  <label className="text-[10px] font-bold text-rose-600 uppercase tracking-widest">Wholesale Cost ($)</label>
                  <input type="number" className="w-full bg-white border border-rose-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-rose-500 outline-none font-bold" value={newProd.costPrice} onChange={e => setNewProd({...newProd, costPrice: parseFloat(e.target.value)})} />
                </div>
                <div className="space-y-1 bg-emerald-50/30 p-3 rounded-xl border border-emerald-100/50">
                  <label className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Retail Price ($)</label>
                  <input type="number" className="w-full bg-white border border-emerald-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 outline-none font-bold" value={newProd.price} onChange={e => setNewProd({...newProd, price: parseFloat(e.target.value)})} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Initial Stock Level</label>
                  <input type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none" value={newProd.stock} onChange={e => setNewProd({...newProd, stock: parseInt(e.target.value)})} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Low Stock Trigger</label>
                  <input type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none" value={newProd.reorderLevel} onChange={e => setNewProd({...newProd, reorderLevel: parseInt(e.target.value)})} />
                </div>
              </div>

              <button type="submit" className="w-full bg-slate-900 text-white font-bold py-4 rounded-xl hover:bg-black shadow-xl transition-all active:scale-[0.98]">Register Product SKU</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryView;
