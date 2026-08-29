import React from "react";
import { Home, Bot, Package, User, Store, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  unreadOrdersCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onTabChange,
  unreadOrdersCount = 0
}) => {
  const { user } = useAuth();

  const getAccountLabel = () => {
    if (!user) return "حسابي";
    if (user.role === "admin") return "لوحة المدير";
    if (user.role === "seller") return "لوحة المتجر";
    return "حسابي";
  };

  const getAccountIcon = () => {
    if (user?.role === "admin") return ShieldCheck;
    if (user?.role === "seller") return Store;
    return User;
  };

  const AccountIcon = getAccountIcon();

  const tabs = [
    {
      id: "home",
      label: "الرئيسية",
      icon: Home,
    },
    {
      id: "ai_chat",
      label: "الشات الذكي",
      icon: Bot,
      isAi: true,
    },
    {
      id: "orders",
      label: user?.role === "seller" ? "الطلبات الواردة" : "طلباتي",
      icon: Package,
      badge: unreadOrdersCount,
    },
    {
      id: "profile",
      label: getAccountLabel(),
      icon: AccountIcon,
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-slate-200/80 dark:border-slate-800 pb-safe transition-colors">
      <div className="max-w-md mx-auto grid grid-cols-4 h-16 px-3 items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex flex-col items-center justify-center py-1 rounded-2xl transition-all duration-200 select-none ${
                isActive
                  ? "text-blue-600 dark:text-blue-400 font-bold"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              {/* Tab Icon with pill or animation */}
              <div
                className={`relative p-1 rounded-xl transition-transform ${
                  isActive ? "scale-110" : "scale-100"
                } ${
                  tab.isAi && !isActive
                    ? "text-blue-500"
                    : ""
                }`}
              >
                <Icon className={`w-5 h-5 ${tab.isAi && isActive ? "animate-pulse" : ""}`} />

                {/* Unread Orders Badge */}
                {Boolean(tab.badge && tab.badge > 0) && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center shadow-sm">
                    {tab.badge}
                  </span>
                )}

                {/* AI Sparkle Dot */}
                {tab.isAi && (
                  <span className="absolute -top-0.5 -left-0.5 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                )}
              </div>

              {/* Label */}
              <span className="text-[11px] leading-tight tracking-tight max-w-[80px] truncate">
                {tab.label}
              </span>

              {/* Active Indicator Pill */}
              {isActive && (
                <div className="absolute -bottom-1 w-6 h-1 rounded-full bg-blue-600 dark:bg-blue-400 shadow-sm" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
