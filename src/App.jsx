import React, { useState, useEffect, useMemo } from 'react';
import Header from './components/Header';
import CategoryNav from './components/CategoryNav';
import ProductCard from './components/ProductCard';
import CartDrawer from './components/CartDrawer';
import LocationModal from './components/LocationModal';
import CheckoutModal from './components/CheckoutModal';
import DigitalInvoice from './components/DigitalInvoice';
import AdminDashboard from './components/AdminDashboard';
import DeliveryRiderDashboard from './components/DeliveryRiderDashboard';
import PWAInstallBanner from './components/PWAInstallBanner';
import CustomerAuthModal from './components/CustomerAuthModal';
import AgeVerificationModal from './components/AgeVerificationModal';
import CustomerServicesView from './components/CustomerServicesView';
import ServicesPortal from './components/ServicesPortal';
import { DataStore } from './services/dataStore';
import { sound } from './services/sound';
import { matchesSmartSearch } from './utils/searchMatch';
import { sortProductsByAisle, groupProductsIntoSections } from './utils/catalogOrder';
import { 
  Sparkles, 
  MapPin, 
  Clock, 
  ShieldCheck, 
  Truck, 
  Search, 
  ArrowRight,
  Flame,
  AlertTriangle,
  SlidersHorizontal,
  Bike,
  Heart
} from 'lucide-react';

