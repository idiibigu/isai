import React, { useState, useEffect } from "react";
import { Order, OrderStatus } from "../types";
import { useAuth } from "../context/AuthContext";
import { 
  Package, 
  Clock, 
  CheckCircle2, 
  Truck, 
  XCircle, 
  ChevronLeft, 
  MapPin, 
  Phone, 
  MessageCircle, 
  ShoppingBag,
  ExternalLink,
  RefreshCw,
  Zap,
  Filter
} from "lucide-react";

interface OrdersViewProps {
  onSelectOrder: (order: Order) => void;
  onNavigateHome: () => void;
}

export const OrdersView: React.FC<OrdersViewProps> = ({ onSelectOrder, onNavigateHome }) => {
  const { user, token } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState<string>("all");

  const isSeller = user?.role === "seller";

  const fetchOrders = async () => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const url = isSeller ? "/api/orders/store" : "/api/orders/my";
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.orders) {
        setOrders(data.orders);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [token, isSeller]);

  const handleUpdateStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (data.order) {
        setOrders(prev => prev.map(o => o.id === orderId ? data.order : o));
      }
    } catch (err) {
      console.error("Update status error:", err);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (selectedFilter === "all") return true;
    return o.status === selectedFilter;
  });

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "new":
        return { label: "قيد المراجعة", bg: "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800", icon: Clock };
      case "confirmed":
        return { label: "تم التأكيد", bg: "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800", icon: CheckCircle2 };
      case "preparing":
        return { label: "جاري التجهيز", bg: "bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-800", icon: Package };
      case "shipped":
        return { label: "تم الشحن", bg: "bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800", icon: Truck };
      case "delivered":
        return { label: "تم التسليم", bg: "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800", icon: CheckCircle2 };
      case "cancelled":
        return { label: "ملغي", bg: "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800", icon: XCircle };
      default:
        return { label: status, bg: "bg-slate-100 text-slate-700", icon: Clock };
    }
  };

  return (
    <div className="pb-24 max-w-md mx-auto px-4 pt-3 space-y-4">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            {isSeller ? "سجل طلبات المتجر الواردة" : "طلباتي المشتراة"}
          </h2>
          <p className="text-xs text-slate-500">
            {isSeller ? "إدارة ومتابعة طلبات الزبائن وتحديث مراحل الشحن" : "تتبع مراحل الشحن وتفاصيل إيصالات الشراء"}
          </p>
        </div>

        <button
          onClick={fetchOrders}
          className="p-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 active:scale-90 transition"
          title="تحديث القائمة"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Filter Status Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
        {[
          { id: "all", label: "الكل" },
          { id: "new", label: "جديد" },
          { id: "confirmed", label: "مؤكد" },
          { id: "preparing", label: "تجهيز" },
          { id: "shipped", label: "مشحون" },
          { id: "delivered", label: "مكتمل" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSelectedFilter(tab.id)}
            className={`px-3 py-1.5 rounded-2xl text-xs font-bold whitespace-nowrap transition active:scale-95 ${
              selectedFilter === tab.id
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="p-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3 animate-pulse">
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
              <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
              <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
            </div>
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="w-14 h-14 mx-auto rounded-3xl bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
            <Package className="w-7 h-7" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              لا توجد طلبات في هذه الحالة حالياً
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              {isSeller ? "ستظهر هنا أي طلبات جديدة يقوم المشترون بطلبها من متجرك." : "لم تقم بإنشاء طلبات بعد. ابدأ بالتسوق الآن!"}
            </p>
          </div>
          {!isSeller && (
            <button
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 text-white rounded-2xl text-xs font-bold shadow-md active:scale-95 transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>تصفح المنتجات</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const badge = getStatusBadge(order.status);
            const BadgeIcon = badge.icon;

            return (
              <div
                key={order.id}
                onClick={() => onSelectOrder(order)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 cursor-pointer hover:border-blue-500/50 transition shadow-xs space-y-3 active:scale-[0.99]"
              >
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                      #{order.id}
                    </span>
                    <span className="text-[10px] text-slate-600 dark:text-slate-300">
                      {new Date(order.created_at).toLocaleDateString("ar-EG")}
                    </span>
                  </div>

                  <div className={`px-2.5 py-1 rounded-2xl text-[11px] font-bold border flex items-center gap-1 ${badge.bg}`}>
                    <BadgeIcon className="w-3 h-3" />
                    <span>{badge.label}</span>
                  </div>
                </div>

                {/* Items preview */}
                <div className="space-y-1.5">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 max-w-[70%]">
                        <span className="text-blue-600 font-bold">{item.quantity}×</span>
                        <span className="text-slate-800 dark:text-slate-200 truncate">{item.product_name}</span>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {(item.price * item.quantity).toLocaleString("ar-EG")} ج.م
                      </span>
                    </div>
                  ))}
                </div>

                {/* Buyer / Seller details */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1 text-slate-500">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" />
                    <span className="truncate max-w-[170px]">{order.buyer_city} - {order.buyer_name}</span>
                  </div>

                  <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {order.total_amount.toLocaleString("ar-EG")} <span className="text-[10px] text-slate-500">ج.م</span>
                  </div>
                </div>

                {/* Seller Management Control Bar if user is seller */}
                {isSeller && (
                  <div 
                    onClick={(e) => e.stopPropagation()}
                    className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">تحديث الحالة:</span>
                    <select
                      value={order.status}
                      onChange={(e) => handleUpdateStatus(order.id, e.target.value as OrderStatus)}
                      className="text-[11px] font-bold px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
                    >
                      <option value="new">جديد (قيد المراجعة)</option>
                      <option value="confirmed">تأكيد الطلب</option>
                      <option value="preparing">جاري التجهيز</option>
                      <option value="shipped">تم الشحن مع المندوب</option>
                      <option value="delivered">تم التسليم بنجاح</option>
                      <option value="cancelled">إلغاء الطلب</option>
                    </select>
                  </div>
                )}

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
