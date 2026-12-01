import React from 'react';
import { ShieldAlert, CheckCircle2, XCircle, X } from 'lucide-react';
import { sound } from '../services/sound';

export default function AgeVerificationModal({ isOpen, onConfirmYes, onConfirmNo }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border-2 border-red-200 overflow-hidden animate-in zoom-in-95 duration-150">
        
        {/* Top Restricted Header */}
        <div className="bg-gradient-to-r from-red-600 to-rose-500 text-white p-5 text-center relative">
          <button
            onClick={() => {
              sound.playClick();
              onConfirmNo();
            }}
            className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center mx-auto mb-3 border border-white/30 shadow-inner">
            <span className="text-2xl font-black tracking-tight">18+</span>
          </div>

          <h2 className="text-lg sm:text-xl font-black tracking-tight">
            Age Verification Required
          </h2>
          <p className="text-xs text-red-100 font-semibold mt-0.5">
            වයස අවුරුදු 18 සම්පූර්ණ වී ඇත්දැයි තහවුරු කරන්න
          </p>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 text-center space-y-4">
          <div className="flex items-center justify-center gap-2 text-red-600 font-bold text-xs bg-red-50 border border-red-100 px-3 py-2 rounded-2xl">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>Age-Restricted Section (වයස 18+ සීමිත කොටස)</span>
          </div>

          <div className="space-y-1.5">
            <p className="text-base font-extrabold text-slate-900">
              Are you 18 years of age or older?
            </p>
            <p className="text-sm font-bold text-slate-700">
              ඔබේ වයස අවුරුදු 18ට වඩා වැඩිද?
            </p>
            <p className="text-xs text-slate-500 pt-1 leading-relaxed">
              This section contains restricted 18+ items. You may only enter and view these products if you are 18 years or older.
            </p>
          </div>

          {/* YES / NO Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onConfirmNo();
              }}
              className="py-3 px-4 rounded-2xl bg-slate-100 hover:bg-red-50 border-2 border-slate-200 hover:border-red-300 text-slate-700 hover:text-red-700 font-black text-xs sm:text-sm flex flex-col items-center justify-center gap-0.5 transition cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <XCircle className="w-4 h-4 text-red-500" />
                <span>NO (නැත)</span>
              </div>
              <span className="text-[10px] font-semibold opacity-75">Under 18 / 18ට අඩුයි</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playSuccessChime();
                onConfirmYes();
              }}
              className="py-3 px-4 rounded-2xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black text-xs sm:text-sm shadow-lg shadow-[#36A84C]/25 flex flex-col items-center justify-center gap-0.5 transition cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>YES (ඔව්)</span>
              </div>
              <span className="text-[10px] font-semibold opacity-90">18+ / 18ට වැඩියි</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
