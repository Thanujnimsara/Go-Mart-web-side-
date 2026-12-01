import React from 'react';
import { Plus, Minus, Check, Flame, AlertCircle } from 'lucide-react';
import { sound } from '../services/sound';

export default function ProductCard({
  product,
  quantity = 0,
  onAddToCart,
  onUpdateQuantity,
}) {
  const isOutOfStock = !product.inStock || product.stockCount === 0;

  const handleAdd = (e) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    sound.playClick();
    onAddToCart(product);
  };

  const handleIncrement = (e) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    sound.playClick();
    onUpdateQuantity(product.id, quantity + 1);
  };

  const handleDecrement = (e) => {
    e.stopPropagation();
    sound.playClick();
    onUpdateQuantity(product.id, Math.max(0, quantity - 1));
  };

  return (
    <div
      className={`group relative bg-white rounded-3xl p-3 sm:p-3.5 border transition-all duration-200 flex flex-col justify-between shadow-2xs hover:shadow-md ${
        isOutOfStock
          ? 'opacity-75 border-slate-200'
          : 'border-slate-200/90 hover:border-[#36A84C]/40'
      }`}
    >
      <div>
        {/* Product Image & Badges */}
        <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-slate-50 mb-3">
          <img
            key={product.image}
            src={product.image}
            alt={product.name}
            loading="lazy"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = './logo.jpg';
            }}
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
              isOutOfStock ? 'grayscale' : ''
            }`}
          />

          {/* Popular Tag */}
          {product.popular && !isOutOfStock && (
            <div className="absolute top-2 left-2 bg-[#F69B19] text-white text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs">
              <Flame className="w-3 h-3 fill-white" />
              <span>POPULAR</span>
            </div>
          )}

          {/* Discount Tag */}
          {product.discountPercent > 0 && !isOutOfStock && (
            <div className="absolute top-2 right-2 bg-[#36A84C] text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full shadow-xs">
              {product.discountPercent}% OFF
            </div>
          )}

          {/* Out of Stock Overlay */}
          {isOutOfStock && (
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-2xs flex flex-col items-center justify-center text-white p-2 text-center">
              <AlertCircle className="w-5 h-5 text-amber-400 mb-1" />
              <span className="text-xs font-black uppercase tracking-wider">Out of Stock</span>
              <span className="text-[10px] text-slate-200">නැවත ගබඩා කෙරේ</span>
            </div>
          )}
        </div>

        {/* Product Meta */}
        <div className="space-y-1 mb-2">
          {/* Unit pill */}
          <span className="inline-block text-[11px] font-bold text-[#36A84C] bg-[#36A84C]/10 px-2 py-0.5 rounded-md">
            {product.unit}
          </span>

          <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-[#36A84C] transition">
            {product.name}
          </h3>

          <p className="text-[11px] font-medium text-slate-500 truncate">
            {product.sinhalaName}
          </p>
        </div>
      </div>

      {/* Pricing & Add / Quantity Selector */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 mt-auto">
        
        {/* Price Display */}
        <div>
          <div className="text-[10px] text-slate-400 font-semibold uppercase leading-none">Price</div>
          <div className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
            Rs. {product.price.toLocaleString()}
          </div>
        </div>

        {/* Action Button: Add or Stepper */}
        {isOutOfStock ? (
          <button
            disabled
            className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-400 text-xs font-bold cursor-not-allowed"
          >
            Sold Out
          </button>
        ) : quantity === 0 ? (
          <button
            onClick={handleAdd}
            className="flex items-center gap-1 py-1.5 px-3 rounded-xl bg-[#36A84C] hover:bg-[#2e9241] active:scale-95 text-white font-bold text-xs shadow-xs hover:shadow-md transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        ) : (
          <div className="flex items-center bg-[#36A84C] text-white rounded-xl shadow-xs overflow-hidden">
            <button
              onClick={handleDecrement}
              className="p-1.5 hover:bg-black/15 active:scale-90 transition cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-black min-w-[20px] text-center select-none">
              {quantity}
            </span>
            <button
              onClick={handleIncrement}
              className="p-1.5 hover:bg-black/15 active:scale-90 transition cursor-pointer"
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
