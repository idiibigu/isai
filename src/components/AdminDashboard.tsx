import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Subscription, Store, Order, Product } from "../types";
import { 
  ShieldCheck, 
  CreditCard, 
  Store as StoreIcon, 
  Package, 
  Users, 
  TrendingUp, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Eye, 
  RefreshCw,
  Clock,
  ExternalLink,
  DollarSign
} from "lucide-react";

export const AdminDashboard: React.FC = () => {
  const { token } = useAuth();
  
  const [stats, setStats] = useState<any>(null);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [activeTab, setActiveTab] = useState<"subscriptions" | "stores" | "overview">("subscriptions");
  const [isLoading, setIsLoading] = useState(true);
  const [actionToast, setActionToast] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);

  const fetchAdminData = async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      // 1. Stats
      const statsRes = await fetch("/api/admin/stats", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const statsData = await statsRes.json();
      setStats(statsData);

      // 2. Subscriptions
      const subsRes = await fetch("/api/admin/subscriptions", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const subsData = await subsRes.json();
      if (subsData.subscriptions) setSubscriptions(subsData.subscriptions);

      // 3. Stores
      const storesRes = await fetch("/api/stores");
      const storesData = await storesRes.json();
      if (storesData.stores) setStores(storesData.stores);

    } catch (err) {
      console.error("Fetch admin error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [token]);

  const handleApproveSub = async (subId: string) => {
    try {
      const res = await fetch(`/api/admin/subscriptions/${subId}/approve`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setActionToast("✓ تم قبول إيصال التحويل وتفعيل باقة المتجر بنجاح");
        fetchAdminData();
        setTimeout(() => setActionToast(""), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRejectSub = async (subId: string) => {
    const reason = prompt("يرجى كتابة سبب رفض إيصال التحويل (مثال: الرقم المرجعي غير مطابق للمبلغ):");
    if (reason === null) return;
    try {
      const res = await fetch(`/api/admin/subscriptions/${subId}/reject`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ notes: reason })
      });
      if (res.ok) {
        setActionToast("تم رفض الإيصال وتحديث الحالة");
        fetchAdminData();
        setTimeout(() => setActionToast(""), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateStoreStatus = async (storeId: string, status: string) => {
    try {
      const res = await fetch(`/api/admin/stores/${storeId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        setActionToast(`تم تحديث حالة المتجر إلى (${status})`);
        fetchAdminData();
        setTimeout(() => setActionToast(""), 2500);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const pendingSubsCount = subscriptions.filter(s => s.status === "pending").length;

  return (
    <div className="pb-24 max-w-md mx-auto px-4 pt-3 space-y-4">
      
      {/* Admin Header */}
      <div className="bg-slate-900 rounded-3xl p-4.5 text-white shadow-xl border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-extrabold text-lg shadow-lg">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold">لوحة تحكم المدير العام</h2>
              <p className="text-xs text-purple-200">
                إدارة المنصة، مراجعة اشتراكات InstaPay وتوثيق المتاجر
              </p>
            </div>
          </div>

          <button
            onClick={fetchAdminData}
            className="p-2 rounded-xl bg-white/10 text-white active:scale-95 transition"
            title="تحديث البيانات"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Mini KPI stats */}
        {stats && (
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center">
            <div className="bg-white/5 rounded-2xl p-2 border border-white/5">
              <div className="text-[10px] text-purple-200">المبيعات</div>
              <div className="font-extrabold text-xs text-white">
                {(stats.totalSales || 0).toLocaleString("ar-EG")} ج.م
              </div>
            </div>
            <div className="bg-white/5 rounded-2xl p-2 border border-white/5">
              <div className="text-[10px] text-purple-200">الطلبات</div>
              <div className="font-extrabold text-xs text-white">{stats.ordersCount || 0}</div>
            </div>
            <div className="bg-white/5 rounded-2xl p-2 border border-white/5">
              <div className="text-[10px] text-purple-200">المتاجر</div>
              <div className="font-extrabold text-xs text-white">{stats.storesCount || 0}</div>
            </div>
          </div>
        )}
      </div>

      {/* Action Toast */}
      {actionToast && (
        <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab("subscriptions")}
          className={`py-2 text-xs font-bold rounded-xl transition relative flex items-center justify-center gap-1.5 ${
            activeTab === "subscriptions"
              ? "bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>إيصالات InstaPay</span>
          {pendingSubsCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
              {pendingSubsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("stores")}
          className={`py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
            activeTab === "stores"
              ? "bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <StoreIcon className="w-3.5 h-3.5" />
          <span>المتاجر المعتمدة ({stores.length})</span>
        </button>
      </div>

      {/* TAB 1: Subscriptions Review */}
      {activeTab === "subscriptions" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>طلبات ترقية الباقات والاشتراكات</span>
            </h3>
            <span className="text-[11px] text-slate-500">{subscriptions.length} طلب</span>
          </div>

          {subscriptions.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-2">
              <CreditCard className="w-10 h-10 mx-auto text-slate-400" />
              <p className="text-xs text-slate-500">لا توجد طلبات اشتراك معلقة حالياً</p>
            </div>
          ) : (
            <div className="space-y-3">
              {subscriptions.map((sub) => {
                const isPending = sub.status === "pending";
                const isApproved = sub.status === "approved";

                return (
                  <div
                    key={sub.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 space-y-3 shadow-xs"
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {sub.store_name}
                          </span>
                          <span className="text-[10px] text-slate-400">({sub.seller_name})</span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {new Date(sub.created_at).toLocaleDateString("ar-EG")}
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-2xl text-[10px] font-bold border ${
                          isPending
                            ? "bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200"
                            : isApproved
                            ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200"
                            : "bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200"
                        }`}
                      >
                        {isPending ? "قيد المراجعة" : isApproved ? "تم القبول والتفعيل" : "مرفوض"}
                      </span>
                    </div>

                    {/* Subscription Details */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">الباقة المطلوبة:</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {sub.plan === "basic" ? "الباقة الأساسية (20 منتج)" : sub.plan === "pro" ? "الباقة الاحترافية (50 منتج)" : `منتجات إضافية (+${sub.extra_count})`}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">المبلغ المحول:</span>
                        <span className="font-extrabold text-blue-600 dark:text-blue-400 font-mono">
                          {sub.amount} ج.م
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">الرقم المرجعي (InstaPay Ref):</span>
                        <span className="font-mono font-bold text-purple-600 select-all">
                          {sub.instapay_reference}
                        </span>
                      </div>

                      {sub.receipt_image && (
                        <div className="pt-1 flex items-center justify-between border-t border-slate-200 dark:border-slate-700">
                          <span className="text-slate-500">صورة الإيصال المرفق:</span>
                          <button
                            onClick={() => setSelectedReceipt(sub.receipt_image)}
                            className="text-[11px] text-blue-600 font-bold flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>معاينة الإيصال</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Action buttons if pending */}
                    {isPending && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          onClick={() => handleApproveSub(sub.id)}
                          className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>قبول وتفعيل الباقة</span>
                        </button>

                        <button
                          onClick={() => handleRejectSub(sub.id)}
                          className="py-2.5 px-3 bg-rose-50 dark:bg-rose-950 text-rose-600 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-rose-100 active:scale-95 transition"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>رفض الطلب</span>
                        </button>
                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          )}

        </div>
      )}

      {/* TAB 2: Stores Management */}
      {activeTab === "stores" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              المتاجر المسجلة في سوق AI
            </h3>
            <span className="text-[11px] text-slate-500">{stores.length} متجر</span>
          </div>

          <div className="space-y-3">
            {stores.map((st) => (
              <div
                key={st.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 space-y-3 shadow-xs"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={st.logo || "https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=100"}
                      alt=""
                      className="w-10 h-10 rounded-2xl object-cover border border-slate-200 dark:border-slate-800"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">{st.name}</h4>
                      <p className="text-[10px] text-slate-500">{st.category} • {st.city}</p>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold text-[10px]">
                    {st.plan === "free" ? "مجانية (5)" : st.plan === "basic" ? "أساسية (20)" : "احترافية (50)"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-2">
                  <div>
                    <span className="text-slate-400">الهاتف:</span> {st.phone}
                  </div>
                  <div>
                    <span className="text-slate-400">الحالة:</span>{" "}
                    <span className={`font-bold ${st.status === "approved" ? "text-emerald-600" : "text-rose-600"}`}>
                      {st.status === "approved" ? "معتمد نشط" : "معلق"}
                    </span>
                  </div>
                </div>

                {/* Control Actions */}
                <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                  {st.status === "approved" ? (
                    <button
                      onClick={() => handleUpdateStoreStatus(st.id, "suspended")}
                      className="px-3 py-1.5 text-[11px] font-bold text-rose-600 bg-rose-50 dark:bg-rose-950 rounded-xl hover:bg-rose-100 transition"
                    >
                      إيقاف مؤقت
                    </button>
                  ) : (
                    <button
                      onClick={() => handleUpdateStoreStatus(st.id, "approved")}
                      className="px-3 py-1.5 text-[11px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 rounded-xl hover:bg-emerald-100 transition"
                    >
                      تفعيل واعتماد
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: View Receipt Image */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="relative max-w-sm w-full bg-white dark:bg-slate-900 rounded-3xl overflow-hidden p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">معاينة إيصال التحويل</h4>
              <button onClick={() => setSelectedReceipt(null)} className="p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                ✕
              </button>
            </div>
            <img src={selectedReceipt} alt="Receipt" className="w-full rounded-2xl object-contain max-h-[70vh]" referrerPolicy="no-referrer" />
          </div>
        </div>
      )}

    </div>
  );
};
