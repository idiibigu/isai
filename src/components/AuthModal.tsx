import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { 
  X, 
  User, 
  Store, 
  Lock, 
  Phone, 
  Mail, 
  MapPin, 
  Sparkles, 
  CheckCircle, 
  AlertCircle,
  ShieldCheck
} from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "login" | "register_buyer" | "register_seller";
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = "login",
}) => {
  if (!isOpen) return null;

  const { login, register, quickSwitch } = useAuth();
  const [mode, setMode] = useState<"login" | "register_buyer" | "register_seller">(initialMode);
  
  // Login form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");

  // Register common
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("القاهرة");
  const [address, setAddress] = useState("");

  // Register seller specific
  const [storeName, setStoreName] = useState("");
  const [storeCategory, setStoreCategory] = useState("إلكترونيات وهواتف");
  const [storeWhatsapp, setStoreWhatsapp] = useState("");
  const [storeDescription, setStoreDescription] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    const res = await login(loginEmail, loginPass);
    setIsLoading(false);
    if (res.success) {
      onClose();
    } else {
      setErrorMsg(res.error || "فشل تسجيل الدخول");
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    const isSeller = mode === "register_seller";
    const payload = {
      name,
      email,
      phone,
      password,
      role: isSeller ? "seller" : "buyer",
      city,
      address,
      ...(isSeller ? {
        store_name: storeName,
        store_category: storeCategory,
        store_whatsapp: storeWhatsapp || phone,
        store_description: storeDescription,
      } : {})
    };

    const res = await register(payload);
    setIsLoading(false);
    if (res.success) {
      onClose();
    } else {
      setErrorMsg(res.error || "فشل إنشاء الحساب");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 z-10 animate-in slide-in-from-bottom-5">
        
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              {mode === "login" ? "تسجيل الدخول" : mode === "register_buyer" ? "إنشاء حساب مشتري جديد" : "تسجيل متجر جديد (بائع)"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-3 gap-1 p-2 bg-slate-100 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800">
          <button
            onClick={() => { setMode("login"); setErrorMsg(""); }}
            className={`py-2 text-xs font-bold rounded-2xl transition ${
              mode === "login"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            دخول
          </button>
          <button
            onClick={() => { setMode("register_buyer"); setErrorMsg(""); }}
            className={`py-2 text-xs font-bold rounded-2xl transition ${
              mode === "register_buyer"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            مشتري جديد
          </button>
          <button
            onClick={() => { setMode("register_seller"); setErrorMsg(""); }}
            className={`py-2 text-xs font-bold rounded-2xl transition ${
              mode === "register_seller"
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            تسجيل متجر
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/80 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {mode === "login" && (
            <form onSubmit={handleLoginSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  البريد الإلكتروني أو اسم المستخدم: *
                </label>
                <input
                  type="text"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@example.com أو mohamed@buyer.com"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  كلمة المرور: *
                </label>
                <input
                  type="password"
                  required
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-xs shadow-md active:scale-95 transition disabled:opacity-50"
              >
                {isLoading ? "جاري التحقق..." : "تسجيل الدخول"}
              </button>
            </form>
          )}

          {/* REGISTER BUYER OR SELLER */}
          {(mode === "register_buyer" || mode === "register_seller") && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  الاسم بالكامل: *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: حسام أحمد"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    رقم الهاتف: *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01012345678"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono text-left focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    البريد الإلكتروني: *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="hossam@example.com"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-left focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  كلمة المرور: *
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    المدينة: *
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  >
                    <option value="القاهرة">القاهرة</option>
                    <option value="الجيزة">الجيزة</option>
                    <option value="الإسكندرية">الإسكندرية</option>
                    <option value="المنصورة">المنصورة</option>
                    <option value="طنطا">طنطا</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    العنوان:
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="الشارع، المنطقة"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>
              </div>

              {/* SELLER EXTRA FIELDS */}
              {mode === "register_seller" && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2.5">
                  <div className="flex items-center gap-1 text-xs font-extrabold text-blue-600 dark:text-blue-400">
                    <Store className="w-3.5 h-3.5" />
                    <span>بيانات المتجر:</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      اسم المتجر أو العلامة التجارية: *
                    </label>
                    <input
                      type="text"
                      required
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="مثال: سمارت ستور للأجهزة"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        تصنيف المتجر: *
                      </label>
                      <select
                        value={storeCategory}
                        onChange={(e) => setStoreCategory(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      >
                        <option value="إلكترونيات وهواتف">إلكترونيات وهواتف</option>
                        <option value="أزياء وموضة">أزياء وموضة</option>
                        <option value="عطور وتجميل">عطور وتجميل</option>
                        <option value="مستلزمات منزلية">مستلزمات منزلية</option>
                        <option value="مأكولات وحلويات">مأكولات وحلويات</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        رقم واتساب للتواصل:
                      </label>
                      <input
                        type="tel"
                        value={storeWhatsapp}
                        onChange={(e) => setStoreWhatsapp(e.target.value)}
                        placeholder="01012345678"
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono text-left focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        dir="ltr"
                      />
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 text-white rounded-2xl font-bold text-xs shadow-md active:scale-95 transition disabled:opacity-50"
              >
                {isLoading ? "جاري إنشاء الحساب..." : mode === "register_seller" ? "تسجيل المتجر والبدء في البيع" : "إنشاء حساب مشتري"}
              </button>
            </form>
          )}

          {/* Quick Demo Switcher Options */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-center">
            <span className="text-[10px] text-slate-400">أو الدخول بنقرة واحدة كحساب تجريبي:</span>
            <div className="flex gap-1.5 justify-center">
              <button
                type="button"
                onClick={() => { quickSwitch("buyer"); onClose(); }}
                className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-bold"
              >
                مشتري (محمد)
              </button>
              <button
                type="button"
                onClick={() => { quickSwitch("seller"); onClose(); }}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold"
              >
                بائع (تيك زون)
              </button>
              <button
                type="button"
                onClick={() => { quickSwitch("admin"); onClose(); }}
                className="px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-[10px] font-bold"
              >
                المدير العام
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
