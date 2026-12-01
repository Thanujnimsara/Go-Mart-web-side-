import React, { useState, useEffect } from 'react';
import { Download, X, Share, PlusSquare, Monitor, Smartphone, Check } from 'lucide-react';
import { sound } from '../services/sound';

export default function PWAInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);

  useEffect(() => {
    // Check if running as installed standalone PWA
    const standaloneMode = 
      window.matchMedia('(display-mode: standalone)').matches || 
      window.navigator.standalone === true;

    setIsStandalone(standaloneMode);
    if (standaloneMode) return;

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isAppleDevice);

    // Capture standard PWA install prompt (Android, Windows, Chrome, Edge)
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // If iOS and not standalone, show after small delay
    if (isAppleDevice && !standaloneMode) {
      const timer = setTimeout(() => {
        const dismissed = sessionStorage.getItem('gomart_pwa_dismissed');
        if (!dismissed) setShowBanner(true);
      }, 1500);
      return () => clearTimeout(timer);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstallClick = async () => {
    sound.playClick();
    if (isIOS) {
      setShowIOSInstructions(true);
      return;
    }

    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setShowBanner(false);
      }
      setDeferredPrompt(null);
    } else {
      // Fallback instruction for desktop/other
      alert('To install Go Mart on this device, click the Install icon in your browser address bar or menu.');
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
    sessionStorage.setItem('gomart_pwa_dismissed', 'true');
  };

  if (isStandalone || !showBanner) return null;

  return (
    <>
      {/* Floating Bottom / Banner Prompt */}
      <div className="fixed bottom-4 left-4 right-4 max-w-md mx-auto z-40 animate-in slide-in-from-bottom duration-300">
        <div className="bg-white rounded-3xl p-3.5 sm:p-4 shadow-2xl border-2 border-[#36A84C]/30 flex items-center justify-between gap-3">
          
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl overflow-hidden border border-slate-100 shadow-xs shrink-0">
              <img src="./logo.jpg" alt="Go Mart Icon" className="w-full h-full object-cover" />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-slate-900 text-sm">Install Go Mart App</span>
                <span className="text-[10px] font-bold text-white bg-[#36A84C] px-1.5 rounded-sm">PWA</span>
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-1">
                Faster checkout & offline grocery ordering
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleInstallClick}
              className="py-2 px-3.5 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] active:scale-95 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-[#F69B19]/25 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install</span>
            </button>

            <button
              onClick={handleDismiss}
              className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
              aria-label="Dismiss banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>

      {/* iOS Safari Installation Guide Modal */}
      {showIOSInstructions && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl overflow-hidden border border-slate-100">
                  <img src="./logo.jpg" alt="Go Mart" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Install Go Mart on iOS</h3>
                  <p className="text-[11px] text-slate-500">Safari Home Screen App</p>
                </div>
              </div>
              <button
                onClick={() => setShowIOSInstructions(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700 bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-blue-100 text-blue-600 shrink-0">
                  <Share className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-900">Step 1: </span>
                  <span>Tap the <strong>Share</strong> button on the bottom bar of Safari.</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-100 text-[#36A84C] shrink-0">
                  <PlusSquare className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-900">Step 2: </span>
                  <span>Scroll down and select <strong>"Add to Home Screen"</strong>.</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-amber-100 text-amber-600 shrink-0">
                  <Check className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-900">Step 3: </span>
                  <span>Tap <strong>"Add"</strong> in top right. Go Mart will appear on your iPhone home screen!</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowIOSInstructions(false)}
              className="w-full py-2.5 rounded-xl bg-[#36A84C] text-white font-bold text-xs"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
