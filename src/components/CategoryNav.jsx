import React from 'react';
import { Store, Wheat, Carrot, Fish, Milk, Sparkles, ShieldAlert, Lock, Wrench } from 'lucide-react';
import { CATEGORIES } from '../data/initialProducts';
import { sound } from '../services/sound';

const ICON_MAP = {
  Store,
  Wheat,
  Carrot,
  Fish,
  Milk,
  Sparkles,
  ShieldAlert,
};

export default function CategoryNav({
  activeCategory,
  onSelectCategory,
  productCounts = {},
  serviceTechCount = 0,
  ageVerified18 = false,
}) {
  return (
    <div className="w-full bg-white border-b border-slate-200/70 py-3 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4">
        
        {/* Category Horizontal Scrolling Carousel */}
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1">
          {CATEGORIES.map((cat) => {
            const Icon = ICON_MAP[cat.icon] || Store;
            const isActive = activeCategory === cat.id;
            const isRestricted18 = Boolean(cat.restricted18);
            const count = productCounts[cat.id] ?? 0;

            return (
              <React.Fragment key={cat.id}>
                <button
                  onClick={() => {
                    sound.playClick();
                    onSelectCategory(cat.id);
                  }}
                  className={`flex items-center gap-2.5 px-3.5 py-2 rounded-2xl whitespace-nowrap transition-all duration-200 shrink-0 cursor-pointer select-none ${
                    isRestricted18
                      ? isActive
                        ? 'bg-red-600 text-white shadow-md shadow-red-600/25 scale-[1.02] font-bold'
                        : 'bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-bold'
                      : isActive
                      ? 'bg-[#36A84C] text-white shadow-md shadow-[#36A84C]/20 scale-[1.02] font-bold'
                      : 'bg-slate-100/80 hover:bg-slate-200/70 text-slate-700 font-semibold'
                  }`}
                >
                  <div
                    className={`p-1.5 rounded-xl ${
                      isRestricted18
                        ? isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-red-600 shadow-2xs'
                        : isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-[#36A84C] shadow-2xs'
                    }`}
                  >
                    {isRestricted18 && !ageVerified18 ? (
                      <Lock className="w-4 h-4" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </div>

                  <div className="text-left leading-tight">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs">{cat.name}</span>
                      {isRestricted18 ? (
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                            isActive
                              ? 'bg-white/25 text-white'
                              : 'bg-red-600 text-white'
                          }`}
                        >
                          {ageVerified18 ? count : 'LOCKED'}
                        </span>
                      ) : (
                        count > 0 && (
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                              isActive
                                ? 'bg-white/25 text-white'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {count}
                          </span>
                        )
                      )}
                    </div>
                    <div
                      className={`text-[10px] font-normal truncate max-w-[120px] ${
                        isRestricted18
                          ? isActive
                            ? 'text-white/85'
                            : 'text-red-500'
                          : isActive
                          ? 'text-white/85'
                          : 'text-slate-400'
                      }`}
                    >
                      {cat.sinhalaName}
                    </div>
                  </div>
                </button>

                {/* Services Button placed right next to All Items */}
                {cat.id === 'all' && (
                  <button
                    onClick={() => {
                      sound.playClick();
                      onSelectCategory('services');
                    }}
                    className={`flex items-center gap-2.5 px-3.5 py-2 rounded-2xl whitespace-nowrap transition-all duration-200 shrink-0 cursor-pointer select-none ${
                      activeCategory === 'services'
                        ? 'bg-[#0284C7] text-white shadow-md shadow-sky-600/25 scale-[1.02] font-bold'
                        : 'bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 font-bold'
                    }`}
                  >
                    <div
                      className={`p-1.5 rounded-xl ${
                        activeCategory === 'services'
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-[#0284C7] shadow-2xs'
                      }`}
                    >
                      <Wrench className="w-4 h-4" />
                    </div>
                    <div className="text-left leading-tight">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs">Services</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                            activeCategory === 'services'
                              ? 'bg-white/25 text-white'
                              : 'bg-[#0284C7] text-white'
                          }`}
                        >
                          {serviceTechCount > 0 ? serviceTechCount : '10'}
                        </span>
                      </div>
                      <div
                        className={`text-[10px] font-normal truncate max-w-[120px] ${
                          activeCategory === 'services' ? 'text-white/85' : 'text-sky-600'
                        }`}
                      >
                        නිවාස හා කාර්මික සේවා
                      </div>
                    </div>
                  </button>
                )}
              </React.Fragment>
            );
          })}
        </div>

      </div>
    </div>
  );
}
