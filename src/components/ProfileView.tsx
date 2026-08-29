import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { 
  User as UserIcon, 
  MapPin, 
  Phone, 
  Mail, 
  LogOut, 
  Moon, 
  Sun, 
  Heart, 
  ShoppingBag, 
  Store, 
  ShieldCheck, 
  ChevronLeft, 
  Edit3, 
  CheckCircle,
  HelpCircle,
  Smartphone
} from "lucide-react";
import { Product } from "../types";

interface ProfileViewProps {
  onOpenAuth: () => void;
  onSelectProduct: (product: Product) => void;
  onNavigateTab: (tab: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  onOpenAuth,
  onSelectProduct,
  onNavigateTab,
}) => {
  const { user, token, logout, quickSwitch, refreshUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [favorites, setFavorites] = useState<Product[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<"info" | "favorites">("info");
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [address, setAddress] = useState(user?.address || "");
  const [city, setCity] = useState(user?.city || "القاهرة");

  useEffect(() => {
    if (token) {
      fetch("/api/favorites", {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          if (data.favorites) setFavorites(data.favorites);
        })
        .catch(console.error);
    }
  }, [token]);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch("/api/auth/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ address, city })
      });
      setIsEditingAddress(false);
      refreshUser();
    } catch (e) {
      console.error(e);
    }
  };

  if (!user) {
    return (
      <div className="pb-24 max-w-md mx-auto px-4 pt-8 text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
          <UserIcon className="w-8 h-8" />
        </div>
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            مرحباً بك في سوق AI
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            سجل دخولك لتتبع طلباتك، إدارة متجرك أو الشراء بضغطة زر واحدة.
          </p>
        </div>

        <button
          onClick={onOpenAuth}
          className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-xs shadow-md active:scale-95 transition"
        >
          تسجيل الدخول / إنشاء حساب جديد
        </button>

        {/* Quick switch guide */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
            أو جرّب أحد الحسابات التجريبية فوراً:
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => quickSwitch("buyer")}
              className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-2xl text-xs font-bold text-slate-800 dark:text-slate-200 text-right hover:bg-slate-200 transition"
            >
              👤 حساب مشتري
            </button>
            <button
              onClick={() => quickSwitch("seller")}
              className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-2xl text-xs font-bold text-slate-800 dark:text-slate-200 text-right hover:bg-slate-200 transition"
            >
              🏪 حساب بائع (متجر)
            </button>
            <button
              onClick={() => quickSwitch("admin")}
              className="col-span-2 p-2.5 bg-purple-50 dark:bg-purple-950/50 rounded-2xl text-xs font-bold text-purple-700 dark:text-purple-300 text-center hover:bg-purple-100 transition"
            >
              🛡️ لوحة تحكم المدير العام
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24 max-w-md mx-auto px-4 pt-3 space-y-4">
      
      {/* Profile Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4.5 space-y-3.5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-extrabold text-base shadow-sm">
              {user.name.split(" ").map(n => n[0]).slice(0, 2).join("")}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">{user.name}</h2>
                {user.role === "seller" && <Store className="w-4 h-4 text-emerald-500" />}
                {user.role === "admin" && <ShieldCheck className="w-4 h-4 text-purple-500" />}
              </div>
              <p className="text-xs text-slate-500 font-mono" dir="ltr">{user.phone || user.email}</p>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-2xl text-[10px] font-bold bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            {user.role === "seller" ? "حساب بائع" : user.role === "admin" ? "مدير النظام" : "حساب مشتري"}
          </span>
        </div>

        {/* Quick Role specific action buttons */}
        {user.role === "seller" && (
          <button
            onClick={() => onNavigateTab("profile")}
            className="w-full py-2.5 px-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 rounded-2xl text-xs font-bold flex items-center justify-between active:scale-98 transition"
          >
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4" />
              <span>إدارة المتجر، المنتجات والاشتراكات</span>
            </div>
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Sub Tabs */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveSubTab("info")}
          className={`py-2 text-xs font-bold rounded-xl transition ${
            activeSubTab === "info"
              ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          بيانات الحساب والتوصيل
        </button>

        <button
          onClick={() => setActiveSubTab("favorites")}
          className={`py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
            activeSubTab === "favorites"
              ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span>المفضلة ({favorites.length})</span>
        </button>
      </div>

      {/* TAB 1: Account Information & Address */}
      {activeSubTab === "info" && (
        <div className="space-y-3">
          
          {/* Saved Delivery Address Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  عنوان التوصيل الافتراضي
                </h3>
              </div>

              <button
                onClick={() => setIsEditingAddress(!isEditingAddress)}
                className="text-[11px] text-blue-600 font-bold flex items-center gap-1"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isEditingAddress ? "إلغاء" : "تعديل"}</span>
              </button>
            </div>

            {isEditingAddress ? (
              <form onSubmit={handleSaveAddress} className="space-y-2.5">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">المدينة:</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs"
                  >
                    <option value="القاهرة">القاهرة</option>
                    <option value="الجيزة">الجيزة</option>
                    <option value="الإسكندرية">الإسكندرية</option>
                    <option value="المنصورة">المنصورة</option>
                    <option value="طنطا">طنطا</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">العنوان التفصيلي:</label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-blue-600 text-white font-bold text-xs rounded-2xl shadow-sm"
                >
                  حفظ العنوان
                </button>
              </form>
            ) : (
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl text-xs text-slate-700 dark:text-slate-300">
                <div className="font-bold text-slate-900 dark:text-white">{user.city || "القاهرة"}</div>
                <div className="text-slate-500 mt-0.5">{user.address || "لم يتم تحديد عنوان تفصيلي بعد"}</div>
              </div>
            )}
          </div>

          {/* Quick Settings & Theme */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 space-y-2 shadow-xs text-xs">
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="font-bold text-slate-800 dark:text-slate-200">الوضع الليلي (Dark Mode)</span>
              <button
                onClick={toggleTheme}
                className="p-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition"
              >
                {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center justify-between py-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">تطبيق الويب PWA</span>
              <span className="text-[10px] px-2.5 py-1 bg-blue-50 dark:bg-blue-950 text-blue-600 font-bold rounded-xl border border-blue-200 dark:border-blue-900">
                مثبت ومتاح دون اتصال ✓
              </span>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={logout}
            className="w-full py-3.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 active:scale-95 transition hover:bg-rose-100"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج من الحساب</span>
          </button>

        </div>
      )}

      {/* TAB 2: Favorites List */}
      {activeSubTab === "favorites" && (
        <div className="space-y-3">
          {favorites.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-2">
              <Heart className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-xs text-slate-500">لا توجد منتجات في المفضلة حالياً</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {favorites.map((prod) => (
                <div
                  key={prod.id}
                  onClick={() => onSelectProduct(prod)}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-3 flex items-center gap-3 cursor-pointer active:scale-98 transition shadow-xs"
                >
                  <img
                    src={prod.images && prod.images[0] ? prod.images[0] : ""}
                    alt=""
                    className="w-14 h-14 rounded-2xl object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{prod.name}</h4>
                    <div className="text-xs font-extrabold text-blue-600 mt-1">
                      {prod.price.toLocaleString("ar-EG")} ج.م
                    </div>
                  </div>
                  <ChevronLeft className="w-4 h-4 text-slate-400" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
