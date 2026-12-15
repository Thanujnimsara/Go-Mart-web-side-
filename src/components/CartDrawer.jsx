import React from 'react';
import { 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  MapPin, 
  AlertTriangle, 
  ArrowRight, 
  ShoppingBag, 
  ShieldCheck,
  CheckCircle2,
  Truck
} from 'lucide-react';
import { sound } from '../services/sound';

const FREE_DELIVERY_THRESHOLD = 3500;
const STANDARD_DELIVERY_FEE = 250;

export default function CartDrawer({
  isOpen,
  onClose,
  cart = [],
  onUpdateQuantity,
  onClearCart,
  onProceedToCheckout,
  currentLocation,
  onOpenLocationModal,
}) {
  if (!isOpen) return null;

  const originalSubtotal = cart.reduce((sum, item) => sum + (item.originalPrice || item.price) * item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalDiscount = Math.max(0, originalSubtotal - subtotal);
  const isFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;
  const deliveryFee = cart.length === 0 ? 0 : isFreeDelivery ? 0 : STANDARD_DELIVERY_FEE;
  const grandTotal = subtotal + deliveryFee;
  const amountToFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const freeDeliveryProgress = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);

  const hasLocation = currentLocation?.status === 'granted' && currentLocation?.coords;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity animate-in fade-in"
      />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between border-l border-slate-100 animate-in slide-in-from-right duration-200">
          
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-2xl bg-[#36A84C]/10 text-[#36A84C]">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-extrabold text-slate-900 text-lg">My Grocery Basket</h2>
                <p className="text-xs text-slate-500 font-medium">
                  {cart.length} {cart.length === 1 ? 'item' : 'items'} ready for express delivery
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Delivery Bar */}
          {cart.length > 0 && (
            <div className="bg-[#EBF7EE] px-4 py-2.5 border-b border-[#36A84C]/15">
              <div className="flex items-center justify-between text-xs font-bold text-[#1E293B] mb-1.5">
                <span className="flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#36A84C]" />
                  {isFreeDelivery ? (
                    <span className="text-[#36A84C]">🎉 You unlocked FREE Delivery!</span>
                  ) : (
                    <span>Add Rs. {amountToFreeDelivery.toLocaleString()} for Free Delivery</span>
                  )}
                </span>
                <span className="text-[11px] text-slate-500 font-semibold">{freeDeliveryProgress.toFixed(0)}%</span>
              </div>
              <div className="w-full bg-white/80 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-[#36A84C] h-full rounded-full transition-all duration-300"
                  style={{ width: `${freeDeliveryProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className="w-20 h-20 rounded-3xl bg-slate-100 flex items-center justify-center text-slate-300">
                  <ShoppingBag className="w-10 h-10" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">Your basket is empty</h3>
                  <p className="text-xs text-slate-500 max-w-xs mt-1">
                    Explore daily essentials, fresh produce, spices, dairy, and seafood.
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-2xl bg-[#36A84C] hover:bg-[#2e9241] text-white font-bold text-xs shadow-md transition"
                >
                  Start Shopping Now
                </button>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-3 rounded-2xl border border-slate-100 bg-slate-50/40 hover:bg-slate-50 transition"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = './logo.jpg';
                    }}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-200"
                  />

                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                      {item.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 font-medium">
                      {item.unit} • Rs. {item.price.toLocaleString()}
                    </p>
                    <div className="text-xs font-black text-[#36A84C] mt-0.5">
                      Rs. {(item.price * item.quantity).toLocaleString()}
                    </div>
                  </div>

                  {/* Quantity controls */}
                  <div className="flex items-center bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
                    <button
                      onClick={() => {
                        sound.playClick();
                        onUpdateQuantity(item.id, item.quantity - 1);
                      }}
                      className="p-1.5 text-slate-600 hover:bg-slate-100 transition"
                      aria-label="Decrease"
                    >
                      {item.quantity === 1 ? <Trash2 className="w-3.5 h-3.5 text-red-500" /> : <Minus className="w-3.5 h-3.5" />}
                    </button>
                    <span className="px-2 text-xs font-black text-slate-800 min-w-[20px] text-center">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => {
                        sound.playClick();
                        onUpdateQuantity(item.id, item.quantity + 1);
                      }}
                      className="p-1.5 text-slate-600 hover:bg-slate-100 transition"
                      aria-label="Increase"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cart Footer & Strict Location Validation */}
          {cart.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-slate-100 bg-white space-y-3.5">
              
              {/* Location Verification Status */}
              {hasLocation ? (
                <div className="flex items-center justify-between p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <CheckCircle2 className="w-4 h-4 text-[#36A84C] shrink-0" />
                    <div className="truncate">
                      <span className="font-bold text-emerald-950">GPS Verified: </span>
                      <span className="text-slate-600 truncate">{currentLocation.formattedAddress}</span>
                    </div>
                  </div>
                  <button
                    onClick={onOpenLocationModal}
                    className="text-[11px] font-bold text-[#36A84C] hover:underline shrink-0 ml-2 cursor-pointer"
                  >
                    Edit Pin
                  </button>
                </div>
              ) : (
                /* MANDATORY LOCATION BLOCK WARNING BANNER */
                <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-400 text-amber-950 space-y-2">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-xs">Location Permission Required</p>
                      <p className="text-[11px] text-amber-800 leading-tight mt-0.5">
                        Orders cannot be placed without verified live GPS coordinates for home delivery.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={onOpenLocationModal}
                    className="w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Allow & Verify Location Now</span>
                  </button>
                </div>
              )}

              {/* Price Breakdown */}
              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-800">Rs. {originalSubtotal.toLocaleString()}</span>
                </div>
                {totalDiscount > 0 && (
                  <div className="flex justify-between text-[#36A84C] font-bold">
                    <span>Product Discounts</span>
                    <span>- Rs. {totalDiscount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="flex items-center gap-1">
                    <span>Delivery Fee</span>
                    {isFreeDelivery && (
                      <span className="text-[10px] font-black text-[#36A84C] bg-[#36A84C]/10 px-1.5 py-0.2 rounded-full">
                        FREE
                      </span>
                    )}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {deliveryFee === 0 ? 'Rs. 0' : `Rs. ${deliveryFee.toLocaleString()}`}
                  </span>
                </div>
                <div className="flex justify-between text-sm sm:text-base font-black text-slate-900 pt-2 border-t border-slate-100">
                  <span>Grand Total</span>
                  <span className="text-[#36A84C]">Rs. {grandTotal.toLocaleString()}</span>
                </div>
              </div>

              {/* Checkout Action Button */}
              <button
                onClick={() => {
                  if (!hasLocation) {
                    onOpenLocationModal();
                    return;
                  }
                  sound.playClick();
                  onProceedToCheckout();
                }}
                disabled={!hasLocation}
                className={`w-full py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition duration-150 cursor-pointer ${
                  hasLocation
                    ? 'bg-[#F69B19] hover:bg-[#e0890f] active:scale-[0.99] text-white shadow-[#F69B19]/30'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                }`}
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {!hasLocation && (
                <p className="text-center text-[11px] text-amber-700 font-medium">
                  🔒 Checkout is locked until delivery GPS pin is set
                </p>
              )}

            </div>
          )}

        </div>
      </div>
    </div>
  );
}
