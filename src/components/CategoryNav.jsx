import React from 'react';
import { Store, Wheat, Carrot, Fish, Milk, Sparkles } from 'lucide-react';
import { CATEGORIES } from '../data/initialProducts';
import { sound } from '../services/sound';

const ICON_MAP = {
  Store,
  Wheat,
  Carrot,
  Fish,
  Milk,
  Sparkles,
};

export default function CategoryNav({ activeCategory, onSelectCategory, productCounts = {} }) {
  return (
    <div className="w-full bg-white border-b border-slate-200/70 py-3 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4">
        
        {/* Category Horizontal Scrolling Carousel */}
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1">
          {CATEGORIES.map((cat) => {
            const Icon = ICON_MAP[cat.icon] || Store;
            const isActive = activeCategory === cat.id;
            const count = productCounts[cat.id] ?? 0;

            return (
              <button
                key={cat.id}
                onClick={() => {
                  sound.playClick();
                  onSelectCategory(cat.id);
                }}
                className={`flex items-center gap-2.5 px-3.5 py-2 rounded-2xl whitespace-nowrap transition-all duration-200 shrink-0 cursor-pointer select-none ${
                  isActive
                    ? 'bg-[#36A84C] text-white shadow-md shadow-[#36A84C]/20 scale-[1.02] font-bold'
                    : 'bg-slate-100/80 hover:bg-slate-200/70 text-slate-700 font-semibold'
                }`}
              >
                <div
                  className={`p-1.5 rounded-xl ${
                    isActive ? 'bg-white/20 text-white' : 'bg-white text-[#36A84C] shadow-2xs'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>

                <div className="text-left leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs">{cat.name}</span>
                    {count > 0 && (
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                          isActive
                            ? 'bg-white/25 text-white'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[10px] font-normal truncate max-w-[120px] ${
                      isActive ? 'text-white/85' : 'text-slate-400'
                    }`}
                  >
                    {cat.sinhalaName}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

      </div>
    </div>
  );
}
