import React, { useState, useEffect } from "react";
import { Download, X, Smartphone, Sparkles } from "lucide-react";

export const PwaInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Check if iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIosDevice);

    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Check if user dismissed previously
      if (!sessionStorage.getItem("souq_pwa_dismissed")) {
        setShowBanner(true);
      }
    };

    window.addEventListener("beforeinstallprompt", handler);

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setShowBanner(false);
      }
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
    sessionStorage.setItem("souq_pwa_dismissed", "true");
  };

  if (!showBanner) return null;

  return (
    <div className="fixed top-16 left-4 right-4 z-40 max-w-md mx-auto bg-slate-900 text-white p-3 rounded-2xl shadow-xl border border-slate-700 flex items-center justify-between gap-2 animate-in fade-in slide-in-from-top-2">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-2xl bg-blue-500 text-white flex items-center justify-center font-bold flex-shrink-0">
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="text-xs">
          <div className="font-extrabold text-white">تثبيت تطبيق سوق AI</div>
          <div className="text-[10px] text-slate-300">
            {isIOS ? "اضغط زر المشاركة ثم 'إضافة للشاشة الرئيسية'" : "تصفح أسرع وإشعارات الطلبات الفورية"}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        {!isIOS && (
          <button
            onClick={handleInstall}
            className="px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-[11px] font-extrabold shadow-sm active:scale-95 transition"
          >
            تثبيت
          </button>
        )}
        <button
          onClick={handleDismiss}
          className="p-1 rounded-lg text-slate-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
