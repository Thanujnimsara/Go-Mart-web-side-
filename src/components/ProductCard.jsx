import React, { useState, useMemo } from 'react';
import { Plus, Minus, Flame, AlertCircle, SlidersHorizontal } from 'lucide-react';
import { sound } from '../services/sound';
import { getProductVariantConfig, buildCustomVariant } from '../utils/productVariants';

export default function ProductCard({
  product,
  quantity = 0,
  cart = [],
  onAddToCart,
  onUpdateQuantity,
}) {
  const isOutOfStock = !product.inStock || product.stockCount === 0;
  const variantConfig = useMemo(() => getProductVariantConfig(product), [product]);

  const [selectedKey, setSelectedKey] = useState(() => variantConfig?.defaultKey || 'default');
  const [customActive, setCustomActive] = useState(false);
  const [customAmount, setCustomAmount] = useState('');
  const [customUnit, setCustomUnit] = useState(() => variantConfig?.customUnits?.[0] || 'g');

  const activeVariant = useMemo(() => {
    if (!variantConfig) return null;
    if (customActive) {
      const built = buildCustomVariant(variantConfig, customAmount, customUnit);
      if (built) return built;
    }
    return (
      variantConfig.options.find((o) => o.key === selectedKey) ||
      variantConfig.options.find((o) => o.isDefault) ||
      variantConfig.options[0]
    );
  }, [variantConfig, customActive, customAmount, customUnit, selectedKey]);

  const displayUnit = activeVariant ? activeVariant.label : product.unit;
  const baseUnitPrice = activeVariant ? activeVariant.price : product.price;
  const activeDiscountPercent = Number(product.discountPercent) || 0;
  const displayPrice =
    activeDiscountPercent > 0
      ? Math.round(baseUnitPrice * (1 - activeDiscountPercent / 100))
      : baseUnitPrice;
  const cartItemId =
    !variantConfig || !activeVariant || activeVariant.isDefault
      ? product.id
      : `${product.id}__${activeVariant.shortLabel.replace(/\s+/g, '')}`;

  const matchedCartItem = useMemo(() => {
    if (Array.isArray(cart) && cart.length > 0) {
      return cart.find((i) => i.id === cartItemId);
    }
    return null;
  }, [cart, cartItemId]);

  const activeQuantity = Array.isArray(cart) && variantConfig
    ? matchedCartItem?.quantity || 0
    : matchedCartItem?.quantity ?? quantity;

  const otherVariantsInCart = useMemo(() => {
    if (!Array.isArray(cart) || !variantConfig) return [];
    return cart.filter(
      (i) =>
        i.id !== cartItemId &&
        (i.id === product.id || i.baseProductId === product.id || i.id.startsWith(`${product.id}__`))
    );
  }, [cart, cartItemId, product.id, variantConfig]);

  const handleAdd = (e) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    sound.playClick();
    onAddToCart({
      ...product,
      id: cartItemId,
      baseProductId: product.id,
      unit: displayUnit,
      price: displayPrice,
      originalPrice: baseUnitPrice,
      discountPercent: activeDiscountPercent,
    });
  };

  const handleIncrement = (e) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    sound.playClick();
    onUpdateQuantity(cartItemId, activeQuantity + 1);
  };

  const handleDecrement = (e) => {
    e.stopPropagation();
    sound.playClick();
    onUpdateQuantity(cartItemId, Math.max(0, activeQuantity - 1));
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
          {/* Active Unit pill */}
          <span className="inline-block text-[11px] font-bold text-[#36A84C] bg-[#36A84C]/10 px-2 py-0.5 rounded-md">
            {displayUnit}
          </span>

          <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-[#36A84C] transition">
            {product.name}
          </h3>

          <p className="text-[11px] font-medium text-slate-500 truncate">
            {product.sinhalaName}
          </p>
        </div>

        {/* Flexible Weight / Volume / Portion Selector */}
        {variantConfig && !isOutOfStock && (
          <div className="mb-2 pt-1.5 border-t border-slate-100 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
              <span>ප්‍රමාණය තෝරන්න:</span>
              {otherVariantsInCart.length > 0 && (
                <span className="text-[#36A84C] font-extrabold truncate max-w-[95px]">
                  +Cart: {otherVariantsInCart.map((v) => `${v.unit}(${v.quantity})`).join(', ')}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1">
              {variantConfig.options.map((opt) => {
                const isSelected = !customActive && activeVariant?.key === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      sound.playClick();
                      setCustomActive(false);
                      setSelectedKey(opt.key);
                    }}
                    className={`px-1.5 py-0.5 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#36A84C] text-white border-[#36A84C] shadow-2xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#36A84C]/60 hover:text-[#36A84C]'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}

              {variantConfig.customUnits && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    sound.playClick();
                    setCustomActive((prev) => !prev);
                  }}
                  className={`px-1.5 py-0.5 rounded-lg text-[10px] font-bold border transition cursor-pointer inline-flex items-center gap-0.5 ${
                    customActive
                      ? 'bg-[#F69B19] text-white border-[#F69B19] shadow-2xs'
                      : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                  }`}
                  title="Enter custom weight or volume"
                >
                  <SlidersHorizontal className="w-2.5 h-2.5" />
                  <span>වෙනත්</span>
                </button>
              )}
            </div>

            {customActive && variantConfig.customUnits && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1 bg-amber-50/80 border border-amber-200 rounded-xl p-1"
              >
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder={customUnit === 'kg' || customUnit === 'L' ? '1.5' : '750'}
                  className="w-full min-w-0 bg-white px-2 py-1 rounded-lg border border-amber-200 text-[11px] font-bold text-slate-800 outline-none focus:ring-1 focus:ring-[#F69B19]"
                />
                <div className="flex rounded-lg overflow-hidden border border-amber-200 shrink-0">
                  {variantConfig.customUnits.map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setCustomUnit(u);
                      }}
                      className={`px-1.5 py-1 text-[10px] font-black cursor-pointer ${
                        customUnit === u
                          ? 'bg-[#F69B19] text-white'
                          : 'bg-white text-slate-600 hover:bg-amber-100'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pricing & Add / Quantity Selector */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 mt-auto">
        
        {/* Price Display */}
        <div>
          <div className="text-[10px] text-slate-400 font-semibold uppercase leading-none">
            {variantConfig ? displayUnit : 'Price'}
          </div>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Rs. {displayPrice.toLocaleString()}
            </span>
            {activeDiscountPercent > 0 && baseUnitPrice > displayPrice && (
              <span className="text-[11px] font-semibold text-slate-400 line-through">
                Rs. {baseUnitPrice.toLocaleString()}
              </span>
            )}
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
        ) : activeQuantity === 0 ? (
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
              {activeQuantity}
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
