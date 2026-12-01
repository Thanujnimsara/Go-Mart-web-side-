import React, { useState, useEffect } from 'react';
import { 
  Package, 
  MapPin, 
  Phone, 
  ExternalLink, 
  CheckCircle2, 
  Clock, 
  Truck, 
  DollarSign, 
  ShoppingBag, 
  SlidersHorizontal, 
  Plus, 
  Edit2, 
  Trash2,
  Camera,
  Image as ImageIcon,
  Volume2, 
  VolumeX, 
  Lock, 
  Unlock, 
  Search, 
  FileText,
  AlertCircle,
  Eye,
  Flame,
  Check,
  X,
  Zap,
  TrendingUp,
  Tag,
  Percent
} from 'lucide-react';
import { sound } from '../services/sound';
import { DataStore } from '../services/dataStore';
import InteractiveMap from './InteractiveMap';
import DigitalInvoice from './DigitalInvoice';

// Sri Lankan grocery preset photos for instant 1-tap selection
const PRESET_GROCERY_PHOTOS = [
  { label: 'Rice / හාල්', url: './products/p-1.jpg' },
  { label: 'Dhal / පරිප්පු', url: './products/p-5.jpg' },
  { label: 'Vegetables / එළවළු', url: './products/p-20.jpg' },
  { label: 'Fruits / පලතුරු', url: './products/p-32.jpg' },
  { label: 'Chicken / මස්', url: './products/p-38.jpg' },
  { label: 'Fish / මාළු', url: './products/p-42.jpg' },
  { label: 'Eggs / බිත්තර', url: './products/p-40.jpg' },
  { label: 'Milk / කිරි', url: './products/p-44.jpg' },
  { label: 'Spices / කුළුබඩු', url: './products/p-12.jpg' },
  { label: 'Bread / පාන්', url: './products/p-50.jpg' },
  { label: 'Beverages / බීම', url: './products/p-53.jpg' },
  { label: 'Soap / පිරිසිදු', url: './products/p-54.jpg' },
];

