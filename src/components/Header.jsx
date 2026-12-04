import React, { useState } from 'react';
import { 
  ShoppingBag, 
  MapPin, 
  Search, 
  ShieldCheck, 
  User, 
  Bike, 
  SlidersHorizontal,
  ChevronDown,
  Sparkles,
  PhoneCall,
  CheckCircle2,
  Wrench
} from 'lucide-react';
import { sound } from '../services/sound';

export default function Header({
  cartCount = 0,
  cartTotal = 0,
  onOpenCart,
  onOpenLocationModal,
  onOpenAuthModal,
  currentLocation,
  searchQuery,
  onSearchChange,
  activeView,
  onViewChange,
  currentUser,
}) {
  const [showRoleMenu, setShowRoleMenu] = useState(false);

  const hasLocation = currentLocation?.status === 'granted' && currentLocation?.coords;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      
      {/* Top Bar: Location bar & Role Switcher */}
      <div className="bg-[#36A84C]/5 border-b border-[#36A84C]/10 px-4 py-1.5 text-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          
          {/* Location Delivery Badge */}
          <button
            onClick={() => {
              sound.playClick();
              onOpenLocationModal();
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
              hasLocation
                ? 'bg-emerald-100/90 text-emerald-800 hover:bg-emerald-200/80'
                : 'bg-amber-100 text-amber-900 animate-pulse hover:bg-amber-200'
            }`}
          >
            <MapPin className={`w-3.5 h-3.5 shrink-0 ${hasLocation ? 'text-[#36A84C]' : 'text-amber-600'}`} />
            <span className="font-semibold text-slate-700">Deliver to:</span>
            <span className="max-w-[150px] sm:max-w-[280px] truncate text-slate-900 font-bold">
              {hasLocation
                ? currentLocation.formattedAddress || 'Pinned on Map'
                : 'Tap to Allow Location'}
            </span>
            <span className="text-[10px] text-[#36A84C] font-semibold underline ml-0.5">Change</span>
          </button>

          {/* Quick Portal Switcher (Storefront, Admin, Rider) */}
          <div className="relative">
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-slate-300 font-medium text-slate-700 shadow-2xs transition cursor-pointer"
            >
              {activeView === 'store' && (
                <>
                  <ShoppingBag className="w-3.5 h-3.5 text-[#36A84C]" />
                  <span className="hidden sm:inline">Storefront</span>
                </>
              )}
              {activeView === 'admin' && (
                <>
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#F69B19]" />
                  <span className="font-bold text-[#F69B19]">Admin Portal</span>
                </>
              )}
              {activeView === 'delivery' && (
                <>
                  <Bike className="w-3.5 h-3.5 text-[#36A84C]" />
                  <span className="font-bold text-[#36A84C]">Rider App</span>
                </>
              )}
              {activeView === 'services' && (
                <>
                  <Wrench className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span className="font-bold text-[#0284C7]">Services Panel</span>
                </>
              )}
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {showRoleMenu && (
              <div 
                className="absolute right-0 mt-1.5 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100"
                onClick={() => setShowRoleMenu(false)}
              >
                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                  Switch Interface / Role
                </div>
                
                <button
                  onClick={() => onViewChange('store')}
                  className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs hover:bg-slate-50 transition ${
                    activeView === 'store' ? 'font-bold text-[#36A84C] bg-emerald-50/50' : 'text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-[#36A84C]" />
                    <span>Customer Storefront</span>
                  </div>
                  {activeView === 'store' && <CheckCircle2 className="w-3.5 h-3.5 text-[#36A84C]" />}
                </button>

                <button
                  onClick={() => onViewChange('admin')}
                  className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs hover:bg-slate-50 transition ${
                    activeView === 'admin' ? 'font-bold text-[#F69B19] bg-amber-50/50' : 'text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#F69B19]" />
                    <span>Admin Dashboard</span>
                  </div>
                  {activeView === 'admin' && <CheckCircle2 className="w-3.5 h-3.5 text-[#F69B19]" />}
                </button>

                <button
                  onClick={() => onViewChange('delivery')}
                  className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs hover:bg-slate-50 transition ${
                    activeView === 'delivery' ? 'font-bold text-[#36A84C] bg-emerald-50/50' : 'text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Bike className="w-4 h-4 text-[#36A84C]" />
                    <span>Delivery Rider App</span>
                  </div>
                  {activeView === 'delivery' && <CheckCircle2 className="w-3.5 h-3.5 text-[#36A84C]" />}
                </button>

                <button
                  onClick={() => onViewChange('services')}
                  className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs hover:bg-slate-50 transition ${
                    activeView === 'services' ? 'font-bold text-[#0284C7] bg-sky-50/50' : 'text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-[#0284C7]" />
                    <span>Services Panel (කාර්මික)</span>
                  </div>
                  {activeView === 'services' && <CheckCircle2 className="w-3.5 h-3.5 text-[#0284C7]" />}
                </button>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3 sm:gap-6">
        
        {/* Brand Logo & Title */}
        <div 
          onClick={() => {
            sound.playClick();
            onViewChange('store');
          }}
          className="flex items-center gap-2.5 cursor-pointer shrink-0 select-none group"
        >
          <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-2xl overflow-hidden shadow-sm group-hover:scale-105 transition duration-200 border border-slate-100">
            <img 
              src="./logo.jpg" 
              alt="Go Mart Sri Lanka" 
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center text-xl sm:text-2xl font-black tracking-tight leading-none">
              <span className="text-[#36A84C]">Go</span>
              <span className="text-[#F69B19] ml-1">Mart</span>
              <span className="ml-1 text-[10px] font-bold text-white bg-[#7DC242] px-1.5 py-0.2 rounded-md uppercase">SL</span>
            </div>
            <p className="text-[10px] font-semibold text-slate-500 tracking-wide hidden sm:block">
              Fresh Groceries & Express Delivery
            </p>
          </div>
        </div>

        {/* Search Bar */}
        {activeView === 'store' && (
          <div className="flex-1 max-w-xl relative">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 absolute left-3.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search Keeri Samba, Dhal, Milk, Tea, Veggies (හාල්, පරිප්පු)..."
                className="w-full pl-10 pr-4 py-2 rounded-2xl bg-slate-100/80 border border-slate-200/80 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#36A84C] focus:bg-white transition"
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-3 text-xs text-slate-400 hover:text-slate-600 bg-slate-200 rounded-full w-4 h-4 flex items-center justify-center font-bold"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        )}

        {/* Right CTA Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          
          {/* Customer Account / Login Pill */}
          <button
            onClick={() => {
              sound.playClick();
              onOpenAuthModal && onOpenAuthModal();
            }}
            className={`flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-2xl border text-xs transition cursor-pointer ${
              currentUser
                ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-900'
                : 'bg-[#36A84C]/10 hover:bg-[#36A84C]/20 border-[#36A84C]/30 text-[#36A84C] font-bold'
            }`}
            title={currentUser ? `Signed in as @${currentUser.username}` : 'Customer Login / Register'}
          >
            <div className="w-6 h-6 rounded-full bg-[#36A84C] text-white flex items-center justify-center font-bold text-[11px] shrink-0">
              {currentUser?.name?.charAt(0)?.toUpperCase() || <User className="w-3.5 h-3.5" />}
            </div>
            <div className="hidden md:flex flex-col items-start leading-none text-left">
              <span className="font-bold text-slate-800 max-w-[110px] truncate">
                {currentUser ? currentUser.name.split(' ')[0] : 'Customer Login'}
              </span>
              <span className="text-[10px] text-slate-500">
                {currentUser ? `@${currentUser.username}` : 'Sign In / Register'}
              </span>
            </div>
            <span className="md:hidden font-bold text-xs">
              {currentUser ? currentUser.name.split(' ')[0] : 'Login'}
            </span>
          </button>

          {/* Cart Button */}
          {activeView === 'store' && (
            <button
              onClick={() => {
                sound.playClick();
                onOpenCart();
              }}
              className="relative flex items-center gap-2 py-2 px-3 sm:px-4 rounded-2xl bg-[#F69B19] hover:bg-[#e0890f] active:scale-95 text-white font-bold shadow-md shadow-[#F69B19]/25 transition cursor-pointer"
            >
              <div className="relative">
                <ShoppingBag className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-white text-[#F69B19] text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                    {cartCount}
                  </span>
                )}
              </div>
              <div className="hidden sm:flex flex-col items-start leading-none">
                <span className="text-[10px] font-medium opacity-90">My Cart</span>
                <span className="text-xs font-black">Rs. {cartTotal.toLocaleString()}</span>
              </div>
            </button>
          )}

        </div>

      </div>

    </header>
  );
}