export default function App() {
  // Navigation view: 'store' | 'admin' | 'delivery' | 'services'
  const [activeView, setActiveView] = useState('store');

  // Core Data State
  const [products, setProducts] = useState(() => DataStore.getProducts());
  const [orders, setOrders] = useState(() => DataStore.getOrders());
  const [customers, setCustomers] = useState(() => DataStore.getCustomers());
  const [riders, setRiders] = useState(() => DataStore.getRiders());
  const [currentRider, setCurrentRider] = useState(() => DataStore.getRiderSession());
  const [technicians, setTechnicians] = useState(() => DataStore.getTechnicians());
  const [currentTech, setCurrentTech] = useState(() => DataStore.getTechnicianSession());
  const [serviceBookings, setServiceBookings] = useState(() => DataStore.getServiceBookings());
  const [servicesPortalMode, setServicesPortalMode] = useState('login');
  const [servicesPortalTrade, setServicesPortalTrade] = useState('electrician');
  const [storePickup, setStorePickup] = useState(() => DataStore.getStorePickup());
  const [partnerShops, setPartnerShops] = useState(() => DataStore.getPartnerShops());
  const [cart, setCart] = useState(() => DataStore.getCart());
  const [currentUser, setCurrentUser] = useState(() => DataStore.getUser());
  const [currentLocation, setCurrentLocation] = useState(() => DataStore.getLocation());

  // UI Modals & Filters
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authPromptReason, setAuthPromptReason] = useState('');
  const [pendingCheckoutAfterAuth, setPendingCheckoutAfterAuth] = useState(false);
  const [ageVerified18, setAgeVerified18] = useState(false);
  const [isAgeModalOpen, setIsAgeModalOpen] = useState(false);
  const [ageDeniedNotice, setAgeDeniedNotice] = useState(false);

  // Check if customer login or location prompt should open on initial launch
  useEffect(() => {
    const user = DataStore.getUser();
    const loc = DataStore.getLocation();
    if (!user) {
      const timer = setTimeout(() => {
        setIsAuthModalOpen(true);
      }, 450);
      return () => clearTimeout(timer);
    }
    if (!loc || loc.status === 'prompt' || !loc.coords) {
      const timer = setTimeout(() => {
        setIsLocationModalOpen(true);
      }, 700);
      return () => clearTimeout(timer);
    }
  }, []);

  // Listen to real-time events across browser tabs (Store, Admin, Rider sync)
  useEffect(() => {
    const unsubscribe = DataStore.subscribe((event) => {
      if (event.type === 'NEW_ORDER') {
        setOrders((prev) => [event.payload, ...prev]);
      } else if (event.type === 'ORDER_STATUS_CHANGED') {
        setOrders((prev) =>
          prev.map((o) => (o.id === event.payload.id ? event.payload : o))
        );
        // If customer is currently viewing this invoice, update it live!
        setActiveInvoiceOrder((curr) =>
          curr?.id === event.payload.id ? event.payload : curr
        );
      } else if (event.type === 'PRODUCTS_UPDATED') {
        setProducts(event.payload);
      } else if (event.type === 'ORDERS_SYNCED') {
        setOrders(event.payload);
        setActiveInvoiceOrder((curr) => {
          if (!curr) return null;
          return event.payload.find((o) => o.id === curr.id) || curr;
        });
      } else if (event.type === 'CART_UPDATED') {
        setCart(event.payload);
      } else if (event.type === 'LOCATION_UPDATED') {
        setCurrentLocation(event.payload);
      } else if (event.type === 'CUSTOMERS_SYNCED') {
        setCustomers(event.payload);
      } else if (event.type === 'USER_UPDATED') {
        setCurrentUser(event.payload);
      } else if (event.type === 'RIDERS_SYNCED') {
        setRiders(event.payload);
      } else if (event.type === 'RIDER_SESSION_UPDATED') {
        setCurrentRider(event.payload);
      } else if (event.type === 'STORE_PICKUP_UPDATED') {
        setStorePickup(event.payload);
      } else if (event.type === 'PARTNER_SHOPS_UPDATED') {
        setPartnerShops(event.payload);
      } else if (event.type === 'TECHNICIANS_SYNCED') {
        setTechnicians(event.payload);
      } else if (event.type === 'TECH_SESSION_UPDATED') {
        setCurrentTech(event.payload);
      } else if (event.type === 'SERVICE_BOOKINGS_SYNCED') {
        setServiceBookings(event.payload);
      } else if (event.type === 'NEW_SERVICE_BOOKING') {
        setServiceBookings((prev) =>
          prev.some((b) => b.id === event.payload.id) ? prev : [event.payload, ...prev]
        );
      }
    });

    return () => unsubscribe();
  }, []);

  // Cart operations
  const handleAddToCart = (product) => {
    const existingIndex = cart.findIndex((item) => item.id === product.id);
    let updated;
    if (existingIndex >= 0) {
      updated = cart.map((item, idx) =>
        idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
      );
    } else {
      updated = [
        ...cart,
        {
          id: product.id,
          baseProductId: product.baseProductId || product.id,
          name: product.name,
          sinhalaName: product.sinhalaName || '',
          price: product.price,
          originalPrice: product.originalPrice ?? product.price,
          discountPercent: Number(product.discountPercent) || 0,
          unit: product.unit,
          image: product.image,
          quantity: 1,
        },
      ];
    }
    setCart(updated);
    DataStore.saveCart(updated);
  };

  const handleUpdateQuantity = (productId, newQuantity) => {
    let updated;
    if (newQuantity <= 0) {
      updated = cart.filter((item) => item.id !== productId);
    } else {
      updated = cart.map((item) =>
        item.id === productId ? { ...item, quantity: newQuantity } : item
      );
    }
    setCart(updated);
    DataStore.saveCart(updated);
  };

  const handleClearCart = () => {
    setCart([]);
    DataStore.clearCart();
  };

  // Location saving
  const handleSaveLocation = (locState) => {
    setCurrentLocation(locState);
    DataStore.saveLocation(locState);
  };

  // Order placement from checkout
  const handleOrderSuccess = (orderData) => {
    const created = DataStore.createOrder(orderData);
    setOrders((prev) => [created, ...prev]);
    handleClearCart();
    setIsCheckoutOpen(false);
    setIsCartOpen(false);
    setActiveInvoiceOrder(created);
  };

  // Admin / Rider order status update
  const handleUpdateOrderStatus = (
    orderId,
    newStatus,
    riderNotes,
    assignedRider = null,
    extraFields = {}
  ) => {
    const updatedList = DataStore.updateOrderStatus(
      orderId,
      newStatus,
      riderNotes,
      assignedRider,
      extraFields
    );
    setOrders(updatedList);
  };

  const handleAssignOrderShop = (orderId, pickupShop) => {
    const updatedList = DataStore.updateOrderFields(orderId, { pickupLocation: pickupShop });
    setOrders(updatedList);
  };

  const handleDeleteOrder = async (orderId) => {
    const updatedList = await DataStore.deleteOrder(orderId);
    setOrders(updatedList);
  };

  const handleUpdatePartnerShops = async (shops) => {
    const saved = await DataStore.savePartnerShops(shops);
    setPartnerShops(saved);
  };

  const handleUpdateRiderStatus = async (username, verificationStatus) => {
    const updated = await DataStore.adminUpdateRiderStatus(username, verificationStatus);
    setRiders(updated);
  };

  const handleUpdateStorePickup = async (pickupData) => {
    const saved = await DataStore.saveStorePickup(pickupData);
    setStorePickup(saved);
  };

  // Admin inventory updates
  const handleUpdateProductStock = (productId, inStock) => {
    const updatedList = DataStore.updateProductStock(productId, inStock);
    setProducts(updatedList);
  };

  const handleSaveProduct = (prod) => {
    const updatedList = DataStore.saveOrUpdateProduct(prod);
    setProducts(updatedList);
  };

  const handleDeleteProduct = (productId) => {
    const updatedList = DataStore.deleteProduct(productId);
    setProducts(updatedList);
  };

  const handleUpdateProductPrice = (productId, newPrice) => {
    const updatedList = DataStore.updateProductPrice(productId, newPrice);
    setProducts(updatedList);
  };

  const handleBulkUpdatePrices = (priceMap, discountMap) => {
    const updatedList = DataStore.bulkUpdatePrices(priceMap, discountMap);
    setProducts(updatedList);
  };

  const handleUpdateProductDiscount = (productId, discountPercent) => {
    const updatedList = DataStore.updateProductDiscount(productId, discountPercent);
    setProducts(updatedList);
  };

  // Category selection with strict 18+ age gate
  const handleSelectCategory = (catId) => {
    setAgeDeniedNotice(false);
    if (catId === 'adult18' && !ageVerified18) {
      setIsAgeModalOpen(true);
      return;
    }
    setActiveCategory(catId);
  };

  // Filtered products calculation (18+ items strictly hidden unless verified & selected)
  const filteredProducts = useMemo(() => {
    const matched = products.filter((p) => {
      const isAdultItem = p.category === 'adult18';

      if (isAdultItem) {
        if (activeCategory !== 'adult18' || !ageVerified18) {
          return false;
        }
      } else if (activeCategory === 'adult18') {
        return false;
      } else if (activeCategory !== 'all' && p.category !== activeCategory) {
        return false;
      }

      return matchesSmartSearch(p, searchQuery);
    });
    return sortProductsByAisle(matched);
  }, [products, activeCategory, searchQuery, ageVerified18]);

  const aisleSections = useMemo(() => {
    if (activeCategory !== 'all' || searchQuery.trim()) return [];
    return groupProductsIntoSections(filteredProducts);
  }, [filteredProducts, activeCategory, searchQuery]);

  const renderProductCard = (product) => {
    const cartItem = cart.find((i) => i.id === product.id);
    const quantity = cartItem ? cartItem.quantity : 0;

    return (
      <ProductCard
        key={product.id}
        product={product}
        quantity={quantity}
        cart={cart}
        onAddToCart={handleAddToCart}
        onUpdateQuantity={handleUpdateQuantity}
      />
    );
  };

  // Product counts per category (All Items strictly excludes 18+ items)
  const productCounts = useMemo(() => {
    const counts = { all: 0 };
    products.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
      if (p.category !== 'adult18') {
        counts.all += 1;
      }
    });
    return counts;
  }, [products]);

  // Cart totals
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const hasLocation = currentLocation?.status === 'granted' && currentLocation?.coords;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B]">
      
      {/* 1. Global Navigation Header */}
      <Header
        cartCount={cartCount}
        cartTotal={cartTotal}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenLocationModal={() => setIsLocationModalOpen(true)}
        onOpenAuthModal={() => {
          setAuthPromptReason('');
          setPendingCheckoutAfterAuth(false);
          setIsAuthModalOpen(true);
        }}
        currentLocation={currentLocation}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeView={activeView}
        onViewChange={setActiveView}
        currentUser={currentUser}
      />

      {/* 2. Mandatory Location Enforcement Alert Strip (If location missing) */}
      {!hasLocation && activeView === 'store' && (
        <div className="bg-gradient-to-r from-amber-500 to-[#F69B19] text-white px-4 py-2 text-xs font-bold shadow-xs">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-center sm:text-left">
              <AlertTriangle className="w-4 h-4 shrink-0 text-white animate-pulse" />
              <span>
                Location Required: Go Mart needs your doorstep GPS coordinates to deliver fresh groceries.
              </span>
            </div>
            <button
              onClick={() => {
                sound.playClick();
                setIsLocationModalOpen(true);
              }}
              className="px-3 py-1 bg-white text-slate-900 rounded-xl text-xs font-black shadow-xs hover:bg-slate-100 transition shrink-0 cursor-pointer"
            >
              Allow GPS Location Now
            </button>
          </div>
        </div>
      )}

      {/* 3. Main Views Switching */}
      <main className="flex-1">
        {/* VIEW 1: CUSTOMER STOREFRONT */}
        {activeView === 'store' && (
          <div>
            {/* Category Navigation Carousel */}
            <CategoryNav
              activeCategory={activeCategory}
              onSelectCategory={handleSelectCategory}
              productCounts={productCounts}
              serviceTechCount={
                technicians.filter(
                  (t) =>
                    t.verificationStatus !== 'Suspended' &&
                    t.verificationStatus !== 'Pending Review'
                ).length
              }
              ageVerified18={ageVerified18}
            />

            {activeCategory === 'services' ? (
              <div className="max-w-7xl mx-auto px-4 py-6">
                <CustomerServicesView
                  technicians={technicians}
                  serviceBookings={serviceBookings}
                  currentUser={currentUser}
                  currentLocation={currentLocation}
                  searchQuery={searchQuery}
                  onOpenAuthModal={(msg) => {
                    setAuthPromptReason(msg || '');
                    setIsAuthModalOpen(true);
                  }}
                  onOpenLocationModal={() => setIsLocationModalOpen(true)}
                  onOpenServicesPortal={(mode = 'login', tradeId = 'electrician') => {
                    setServicesPortalMode(mode);
                    setServicesPortalTrade(tradeId);
                    setActiveView('services');
                  }}
                  onBackToGroceries={() => setActiveCategory('all')}
                />
              </div>
            ) : (
              <>
            {/* Age Restriction Notice Banner (if user selected NO on 18+ prompt) */}
            {ageDeniedNotice && (
              <div className="max-w-7xl mx-auto px-4 pt-4">
                <div className="bg-red-50 border border-red-200 text-red-800 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs font-bold">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>
                      Access Denied: 18+ items cannot be viewed by customers under 18. (වයස අවුරුදු 18ට අඩු අයට මෙම භාණ්ඩ බැලිය නොහැක.)
                    </span>
                  </div>
                  <button
                    onClick={() => setAgeDeniedNotice(false)}
                    className="text-red-500 hover:text-red-700 font-black px-2 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            {/* Storefront Hero Banner */}
            <div className="max-w-7xl mx-auto px-4 pt-4 sm:pt-6">
              <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#36A84C] via-[#2f9642] to-[#7DC242] text-white p-6 sm:p-8 shadow-md">
                
                {/* Decorative background glows */}
                <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
                <div className="absolute right-20 top-0 w-44 h-44 bg-[#F69B19]/25 rounded-full blur-xl pointer-events-none" />

                <div className="relative z-10 max-w-xl space-y-3">
                  <div className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-black tracking-wide">
                    <Sparkles className="w-3.5 h-3.5 text-[#F69B19]" />
                    <span>Sri Lanka’s Fastest Grocery Delivery</span>
                  </div>

                  <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
                    Fresh Groceries & Household Essentials at Your Doorstep
                  </h1>

                  <p className="text-xs sm:text-sm text-emerald-50 leading-relaxed font-medium">
                    Order Keeri Samba, fresh vegetables, farm chicken, seafood, milk powder, and spices with live GPS delivery tracking.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-2 text-xs">
                    <div className="flex items-center gap-1.5 bg-black/15 px-3 py-1.5 rounded-xl backdrop-blur-xs font-semibold">
                      <Clock className="w-3.5 h-3.5 text-[#F69B19]" />
                      <span>30-45 Mins Express Delivery</span>
                    </div>

                    <div className="flex items-center gap-1.5 bg-black/15 px-3 py-1.5 rounded-xl backdrop-blur-xs font-semibold">
                      <Truck className="w-3.5 h-3.5 text-[#7DC242]" />
                      <span>Free Delivery on Rs. 3,500+</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Products Grid Section */}
            <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8 space-y-5">
              
              {/* Header with Title and Count */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                    {activeCategory === 'all'
                      ? 'Daily Essentials & Fresh Groceries'
                      : activeCategory === 'adult18'
                      ? '18+ Store (වයස 18+ සීමිත භාණ්ඩ)'
                      : productCounts[activeCategory]
                      ? `${activeCategory.toUpperCase()} Items`
                      : 'Category Products'}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Showing {filteredProducts.length} items available for immediate delivery
                  </p>
                </div>

                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-xs font-bold text-[#36A84C] hover:underline"
                  >
                    Clear search filter
                  </button>
                )}
              </div>

              {/* Grid of Product Cards */}
              {filteredProducts.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 text-slate-400 space-y-3">
                  <Search className="w-12 h-12 mx-auto text-slate-300" />
                  <p className="text-base font-bold text-slate-700">No matching grocery items found</p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Try searching for common Sri Lankan terms like "Keeri Samba", "Parippu", "Carrot", "Eggs", or "Milk".
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('all');
                    }}
                    className="px-4 py-2 rounded-xl bg-[#36A84C] text-white font-bold text-xs"
                  >
                    Reset All Filters
                  </button>
                </div>
              ) : aisleSections.length > 0 ? (
                <div className="space-y-7">
                  {/* Quick-Jump Supermarket Aisle Strip */}
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1.5 -mx-1 px-1">
                    <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider shrink-0 pr-1">
                      Aisles:
                    </span>
                    {aisleSections.map((sec) => (
                      <button
                        key={sec.key}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          document.getElementById(`aisle-${sec.key}`)?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                          });
                        }}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-emerald-50 border border-slate-200 hover:border-[#36A84C] text-xs font-bold text-slate-700 hover:text-[#166534] shadow-xs transition-all"
                      >
                        <span>{sec.emoji}</span>
                        <span>{sec.title.split('&')[0].split(',')[0].trim()}</span>
                        <span className="text-[10px] font-extrabold text-slate-400">({sec.items.length})</span>
                      </button>
                    ))}
                  </div>

                  {/* Grouped Supermarket Aisle Sections */}
                  {aisleSections.map((sec) => (
                    <section key={sec.key} id={`aisle-${sec.key}`} className="scroll-mt-24 space-y-3">
                      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-50/90 via-white to-slate-50 border border-emerald-100/80 shadow-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-white border border-emerald-200/80 shadow-xs flex items-center justify-center text-xl shrink-0">
                            {sec.emoji}
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-sm sm:text-base font-black text-slate-800 tracking-tight truncate">
                              {sec.title}
                            </h3>
                            <p className="text-[11px] font-bold text-[#36A84C] truncate">
                              {sec.sinhala}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-extrabold text-slate-600 shadow-2xs">
                          {sec.items.length} items
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4.5">
                        {sec.items.map(renderProductCard)}
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4.5">
                  {filteredProducts.map(renderProductCard)}
                </div>
              )}

            </div>

            {/* Floating Cart Pill (Mobile only when cart has items) */}
            {cartCount > 0 && (
              <div className="fixed bottom-4 left-4 right-4 sm:hidden z-30">
                <button
                  onClick={() => {
                    sound.playClick();
                    setIsCartOpen(true);
                  }}
                  className="w-full bg-[#F69B19] hover:bg-[#e0890f] text-white font-black py-3.5 px-5 rounded-2xl shadow-xl flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-white text-[#F69B19] text-xs font-black flex items-center justify-center">
                      {cartCount}
                    </span>
                    <span>View Basket</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span>Rs. {cartTotal.toLocaleString()}</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </button>
              </div>
            )}
              </>
            )}
          </div>
        )}

        {/* VIEW 2: ADMIN DASHBOARD */}
        {activeView === 'admin' && (
          <AdminDashboard
            orders={orders}
            products={products}
            customers={customers}
            riders={riders}
            technicians={technicians}
            serviceBookings={serviceBookings}
            storePickup={storePickup}
            partnerShops={partnerShops}
            onUpdateStorePickup={handleUpdateStorePickup}
            onUpdatePartnerShops={handleUpdatePartnerShops}
            onAssignOrderShop={handleAssignOrderShop}
            onUpdateRiderStatus={handleUpdateRiderStatus}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onDeleteOrder={handleDeleteOrder}
            onUpdateProductStock={handleUpdateProductStock}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateProductPrice={handleUpdateProductPrice}
            onUpdateProductDiscount={handleUpdateProductDiscount}
            onBulkUpdatePrices={handleBulkUpdatePrices}
            onBackToStore={() => setActiveView('store')}
          />
        )}

        {/* VIEW 3: DELIVERY RIDER APP */}
        {activeView === 'delivery' && (
          <DeliveryRiderDashboard
            orders={orders}
            currentRider={currentRider}
            storePickup={storePickup}
            onRiderAuthSuccess={(rider) => setCurrentRider(rider)}
            onRiderLogout={() => {
              DataStore.logoutRider();
              setCurrentRider(null);
            }}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onBackToStore={() => setActiveView('store')}
          />
        )}

        {/* VIEW 4: SERVICES PANEL FOR TECHNICIANS */}
        {activeView === 'services' && (
          <ServicesPortal
            currentTech={currentTech}
            serviceBookings={serviceBookings}
            initialMode={servicesPortalMode}
            initialTradeId={servicesPortalTrade}
            onAuthSuccess={(tech) => setCurrentTech(tech)}
            onLogout={() => {
              DataStore.logoutTechnician();
              setCurrentTech(null);
            }}
            onBackToStore={() => {
              setActiveView('store');
              setActiveCategory('services');
            }}
          />
        )}
      </main>

      {/* 4. MODALS & SIDEBARS */}
      
      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onClearCart={handleClearCart}
        onProceedToCheckout={() => {
          setIsCartOpen(false);
          if (!currentUser) {
            setPendingCheckoutAfterAuth(true);
            setAuthPromptReason(
              'Please log in or create a customer account with your full delivery details before placing your order. (ඇණවුම් කිරීමට පෙර ලොගින් වන්න)'
            );
            setIsAuthModalOpen(true);
          } else {
            setIsCheckoutOpen(true);
          }
        }}
        currentLocation={currentLocation}
        onOpenLocationModal={() => setIsLocationModalOpen(true)}
      />

      {/* Customer Login / Registration / Profile Modal */}
      <CustomerAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => {
          setIsAuthModalOpen(false);
          setAuthPromptReason('');
          setPendingCheckoutAfterAuth(false);
        }}
        currentUser={currentUser}
        requireAuthMessage={authPromptReason}
        onAuthSuccess={(user, keepModalOpen = false) => {
          setCurrentUser(user);
          setCurrentLocation(DataStore.getLocation());
          setAuthPromptReason('');
          if (!keepModalOpen) {
            setIsAuthModalOpen(false);
            const loc = DataStore.getLocation();
            if (pendingCheckoutAfterAuth) {
              setPendingCheckoutAfterAuth(false);
              if (loc?.status === 'granted' && loc?.coords) {
                setIsCheckoutOpen(true);
              } else {
                setIsLocationModalOpen(true);
              }
            } else if (!loc || loc.status === 'prompt' || !loc.coords) {
              setIsLocationModalOpen(true);
            }
          }
        }}
        onLogout={() => {
          setCurrentUser(null);
        }}
      />

      {/* 18+ Age Verification Modal */}
      <AgeVerificationModal
        isOpen={isAgeModalOpen}
        onConfirmYes={() => {
          setAgeVerified18(true);
          setAgeDeniedNotice(false);
          setIsAgeModalOpen(false);
          setActiveCategory('adult18');
        }}
        onConfirmNo={() => {
          setAgeVerified18(false);
          setIsAgeModalOpen(false);
          setAgeDeniedNotice(true);
          if (activeCategory === 'adult18') {
            setActiveCategory('all');
          }
        }}
      />

      {/* Mandatory Location Modal */}
      <LocationModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        currentLocation={currentLocation}
        onSaveLocation={handleSaveLocation}
        isBlockingMode={false}
      />

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cart={cart}
        currentLocation={currentLocation}
        currentUser={currentUser}
        onOrderSuccess={handleOrderSuccess}
        onOpenLocationModal={() => setIsLocationModalOpen(true)}
        onOpenAuthModal={() => {
          setPendingCheckoutAfterAuth(true);
          setIsAuthModalOpen(true);
        }}
      />

      {/* Digital Bill Modal */}
      {activeInvoiceOrder && (
        <DigitalInvoice
          order={activeInvoiceOrder}
          onClose={() => setActiveInvoiceOrder(null)}
        />
      )}

      {/* Cross-Platform PWA Install Banner */}
      <PWAInstallBanner />

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto py-8 px-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl overflow-hidden border border-slate-200">
              <img src="./logo.jpg" alt="Go Mart" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="font-black text-slate-900 text-sm">
                <span className="text-[#36A84C]">Go</span> <span className="text-[#F69B19]">Mart</span> Sri Lanka
              </span>
              <p className="text-[11px] text-slate-400">
                Fresh Groceries & Express Home Delivery PWA
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-slate-600 font-semibold">
            <button
              onClick={() => setActiveView('store')}
              className="hover:text-[#36A84C] cursor-pointer"
            >
              Storefront
            </button>
            <button
              onClick={() => setActiveView('admin')}
              className="hover:text-[#F69B19] cursor-pointer"
            >
              Admin Portal
            </button>
            <button
              onClick={() => setActiveView('delivery')}
              className="hover:text-[#36A84C] cursor-pointer"
            >
              Rider Dispatch
            </button>
            <button
              onClick={() => setActiveView('services')}
              className="hover:text-[#0284C7] cursor-pointer"
            >
              Services Panel
            </button>
            <button
              onClick={() => setIsLocationModalOpen(true)}
              className="hover:text-[#36A84C] cursor-pointer"
            >
              Delivery Map
            </button>
          </div>

          <p className="text-[11px] text-slate-400">
            © {new Date().getFullYear()} Go Mart (Pvt) Ltd. All rights reserved.
          </p>
        </div>
      </footer>

    </div>
  );
}