export default function AdminDashboard({
  orders = [],
  products = [],
  customers = [],
  onUpdateOrderStatus,
  onUpdateProductStock,
  onSaveProduct,
  onDeleteProduct,
  onUpdateProductPrice,
  onUpdateProductDiscount,
  onBulkUpdatePrices,
  onBackToStore,
}) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  
  const [activeTab, setActiveTab] = useState('inventory'); // Default to inventory so user directly sees product manager
  const [statusFilter, setStatusFilter] = useState('all');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState(null);
  
  // Inventory form state
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productSearch, setProductSearch] = useState('');

  // Daily Fast Price & Discount Updater State
  const [showBulkPriceModal, setShowBulkPriceModal] = useState(false);
  const [inlineEditingPrices, setInlineEditingPrices] = useState({});
  const [inlineEditingDiscounts, setInlineEditingDiscounts] = useState({});
  const [toastMessage, setToastMessage] = useState('');
  const [syncMode, setSyncMode] = useState(() => DataStore.getSyncMode());

  useEffect(() => {
    const unsub = DataStore.subscribe((evt) => {
      if (evt.type === 'SYNC_STATUS_CHANGED') {
        setSyncMode(evt.payload);
      }
    });
    return () => unsub();
  }, []);

  // Auto-play alert on new incoming orders if sound enabled
  useEffect(() => {
    if (orders.length > 0 && orders[0]?.orderStatus === 'Pending' && soundEnabled) {
      sound.playIncomingOrderAlert();
    }
  }, [orders.length]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const handleLogin = (e) => {
    e?.preventDefault();
    if (passwordInput === 'admin123' || passwordInput.trim() === 'admin') {
      setIsAuthenticated(true);
      setAuthError('');
      sound.playSuccessChime();
    } else {
      setAuthError('Invalid Admin Passcode. (Hint: use admin123 or click Quick Unlock)');
    }
  };

  const handleQuickUnlock = () => {
    setIsAuthenticated(true);
    setAuthError('');
    sound.playSuccessChime();
  };

  // Inline price editing handler
  const handleInlinePriceChange = (prodId, val) => {
    setInlineEditingPrices((prev) => ({
      ...prev,
      [prodId]: val,
    }));
  };

  const handleSaveInlinePrice = (prod) => {
    const newPriceVal = inlineEditingPrices[prod.id];
    if (newPriceVal === undefined || newPriceVal === '' || isNaN(Number(newPriceVal))) {
      return;
    }
    const newPrice = Number(newPriceVal);
    if (newPrice <= 0) return;

    sound.playSuccessChime();
    if (onUpdateProductPrice) {
      onUpdateProductPrice(prod.id, newPrice);
    }
    setInlineEditingPrices((prev) => {
      const copy = { ...prev };
      delete copy[prod.id];
      return copy;
    });
    showToast(`✓ Updated price of "${prod.name}" to Rs. ${newPrice.toLocaleString()}`);
  };

  // Inline discount editing handler
  const handleInlineDiscountChange = (prodId, val) => {
    setInlineEditingDiscounts((prev) => ({
      ...prev,
      [prodId]: val,
    }));
  };

  const handleSaveInlineDiscount = (prod) => {
    const newDiscountVal = inlineEditingDiscounts[prod.id];
    if (newDiscountVal === undefined || newDiscountVal === '' || isNaN(Number(newDiscountVal))) {
      return;
    }
    const newDiscount = Math.max(0, Math.min(99, Number(newDiscountVal)));

    sound.playSuccessChime();
    if (onUpdateProductDiscount) {
      onUpdateProductDiscount(prod.id, newDiscount);
    }
    setInlineEditingDiscounts((prev) => {
      const copy = { ...prev };
      delete copy[prod.id];
      return copy;
    });
    showToast(`✓ Updated discount of "${prod.name}" to ${newDiscount}% OFF`);
  };

  // Filtered orders
  const filteredOrders = orders.filter((o) => {
    if (statusFilter === 'all') return true;
    return o.orderStatus === statusFilter;
  });

  // Analytics stats
  const pendingCount = orders.filter((o) => o.orderStatus === 'Pending').length;
  const packingCount = orders.filter((o) => o.orderStatus === 'Packing').length;
  const deliveryCount = orders.filter((o) => o.orderStatus === 'Out for Delivery').length;
  const deliveredCount = orders.filter((o) => o.orderStatus === 'Delivered').length;
  const totalRevenue = orders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);

  // If not authenticated, show password prompt
  if (!isAuthenticated) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200 text-center space-y-5 animate-in fade-in">
          <div className="w-16 h-16 rounded-3xl bg-[#F69B19]/10 text-[#F69B19] flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-xl font-black text-slate-900">Go Mart Admin Portal</h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter admin passcode to update market prices, set manual discounts, and track live customer orders.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Admin Passcode (Default: admin123)"
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-center text-sm focus:ring-2 focus:ring-[#36A84C] outline-none font-mono"
            />

            {authError && (
              <p className="text-xs text-red-600 font-semibold">{authError}</p>
            )}

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-2xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-bold text-sm shadow-md transition cursor-pointer"
            >
              Sign In to Admin
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <button
              onClick={onBackToStore}
              className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Back to Storefront
            </button>
            <button
              onClick={handleQuickUnlock}
              className="text-xs font-bold text-[#F69B19] hover:underline cursor-pointer"
            >
              One-Click Demo Unlock
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-4 z-50 bg-[#36A84C] text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold animate-in slide-in-from-top">
          <CheckCircle2 className="w-4 h-4 text-white" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Admin Top Dashboard Bar */}
      <div className="bg-white border-b border-slate-200/80 px-4 py-3.5 sticky top-14 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#F69B19]/10 text-[#F69B19]">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-black text-slate-900">Admin Control Center</h1>
                <span
                  className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                    syncMode.status === 'connected'
                      ? 'bg-emerald-100 text-emerald-800'
                      : syncMode.status === 'error'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {syncMode.label}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Instant market price & discount adjustments, inventory & live GPS dispatch
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto justify-end">
            
            {/* DAILY QUICK PRICE & DISCOUNT UPDATER BUTTON */}
            <button
              onClick={() => {
                sound.playClick();
                setShowBulkPriceModal(true);
              }}
              className="py-2 px-3.5 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] active:scale-95 text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-[#F69B19]/25 transition cursor-pointer"
              title="Quickly change prices and add manual discounts to all items"
            >
              <Zap className="w-4 h-4" />
              <span>⚡ Daily Price & Discount (දෛනික මිල / වට්ටම්)</span>
            </button>

            {/* ADD PRODUCT BUTTON IN HEADER */}
            <button
              onClick={() => {
                sound.playClick();
                setEditingProduct(null);
                setShowProductModal(true);
              }}
              className="py-2 px-3.5 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] active:scale-95 text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-[#36A84C]/25 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add New Product</span>
            </button>

            {/* Audio Alert Toggle */}
            <button
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                if (!soundEnabled) sound.playIncomingOrderAlert();
              }}
              className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                soundEnabled
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
              title="Toggle audio alerts for new orders"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#36A84C]" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden md:inline">{soundEnabled ? 'Alerts ON' : 'Muted'}</span>
            </button>

            {/* Lock / Exit */}
            <button
              onClick={() => setIsAuthenticated(false)}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Lock Admin Portal"
            >
              <Unlock className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        
        {/* KPI Analytics Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Products</span>
            <div className="text-2xl font-black text-slate-900 mt-1">{products.length}</div>
            <span className="text-[11px] text-[#36A84C] font-semibold">{products.filter(p => p.inStock).length} in stock</span>
          </div>

          <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 shadow-2xs">
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Discounted Items</span>
            <div className="text-2xl font-black text-[#36A84C] mt-1">
              {products.filter(p => p.discountPercent > 0).length}
            </div>
            <span className="text-[11px] text-emerald-700 font-medium">Offers active</span>
          </div>

          <div className="bg-blue-50/70 p-4 rounded-2xl border border-blue-200 shadow-2xs">
            <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">In Packing</span>
            <div className="text-2xl font-black text-blue-600 mt-1">{packingCount}</div>
            <span className="text-[11px] text-blue-700 font-medium">At dispatch desk</span>
          </div>

          <div className="bg-purple-50/70 p-4 rounded-2xl border border-purple-200 shadow-2xs">
            <span className="text-[10px] font-bold text-purple-800 uppercase tracking-wider">Out for Delivery</span>
            <div className="text-2xl font-black text-purple-600 mt-1">{deliveryCount}</div>
            <span className="text-[11px] text-purple-700 font-medium">With rider on road</span>
          </div>

          <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200 shadow-2xs">
            <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Delivered</span>
            <div className="text-2xl font-black text-emerald-600 mt-1">{deliveredCount}</div>
            <span className="text-[11px] text-emerald-700 font-medium">Total: Rs. {totalRevenue.toLocaleString()}</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('inventory')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                activeTab === 'inventory'
                  ? 'bg-[#36A84C] text-white shadow-md shadow-[#36A84C]/20'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              Grocery Inventory, Prices & Discounts ({products.length})
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-[#F69B19] text-white shadow-md shadow-[#F69B19]/20'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              Live Orders & Dispatch ({orders.length})
            </button>
            <button
              onClick={() => setActiveTab('customers')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                activeTab === 'customers'
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              Registered Customers ({customers.length})
            </button>
          </div>
        </div>

        {/* TAB 1: INVENTORY & PRODUCT MANAGEMENT */}
        {activeTab === 'inventory' && (
          <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm space-y-4">
            
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search products to change price or discount..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#36A84C] outline-none"
                />
              </div>

              <div className="text-xs text-slate-500 font-medium hidden sm:block">
                Type price or discount % directly in the table & click <strong>✓</strong> to save
              </div>
            </div>

            {/* Products Table with Quick Inline Price & Discount Editors */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Item & Photo</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Unit</th>
                    <th className="py-3 px-3 min-w-[150px]">
                      <div className="flex items-center gap-1 text-[#36A84C]">
                        <Tag className="w-3.5 h-3.5" />
                        <span>Price (Rs.)</span>
                      </div>
                    </th>
                    <th className="py-3 px-3 min-w-[150px]">
                      <div className="flex items-center gap-1 text-[#F69B19]">
                        <Percent className="w-3.5 h-3.5" />
                        <span>Discount (%)</span>
                      </div>
                    </th>
                    <th className="py-3 px-3">Stock Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products
                    .filter((p) =>
                      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
                      p.sinhalaName?.toLowerCase().includes(productSearch.toLowerCase())
                    )
                    .map((prod) => {
                      // Price editing
                      const isEditingPrice = inlineEditingPrices[prod.id] !== undefined;
                      const currentPriceVal = isEditingPrice ? inlineEditingPrices[prod.id] : prod.price;
                      const priceChanged = isEditingPrice && Number(inlineEditingPrices[prod.id]) !== prod.price;

                      // Discount editing
                      const isEditingDiscount = inlineEditingDiscounts[prod.id] !== undefined;
                      const currentDiscountVal = isEditingDiscount ? inlineEditingDiscounts[prod.id] : (prod.discountPercent || 0);
                      const discountChanged = isEditingDiscount && Number(inlineEditingDiscounts[prod.id]) !== (prod.discountPercent || 0);

                      return (
                        <tr key={prod.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 flex items-center gap-3">
                            <img
                              src={prod.image}
                              alt={prod.name}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = './logo.jpg';
                              }}
                              className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                            />
                            <div>
                              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                <span>{prod.name}</span>
                                {prod.popular && (
                                  <span className="bg-[#F69B19] text-white text-[9px] font-black px-1.5 py-0.2 rounded-full">
                                    HOT
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 font-medium">{prod.sinhalaName}</div>
                            </div>
                          </td>
                          <td className="py-3 px-3 capitalize text-slate-600">{prod.category}</td>
                          <td className="py-3 px-3 text-slate-600 font-semibold">{prod.unit}</td>
                          
                          {/* INLINE QUICK PRICE INPUT & SAVE BUTTON */}
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1.5">
                              <div className="relative flex items-center">
                                <span className="absolute left-2.5 text-[11px] text-slate-400 font-bold select-none">
                                  Rs.
                                </span>
                                <input
                                  type="number"
                                  value={currentPriceVal}
                                  onChange={(e) => handleInlinePriceChange(prod.id, e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveInlinePrice(prod);
                                  }}
                                  className={`pl-8 pr-2 py-1.5 w-24 rounded-xl font-mono font-bold text-xs border outline-none transition ${
                                    priceChanged
                                      ? 'border-[#F69B19] bg-amber-50/70 text-slate-900 ring-2 ring-[#F69B19]/30'
                                      : 'border-slate-200 bg-white text-slate-800 focus:border-[#36A84C] focus:ring-1 focus:ring-[#36A84C]'
                                  }`}
                                  placeholder="0"
                                />
                              </div>

                              {priceChanged && (
                                <button
                                  onClick={() => handleSaveInlinePrice(prod)}
                                  className="p-1.5 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white shadow-xs transition cursor-pointer"
                                  title="Save New Price"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            {prod.oldPrice && prod.oldPrice !== prod.price && (
                              <div className="text-[10px] text-slate-400 line-through mt-0.5">
                                was Rs. {prod.oldPrice.toLocaleString()}
                              </div>
                            )}
                          </td>

                          {/* INLINE MANUAL DISCOUNT INPUT & SAVE */}
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1.5">
                              <div className="relative flex items-center">
                                <input
                                  type="number"
                                  min="0"
                                  max="90"
                                  value={currentDiscountVal}
                                  onChange={(e) => handleInlineDiscountChange(prod.id, e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveInlineDiscount(prod);
                                  }}
                                  className={`pl-2 pr-6 py-1.5 w-20 rounded-xl font-mono font-bold text-xs border outline-none transition ${
                                    discountChanged
                                      ? 'border-[#36A84C] bg-emerald-50 text-slate-900 ring-2 ring-[#36A84C]/30'
                                      : Number(currentDiscountVal) > 0
                                      ? 'border-emerald-300 bg-emerald-50/60 text-[#36A84C]'
                                      : 'border-slate-200 bg-white text-slate-800'
                                  }`}
                                />
                                <span className="absolute right-2 text-[11px] text-slate-400 font-bold select-none">
                                  %
                                </span>
                              </div>

                              {discountChanged && (
                                <button
                                  onClick={() => handleSaveInlineDiscount(prod)}
                                  className="p-1.5 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white shadow-xs transition cursor-pointer"
                                  title="Save Discount"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            {Number(prod.discountPercent) > 0 && !discountChanged && (
                              <div className="text-[10px] text-[#36A84C] font-extrabold mt-0.5">
                                {prod.discountPercent}% OFF Active
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-3">
                            <button
                              onClick={() => {
                                sound.playClick();
                                onUpdateProductStock(prod.id, !prod.inStock);
                              }}
                              className={`px-3 py-1 rounded-full font-bold text-[11px] transition cursor-pointer ${
                                prod.inStock
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-red-100 text-red-800 hover:bg-red-200'
                              }`}
                            >
                              {prod.inStock ? 'In Stock (Active)' : 'Out of Stock'}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => {
                                  sound.playClick();
                                  setEditingProduct(prod);
                                  setShowProductModal(true);
                                }}
                                className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#36A84C] hover:text-[#2d8d3f] transition cursor-pointer"
                                title="Edit Item Details"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>

                              {onDeleteProduct && (
                                <button
                                  onClick={() => {
                                    if (confirm(`Are you sure you want to delete "${prod.name}" from store?`)) {
                                      sound.playClick();
                                      onDeleteProduct(prod.id);
                                    }
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition cursor-pointer"
                                  title="Delete Item"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

          </div>
        )}

        {/* TAB 2: LIVE ORDERS & DISPATCH */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            
            {/* Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
              {['all', 'Pending', 'Packing', 'Out for Delivery', 'Delivered'].map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer ${
                    statusFilter === status
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {status === 'all' ? 'All Orders' : status}
                </button>
              ))}
            </div>

            {/* Order Cards */}
            <div className="space-y-4">
              {filteredOrders.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-slate-400">
                  <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p className="font-bold text-sm text-slate-700">No orders found in this filter</p>
                </div>
              ) : (
                filteredOrders.map((order) => {
                  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${order.location.lat},${order.location.lng}`;
                  
                  return (
                    <div
                      key={order.id}
                      className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm hover:shadow-md transition space-y-4"
                    >
                      {/* Order Header Bar */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-3">
                          <span className="font-black text-slate-900 text-base">{order.id}</span>
                          <span className="text-xs text-slate-500 font-medium">
                            {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(order.createdAt).toLocaleDateString()}
                          </span>
                          <span
                            className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                              order.orderStatus === 'Pending'
                                ? 'bg-amber-100 text-amber-800 animate-pulse'
                                : order.orderStatus === 'Packing'
                                ? 'bg-blue-100 text-blue-800'
                                : order.orderStatus === 'Out for Delivery'
                                ? 'bg-purple-100 text-purple-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {order.orderStatus}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedInvoiceOrder(order)}
                            className="px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#36A84C]" />
                            <span>Digital Bill</span>
                          </button>

                          <a
                            href={googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1 rounded-xl bg-[#36A84C] hover:bg-[#2e9241] text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>Open in Google Maps Navigation</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>

                      {/* Main Order Details & Map Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        
                        {/* Customer & Address Details */}
                        <div className="space-y-2 text-xs text-slate-600 bg-slate-50/70 p-3.5 rounded-2xl border border-slate-100">
                          <div className="font-bold text-slate-900 uppercase text-[11px] text-slate-400">
                            Customer & Delivery
                          </div>
                          <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5 flex-wrap">
                            <span>{order.customer.name}</span>
                            {order.customer.username && (
                              <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-full">
                                @{order.customer.username}
                              </span>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-1.5 font-bold text-[#36A84C] flex-wrap">
                            <Phone className="w-3.5 h-3.5" />
                            <a href={`tel:${order.customer.phone}`} className="hover:underline">
                              {order.customer.phone} (Click to Call)
                            </a>
                            {order.customer.altPhone && (
                              <span className="text-[11px] text-slate-500 font-semibold">
                                • Alt: {order.customer.altPhone}
                              </span>
                            )}
                          </div>
                          {order.customer.email && (
                            <div className="text-[11px] text-slate-500">{order.customer.email}</div>
                          )}

                          <div className="pt-1 space-y-0.5">
                            <div className="font-semibold text-slate-800">
                              {order.location.houseNo ? `${order.location.houseNo}, ` : ''}
                              {order.location.streetAddress ? `${order.location.streetAddress}, ` : ''}
                              {order.location.formattedAddress}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              GPS: {order.location.lat.toFixed(5)}, {order.location.lng.toFixed(5)}
                            </div>
                            {order.location.landmark && (
                              <div className="text-slate-600">
                                <strong>Landmark:</strong> {order.location.landmark}
                              </div>
                            )}
                            {order.location.notes && (
                              <div className="text-amber-800 bg-amber-50 p-1.5 rounded-lg border border-amber-200">
                                <strong>Note:</strong> "{order.location.notes}"
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Itemized Order Breakdown */}
                        <div className="space-y-2 text-xs bg-slate-50/70 p-3.5 rounded-2xl border border-slate-100 flex flex-col justify-between">
                          <div>
                            <div className="font-bold uppercase text-[11px] text-slate-400 mb-1.5">
                              Ordered Groceries ({order.items?.length} items)
                            </div>
                            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                              {order.items?.map((item, idx) => (
                                <div key={idx} className="flex justify-between items-center text-slate-800">
                                  <span className="font-medium truncate max-w-[150px]">
                                    {item.quantity}x {item.name}
                                  </span>
                                  <span className="font-mono font-bold">
                                    Rs. {(item.price * item.quantity).toLocaleString()}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-200 flex justify-between items-center font-black text-slate-900 text-sm">
                            <span>Grand Total:</span>
                            <span className="text-[#36A84C] text-base">Rs. {order.grandTotal.toLocaleString()}</span>
                          </div>
                        </div>

                        {/* Embedded Interactive Map Preview */}
                        <div className="h-44 rounded-2xl overflow-hidden border border-slate-200">
                          <InteractiveMap
                            coords={order.location}
                            interactive={false}
                            height="100%"
                            showDeliveryRadius={true}
                          />
                        </div>

                      </div>

                      {/* One-Click Status Update Actions */}
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-slate-500 font-semibold">
                          Advance Delivery Pipeline:
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              sound.playClick();
                              onUpdateOrderStatus(order.id, 'Packing');
                            }}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                              order.orderStatus === 'Packing'
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                            }`}
                          >
                            1. Packing Order
                          </button>

                          <button
                            onClick={() => {
                              sound.playClick();
                              onUpdateOrderStatus(order.id, 'Out for Delivery');
                            }}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                              order.orderStatus === 'Out for Delivery'
                                ? 'bg-purple-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-purple-50 hover:text-purple-700'
                            }`}
                          >
                            2. Out for Delivery
                          </button>

                          <button
                            onClick={() => {
                              sound.playSuccessChime();
                              onUpdateOrderStatus(order.id, 'Delivered');
                            }}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                              order.orderStatus === 'Delivered'
                                ? 'bg-[#36A84C] text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                            }`}
                          >
                            3. Mark Delivered ✓
                          </button>
                        </div>
                      </div>

                    </div>
                  );
                })
              )}
            </div>

          </div>
        )}

        {/* TAB 3: REGISTERED CUSTOMERS DIRECTORY (FULL DELIVERY DETAILS) */}
        {activeTab === 'customers' && (
          <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  Registered Customers & Full Delivery Details ({customers.length})
                </h2>
                <p className="text-xs text-slate-500">
                  All customer profiles synced from Firebase Cloud with full phone & doorstep delivery addresses
                </p>
              </div>
            </div>

            {customers.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs space-y-1">
                <p className="font-bold text-slate-600 text-sm">No registered customers yet</p>
                <p>When customers sign up on the storefront, their complete delivery profiles appear here live.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {customers.map((cust) => (
                  <div
                    key={cust.username || cust.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-black text-slate-900 text-sm">{cust.name}</div>
                        <span className="inline-block text-[10px] font-bold bg-[#36A84C]/10 text-[#36A84C] px-2 py-0.5 rounded-full mt-0.5">
                          @{cust.username}
                        </span>
                      </div>
                      <a
                        href={`tel:${cust.phone}`}
                        className="px-2.5 py-1.5 rounded-xl bg-[#36A84C] text-white font-bold text-[11px] flex items-center gap-1 hover:bg-[#2d8d3f]"
                      >
                        <Phone className="w-3 h-3" />
                        <span>Call</span>
                      </a>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-slate-600 pt-1">
                      <div>
                        <strong>Phone:</strong> {cust.phone}
                      </div>
                      {cust.altPhone && (
                        <div>
                          <strong>WhatsApp / Alt:</strong> {cust.altPhone}
                        </div>
                      )}
                      {cust.email && (
                        <div className="sm:col-span-2">
                          <strong>Email:</strong> {cust.email}
                        </div>
                      )}
                    </div>

                    <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 space-y-1 text-slate-700">
                      <div>
                        <strong>Address:</strong>{' '}
                        {[cust.houseNo, cust.streetAddress, cust.city].filter(Boolean).join(', ')}
                      </div>
                      {cust.landmark && (
                        <div>
                          <strong>Landmark:</strong> {cust.landmark}
                        </div>
                      )}
                      {cust.deliveryNotes && (
                        <div className="text-amber-800">
                          <strong>Notes:</strong> {cust.deliveryNotes}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* Bulk Daily Fast Price & Manual Discount Updater Modal */}
      {showBulkPriceModal && (
        <BulkPriceAndDiscountModal
          products={products}
          onClose={() => setShowBulkPriceModal(false)}
          onSaveAll={(priceMap, discountMap) => {
            sound.playSuccessChime();
            if (onBulkUpdatePrices) {
              onBulkUpdatePrices(priceMap, discountMap);
            }
            setShowBulkPriceModal(false);
            showToast('✓ All market prices and discounts updated successfully across store!');
          }}
        />
      )}

      {/* Product Add / Edit Modal */}
      {showProductModal && (
        <ProductEditModal
          product={editingProduct}
          onClose={() => setShowProductModal(false)}
          onSave={(prod) => {
            onSaveProduct(prod);
            setShowProductModal(false);
            showToast(`✓ "${prod.name}" saved successfully!`);
          }}
          onDelete={onDeleteProduct ? (id) => {
            onDeleteProduct(id);
            setShowProductModal(false);
            showToast('✓ Product removed from store.');
          } : null}
        />
      )}

      {/* Digital Bill Modal */}
      {selectedInvoiceOrder && (
        <DigitalInvoice
          order={selectedInvoiceOrder}
          onClose={() => setSelectedInvoiceOrder(null)}
        />
      )}

    </div>
  );
}

// Bulk / Daily Fast Price & Manual Discount Updater Modal Component
function BulkPriceAndDiscountModal({ products, onClose, onSaveAll }) {
  const [prices, setPrices] = useState(() => {
    const init = {};
    products.forEach((p) => {
      init[p.id] = p.price;
    });
    return init;
  });

  const [discounts, setDiscounts] = useState(() => {
    const init = {};
    products.forEach((p) => {
      init[p.id] = p.discountPercent || 0;
    });
    return init;
  });

  const [activeCategoryFilter, setActiveCategoryFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [batchDiscountVal, setBatchDiscountVal] = useState(10);

  const filtered = products.filter((p) => {
    const matchCat = activeCategoryFilter === 'all' || p.category === activeCategoryFilter;
    const matchQ = !searchTerm || p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.sinhalaName?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchQ;
  });

  const handlePriceChange = (id, val) => {
    setPrices((prev) => ({
      ...prev,
      [id]: val,
    }));
  };

  const handleDiscountChange = (id, val) => {
    setDiscounts((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(99, Number(val) || 0)),
    }));
  };

  const handleApplyDiscountToAllFiltered = () => {
    const updated = { ...discounts };
    filtered.forEach((p) => {
      updated[p.id] = Number(batchDiscountVal) || 0;
    });
    setDiscounts(updated);
    sound.playClick();
  };

  const handleSave = () => {
    onSaveAll(prices, discounts);
  };

  const DISCOUNT_PRESETS = [0, 5, 10, 15, 20];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl p-5 sm:p-7 shadow-2xl border border-slate-200 space-y-4 my-6 flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-[#F69B19]/10 text-[#F69B19]">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-lg">
                Daily Price & Manual Discount Updater (දෛනික මිල සහ වට්ටම්)
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Change wholesale prices and set individual discounts (වට්ටම් %) for any grocery item
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter & Batch Discount Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs bg-slate-50 p-3 rounded-2xl border border-slate-100">
          
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search items..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white outline-none text-xs"
            />
          </div>

          {/* Category filter pills */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
            {['all', 'essentials', 'produce', 'meat', 'dairy', 'household'].map((c) => (
              <button
                key={c}
                onClick={() => setActiveCategoryFilter(c)}
                className={`px-2.5 py-1 rounded-lg font-bold capitalize transition cursor-pointer whitespace-nowrap ${
                  activeCategoryFilter === c
                    ? 'bg-[#36A84C] text-white shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {c === 'all' ? 'All' : c}
              </button>
            ))}
          </div>

          {/* Quick Apply Discount to All in current filter */}
          <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 shrink-0">
            <span className="text-[11px] font-bold text-slate-600">Bulk %:</span>
            <input
              type="number"
              min="0"
              max="90"
              value={batchDiscountVal}
              onChange={(e) => setBatchDiscountVal(e.target.value)}
              className="w-12 px-1.5 py-0.5 rounded border border-slate-200 text-center font-bold text-xs"
            />
            <button
              onClick={handleApplyDiscountToAllFiltered}
              className="px-2 py-0.5 rounded-lg bg-[#F69B19] hover:bg-[#e0890f] text-white font-bold text-[10px] cursor-pointer transition"
            >
              Apply to All Visible
            </button>
          </div>

        </div>

        {/* Scrollable list of products with Price & Manual Discount Input */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 border border-slate-100 rounded-2xl p-2.5 bg-slate-50/40">
          {filtered.map((prod) => {
            const currentPrice = prices[prod.id] !== undefined ? prices[prod.id] : prod.price;
            const currentDiscount = discounts[prod.id] !== undefined ? discounts[prod.id] : (prod.discountPercent || 0);
            
            const isPriceChanged = Number(currentPrice) !== prod.price;
            const isDiscountChanged = Number(currentDiscount) !== (prod.discountPercent || 0);

            const numPrice = Number(currentPrice) || 0;
            const numDiscount = Number(currentDiscount) || 0;
            const finalCustomerPrice = numDiscount > 0 ? Math.round(numPrice * (1 - numDiscount / 100)) : numPrice;

            return (
              <div
                key={prod.id}
                className={`p-3 rounded-2xl border bg-white transition space-y-2 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-4 ${
                  isPriceChanged || isDiscountChanged ? 'border-[#F69B19] bg-amber-50/30 shadow-xs' : 'border-slate-200/80'
                }`}
              >
                {/* Product Name & Photo */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={prod.image}
                    alt={prod.name}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = './logo.jpg';
                    }}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                      {prod.name}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium">
                      {prod.unit} • {prod.sinhalaName}
                    </div>
                    {numDiscount > 0 ? (
                      <div className="text-[11px] text-[#36A84C] font-black flex items-center gap-1.5 mt-0.5">
                        <span className="bg-[#36A84C]/15 text-[#36A84C] px-1.5 py-0.2 rounded font-black text-[10px]">
                          {numDiscount}% OFF
                        </span>
                        <span>Customer pays: Rs. {finalCustomerPrice.toLocaleString()}</span>
                        <span className="text-slate-400 line-through text-[10px]">Rs. {numPrice.toLocaleString()}</span>
                      </div>
                    ) : (
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        No discount applied (Regular Price)
                      </div>
                    )}
                  </div>
                </div>

                {/* Right controls: Price box + Manual Discount box */}
                <div className="flex flex-wrap items-center gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  
                  {/* Price Input */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase">
                      Price (Rs.)
                    </label>
                    <div className="relative flex items-center">
                      <span className="absolute left-2.5 text-xs text-slate-400 font-bold select-none">
                        Rs.
                      </span>
                      <input
                        type="number"
                        value={currentPrice}
                        onChange={(e) => handlePriceChange(prod.id, e.target.value)}
                        className={`w-24 pl-8 pr-2 py-1.5 rounded-xl font-mono font-bold text-xs border outline-none text-right transition ${
                          isPriceChanged
                            ? 'border-[#F69B19] bg-amber-100/60 text-amber-950 ring-2 ring-[#F69B19]/30'
                            : 'border-slate-200 bg-slate-50 text-slate-800 focus:bg-white'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Manual Discount % Input & Shortcuts */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-[10px] font-bold text-[#36A84C] uppercase">
                        Discount % (වට්ටම)
                      </label>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          min="0"
                          max="90"
                          value={currentDiscount}
                          onChange={(e) => handleDiscountChange(prod.id, e.target.value)}
                          className={`w-16 pl-2 pr-5 py-1.5 rounded-xl font-mono font-bold text-xs border outline-none text-right transition ${
                            numDiscount > 0
                              ? 'border-[#36A84C] bg-emerald-50 text-[#36A84C] ring-2 ring-[#36A84C]/25'
                              : 'border-slate-200 bg-slate-50 text-slate-800 focus:bg-white'
                          }`}
                        />
                        <span className="absolute right-1.5 text-xs text-slate-400 font-bold select-none">
                          %
                        </span>
                      </div>

                      {/* Quick 1-click discount pills */}
                      <div className="flex items-center gap-1">
                        {DISCOUNT_PRESETS.map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => handleDiscountChange(prod.id, d)}
                            className={`px-1.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                              numDiscount === d
                                ? 'bg-[#36A84C] text-white shadow-2xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {d}%
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                </div>

              </div>
            );
          })}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] active:scale-95 text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-[#F69B19]/25 transition cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Save All Prices & Discounts (මිල සහ වට්ටම් සියල්ල සුරකින්න)</span>
          </button>
        </div>

      </div>
    </div>
  );
}

// Product Edit / Add Submodal with Photo Upload and Presets
function ProductEditModal({ product, onClose, onSave, onDelete }) {
  const [formData, setFormData] = useState({
    id: product?.id || '',
    name: product?.name || '',
    sinhalaName: product?.sinhalaName || '',
    category: product?.category || 'essentials',
    price: product?.price || '',
    unit: product?.unit || '1 kg pack',
    image: product?.image || PRESET_GROCERY_PHOTOS[0].url,
    inStock: product ? product.inStock : true,
    stockCount: product?.stockCount || 30,
    discountPercent: product?.discountPercent || 0,
    popular: product?.popular || false,
    description: product?.description || '',
  });

  const [imageTab, setImageTab] = useState('preset'); // 'preset', 'upload', 'url'

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 600;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        setFormData((prev) => ({
          ...prev,
          image: compressed,
        }));
      };
      img.onerror = () => {
        setFormData((prev) => ({
          ...prev,
          image: uploadEvent.target.result,
        }));
      };
      img.src = uploadEvent.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.price) {
      alert('Please fill in Product Name and Price in LKR (Rs.)');
      return;
    }
    sound.playSuccessChime();
    onSave({
      ...formData,
      price: Number(formData.price),
      stockCount: Number(formData.stockCount) || 20,
      discountPercent: Number(formData.discountPercent) || 0,
    });
  };

  const COMMON_UNITS = ['250 g pack', '500 g pack', '1 kg pack', '5 kg bag', '1 Liter bottle', '10 eggs pack', '1 standard loaf', '1 item'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-3xl p-5 sm:p-7 shadow-2xl border border-slate-200 space-y-4 my-6">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#36A84C]/10 text-[#36A84C]">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-lg">
                {product ? 'Edit Grocery Item (වෙනස් කිරීම)' : 'Add New Grocery Item (අලුත් භාණ්ඩයක් ඇතුළත් කිරීම)'}
              </h3>
              <p className="text-xs text-slate-500">
                Immediately updates live on customer storefront & mobile PWA
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          
          {/* 1. Names: English and Sinhala */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Product Name (English) *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Samba Rice / Red Dhal"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Product Name (Sinhala - සිංහලෙන්) *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. සම්බා සහල් / රතු පරිප්පු"
                value={formData.sinhalaName}
                onChange={(e) => setFormData({ ...formData, sinhalaName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
              />
            </div>
          </div>

          {/* 2. Category & Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Grocery Category *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C] font-medium"
              >
                <option value="essentials">Cooking Essentials (හාල්, පරිප්පු, කුළුබඩු)</option>
                <option value="produce">Fresh Veg & Fruits (එළවළු සහ පලතුරු)</option>
                <option value="meat">Meat & Seafood (මස්, මාළු, බිත්තර)</option>
                <option value="dairy">Dairy & Milk Powder (කිරිපිටි, කිරි)</option>
                <option value="household">Bakery & Household (බේකරි, පිරිසිදුකාරක)</option>
                <option value="adult18">18+ Store (වයස 18+ භාණ්ඩ)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Price in LKR (රුපියල් මිල) *</label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-slate-400 font-bold">Rs.</span>
                <input
                  type="number"
                  required
                  placeholder="e.g. 450"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C] font-mono font-bold"
                />
              </div>
            </div>
          </div>

          {/* 3. Unit Weights & Quick Presets */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Unit Weight / Pack Size</label>
            <input
              type="text"
              value={formData.unit}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              placeholder="e.g. 500g, 1 kg, 1 pack"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C] mb-1.5"
            />
            {/* Quick click pills */}
            <div className="flex flex-wrap gap-1.5">
              {COMMON_UNITS.map((u) => (
                <button
                  type="button"
                  key={u}
                  onClick={() => setFormData({ ...formData, unit: u })}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition ${
                    formData.unit === u
                      ? 'bg-[#36A84C] text-white border-[#36A84C]'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Product Photo Selection: Upload or Presets */}
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-[#36A84C]" />
                Product Photo (භාණ්ඩයේ ඡායාරූපය)
              </span>

              {/* Photo Method switcher */}
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setImageTab('preset')}
                  className={`px-2 py-0.5 rounded-lg transition ${imageTab === 'preset' ? 'bg-[#36A84C] text-white' : 'text-slate-600'}`}
                >
                  Presets
                </button>
                <button
                  type="button"
                  onClick={() => setImageTab('upload')}
                  className={`px-2 py-0.5 rounded-lg transition ${imageTab === 'upload' ? 'bg-[#36A84C] text-white' : 'text-slate-600'}`}
                >
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => setImageTab('url')}
                  className={`px-2 py-0.5 rounded-lg transition ${imageTab === 'url' ? 'bg-[#36A84C] text-white' : 'text-slate-600'}`}
                >
                  URL
                </button>
              </div>
            </div>

            {/* Current Selected Image Preview */}
            <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
              <img
                src={formData.image}
                alt="Preview"
                className="w-14 h-14 rounded-xl object-cover border border-slate-100 shadow-2xs shrink-0"
              />
              <div className="flex-1 min-w-0 text-[11px] text-slate-500">
                <span className="font-bold text-slate-800 block truncate">Photo Selected</span>
                <span className="line-clamp-1 truncate text-slate-400">{formData.image.slice(0, 50)}...</span>
              </div>
            </div>

            {/* TAB: PRESET PHOTOS */}
            {imageTab === 'preset' && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1 max-h-36 overflow-y-auto pr-1">
                {PRESET_GROCERY_PHOTOS.map((preset) => (
                  <button
                    type="button"
                    key={preset.label}
                    onClick={() => setFormData({ ...formData, image: preset.url })}
                    className={`relative rounded-xl overflow-hidden border-2 text-center group transition cursor-pointer ${
                      formData.image === preset.url ? 'border-[#36A84C] ring-2 ring-[#36A84C]/30' : 'border-transparent hover:border-slate-300'
                    }`}
                  >
                    <img src={preset.url} alt={preset.label} className="w-full h-12 object-cover" />
                    <span className="block text-[9px] font-bold text-slate-700 bg-white/90 truncate py-0.5">
                      {preset.label.split('/')[0]}
                    </span>
                    {formData.image === preset.url && (
                      <div className="absolute top-1 right-1 w-3.5 h-3.5 bg-[#36A84C] rounded-full text-white flex items-center justify-center text-[8px]">
                        ✓
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* TAB: UPLOAD FILE FROM PHONE OR PC */}
            {imageTab === 'upload' && (
              <div className="pt-1">
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-4 bg-white hover:bg-slate-50 cursor-pointer transition">
                  <Camera className="w-6 h-6 text-[#36A84C] mb-1" />
                  <span className="font-bold text-slate-700 text-xs">Take Photo or Choose from Device</span>
                  <span className="text-[10px] text-slate-400 mt-0.5">JPG, PNG, WebP supported</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            )}

            {/* TAB: PASTE URL */}
            {imageTab === 'url' && (
              <input
                type="url"
                value={formData.image}
                onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                placeholder="Paste web image link..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none bg-white text-xs"
              />
            )}
          </div>

          {/* 5. Additional Options: Stock count, discount, popular */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Stock Count</label>
              <input
                type="number"
                value={formData.stockCount}
                onChange={(e) => setFormData({ ...formData, stockCount: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Discount %</label>
              <input
                type="number"
                min="0"
                max="90"
                value={formData.discountPercent}
                onChange={(e) => setFormData({ ...formData, discountPercent: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
              />
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.popular}
                  onChange={(e) => setFormData({ ...formData, popular: e.target.checked })}
                  className="rounded text-[#F69B19] focus:ring-[#F69B19]"
                />
                <span className="font-bold text-[11px] text-slate-800 flex items-center gap-1">
                  <Flame className="w-3 h-3 text-[#F69B19]" />
                  <span>Popular Item</span>
                </span>
              </label>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Product Description (විස්තරය)</label>
            <textarea
              rows="2"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Fresh farm harvest, superior taste, quality guaranteed..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
            />
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex items-center justify-between border-t border-slate-100">
            {product && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Are you sure you want to delete "${product.name}"?`)) {
                    sound.playClick();
                    onDelete(product.id);
                  }
                }}
                className="px-3.5 py-2 rounded-xl text-red-600 bg-red-50 hover:bg-red-100 font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Item</span>
              </button>
            ) : <div />}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-[#36A84C]/25 transition cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{product ? 'Save Changes' : 'Publish Product to Store'}</span>
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
}
