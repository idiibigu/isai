import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useTheme } from "../context/ThemeContext";
import { 
  Sparkles, 
  ShoppingBag, 
  Moon, 
  Sun, 
  User as UserIcon, 
  Store, 
  ShieldCheck, 
  ChevronDown, 
  LogOut,
  UserCheck
} from "lucide-react";

interface NavbarProps {
  onOpenCart: () => void;
  onOpenAuth: () => void;
  onNavigateTab: (tab: string) => void;
  activeTab: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenCart,
  onOpenAuth,
  onNavigateTab,
  activeTab
}) => {
  const { user, logout, quickSwitch } = useAuth();
  const { totalCount } = useCart();
  const { isDark, toggleTheme } = useTheme();
  const [showRoleMenu, setShowRoleMenu] = useState(false);

  const getRoleLabel = () => {
    if (!user) return "زائر";
    if (user.role === "admin") return "المدير العام";
    if (user.role === "seller") return user.store?.name ? `بائع: ${user.store.name.split(" ")[0]}` : "بائع معتمد";
    return "مشتري";
  };

  const getRoleBadgeColor = () => {
    if (!user) return "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300";
    if (user.role === "admin") return "bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-800";
    if (user.role === "seller") return "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
    return "bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800";
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
        
        {/* Brand Logo & Name */}
        <div 
          onClick={() => onNavigateTab("home")}
          className="flex items-center gap-2.5 cursor-pointer active:scale-95 transition-transform"
        >
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-extrabold text-lg tracking-tight text-slate-900 dark:text-white leading-none">
                سوق <span className="text-blue-600 dark:text-blue-400">AI</span>
              </h1>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                Bento
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              التجارة الذكية بالذكاء الاصطناعي
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          
          {/* User Account / Login Button */}
          {!user ? (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm active:scale-95 transition-all"
              title="تسجيل الدخول"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>دخول</span>
            </button>
          ) : (
            <div className="relative">
              <button
                onClick={() => setShowRoleMenu(!showRoleMenu)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl text-xs font-bold border transition-all active:scale-95 ${getRoleBadgeColor()}`}
                title="خيارات الحساب"
              >
                {user.role === "admin" && <ShieldCheck className="w-3.5 h-3.5" />}
                {user.role === "seller" && <Store className="w-3.5 h-3.5" />}
                {user.role === "buyer" && <UserCheck className="w-3.5 h-3.5" />}
                <span className="max-w-[85px] truncate">{getRoleLabel()}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {/* User Account Dropdown Menu */}
              {showRoleMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowRoleMenu(false)} 
                  />
                  <div className="absolute left-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150 text-right">
                    <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{user.name}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                    </div>
                    
                    <div className="space-y-1 pt-1.5">
                      <button
                        onClick={() => { onNavigateTab("profile"); setShowRoleMenu(false); }}
                        className="w-full text-right px-3 py-2 rounded-2xl text-xs flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-700 dark:text-slate-300 font-medium"
                      >
                        <div className="flex items-center gap-2">
                          {user.role === "admin" ? <ShieldCheck className="w-3.5 h-3.5 text-purple-600" /> : user.role === "seller" ? <Store className="w-3.5 h-3.5 text-emerald-600" /> : <UserIcon className="w-3.5 h-3.5 text-blue-600" />}
                          <span>{user.role === "admin" ? "لوحة تحكم المنصة" : user.role === "seller" ? "لوحة تحكم المتجر" : "الملف الشخصي"}</span>
                        </div>
                      </button>

                      {user.role === "buyer" && (
                        <button
                          onClick={() => { onNavigateTab("orders"); setShowRoleMenu(false); }}
                          className="w-full text-right px-3 py-2 rounded-2xl text-xs flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-700 dark:text-slate-300 font-medium"
                        >
                          <div className="flex items-center gap-2">
                            <ShoppingBag className="w-3.5 h-3.5 text-blue-500" />
                            <span>طلباتي ومشترياتي</span>
                          </div>
                        </button>
                      )}
                    </div>

                    <div className="pt-1.5 mt-1.5 border-t border-slate-100 dark:border-slate-800">
                      <button
                        onClick={() => { logout(); setShowRoleMenu(false); }}
                        className="w-full text-right px-3 py-2 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-2xl font-medium transition"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>تسجيل الخروج</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="w-9 h-9 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center border border-slate-200/60 dark:border-slate-700/60 active:scale-95 transition"
            title={isDark ? "تفعيل الوضع الفاتح" : "تفعيل الوضع الداكن"}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Shopping Cart Button */}
          <button
            onClick={onOpenCart}
            className="relative w-9 h-9 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center justify-center active:scale-95 transition"
            title="سلة التسوق"
          >
            <ShoppingBag className="w-4 h-4" />
            {totalCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-bounce shadow-sm">
                {totalCount}
              </span>
            )}
          </button>

        </div>
      </div>
    </header>
  );
};
