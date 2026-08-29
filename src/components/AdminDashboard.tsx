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
  DollarSign,
  Settings as SettingsIcon,
  Bot,
  Key,
  Sliders,
  Save,
  Check,
  Zap,
  Trash2,
  Search,
  Lock,
  Database,
  Building2,
  Phone,
  MessageSquare,
  Sparkles,
  Layers,
  CheckCircle,
  HelpCircle
} from "lucide-react";

export const AdminDashboard: React.FC = () => {
  const { token, user: currentUser } = useAuth();
  
  const [stats, setStats] = useState<any>(null);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({
    openai_api_key: "",
    openai_model: "gpt-4o-mini",
    ai_provider: "openai",
    ai_system_prompt: "أنت المساعد الذكي والمستشار التجاري لمنصة 'سوق AI' في مصر. وظيفتك مساعدة المشترين في العثور على أفضل المنتجات والتواصل مع البائعين وإتمام الطلبات بسهولة.",
    instapay_ipa: "souqai@instapay",
    instapay_phone: "01012345678",
    instapay_name: "منصة سوق AI مصر",
    instapay_bank: "البنك الأهلي المصري (NBE)",
    plan_basic_price: "200",
    plan_basic_limit: "20",
    plan_pro_price: "500",
    plan_pro_limit: "50",
    plan_free_limit: "5",
    extra_product_price: "10",
    platform_name: "سوق AI",
    platform_tagline: "منصة التجارة الذكية بالذكاء الاصطناعي",
    support_phone: "01000000001",
    support_whatsapp: "201000000001",
    allow_seller_registration: "true",
    maintenance_mode: "false"
  });

  const [activeTab, setActiveTab] = useState<"overview" | "subscriptions" | "stores" | "users" | "settings">("overview");
  const [subFilter, setSubFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [userSearch, setUserSearch] = useState("");
  const [storeSearch, setStoreSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [actionToast, setActionToast] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);
  const [showApiKey, setShowApiKey] = useState(false);

  // AI Connection Test state
  const [isTestingAi, setIsTestingAi] = useState(false);
  const [aiTestResult, setAiTestResult] = useState<{ success?: boolean; message?: string; latency?: number; model?: string; provider?: string } | null>(null);

  const fetchAdminData = async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      // 1. Stats
      const statsRes = await fetch("/api/admin/stats", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }

      // 2. Subscriptions
      const subsRes = await fetch("/api/admin/subscriptions", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (subsRes.ok) {
        const subsData = await subsRes.json();
        if (subsData.subscriptions) setSubscriptions(subsData.subscriptions);
      }

      // 3. Stores
      const storesRes = await fetch("/api/admin/stores", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (storesRes.ok) {
        const storesData = await storesRes.json();
        if (storesData.stores) setStores(storesData.stores);
      } else {
        const publicStores = await fetch("/api/stores").then(r => r.json());
        if (publicStores.stores) setStores(publicStores.stores);
      }

      // 4. Users
      const usersRes = await fetch("/api/admin/users", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        if (usersData.users) setUsersList(usersData.users);
      }

      // 5. Settings
      const settingsRes = await fetch("/api/admin/settings", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        if (settingsData.settings) {
          setSettings((prev: any) => ({ ...prev, ...settingsData.settings }));
        }
      }

    } catch (err) {
      console.error("Fetch admin error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [token]);

  const showToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(""), 3500);
  };

  const handleApproveSub = async (subId: string) => {
    try {
      const res = await fetch(`/api/admin/subscriptions/${subId}/approve`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        showToast("✓ تم قبول إيصال التحويل وتفعيل باقة المتجر بنجاح");
        fetchAdminData();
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
        showToast("تم رفض الإيصال وتحديث الحالة");
        fetchAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateStoreStatus = async (storeId: string, status: string, plan?: string) => {
    try {
      const res = await fetch(`/api/admin/stores/${storeId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status, plan })
      });
      if (res.ok) {
        showToast(`تم تحديث حالة وبيانات المتجر بنجاح`);
        fetchAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleChangeUserRole = async (userId: string, newRole: string) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ role: newRole })
      });
      if (res.ok) {
        showToast(`تم تغيير صلاحية الحساب إلى (${newRole})`);
        fetchAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`هل أنت متأكد من حذف حساب "${userName}" نهائياً من المنصة؟`)) return;
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || "تم حذف الحساب بنجاح");
        fetchAdminData();
      } else {
        alert(data.error || "فشل حذف المستخدم");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(settings)
      });
      const data = await res.json();
      if (res.ok) {
        showToast("✓ تم حفظ وتحديث كافة إعدادات المنصة ومحرك الذكاء الاصطناعي بنجاح");
        if (data.settings) setSettings(data.settings);
      } else {
        alert(data.error || "فشل حفظ الإعدادات");
      }
    } catch (e) {
      console.error(e);
      alert("حدث خطأ أثناء حفظ الإعدادات");
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleTestAi = async () => {
    setIsTestingAi(true);
    setAiTestResult(null);
    try {
      const res = await fetch("/api/admin/ai/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          provider: settings.ai_provider,
          apiKey: settings.openai_api_key,
          model: settings.openai_model
        })
      });
      const data = await res.json();
      setAiTestResult(data);
    } catch (e: any) {
      setAiTestResult({ success: false, message: e.message || "فشل الاتصال بالخادم" });
    } finally {
      setIsTestingAi(false);
    }
  };

  const handleResetDb = async () => {
    if (!confirm("تحذير: سيتم إعادة تعيين قاعدة البيانات وتغذيتها بالبيانات النموذجية الافتراضية. هل تريد المتابعة؟")) return;
    try {
      const res = await fetch("/api/admin/db/reset", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        showToast("✓ تمت إعادة تعيين قاعدة البيانات بنجاح");
        fetchAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const pendingSubsCount = subscriptions.filter(s => s.status === "pending").length;
  const filteredSubs = subscriptions.filter(s => subFilter === "all" ? true : s.status === subFilter);
  const filteredUsers = usersList.filter(u => 
    !userSearch || 
    u.name?.toLowerCase().includes(userSearch.toLowerCase()) || 
    u.email?.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.phone?.includes(userSearch)
  );
  const filteredStores = stores.filter(st => 
    !storeSearch || 
    st.name?.toLowerCase().includes(storeSearch.toLowerCase()) || 
    st.phone?.includes(storeSearch) ||
    st.city?.toLowerCase().includes(storeSearch.toLowerCase())
  );

  return (
    <div className="pb-24 max-w-md mx-auto px-4 pt-3 space-y-4">
      
      {/* Bento Header: General Manager Dashboard */}
      <div className="bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 rounded-3xl p-4.5 text-white shadow-xl border border-purple-800/40 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-extrabold text-lg shadow-lg shadow-purple-600/30">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-extrabold">لوحة تحكم المدير العام</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30 font-mono">
                  Full Admin
                </span>
              </div>
              <p className="text-xs text-purple-200/90 font-medium">
                إدارة المنصة، إعدادات الذكاء الاصطناعي، ومراجعة الاشتراكات
              </p>
            </div>
          </div>

          <button
            onClick={fetchAdminData}
            className="p-2.5 rounded-2xl bg-white/10 text-white hover:bg-white/20 active:scale-95 transition"
            title="تحديث البيانات"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Bento KPI Quick Counters */}
        {stats && (
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center">
            <div className="bg-white/5 rounded-2xl p-2.5 border border-white/5">
              <div className="text-[10px] text-purple-200">إجمالي المبيعات</div>
              <div className="font-extrabold text-xs text-white">
                {(stats.totalSales || 0).toLocaleString("ar-EG")} ج.م
              </div>
            </div>
            <div className="bg-white/5 rounded-2xl p-2.5 border border-white/5">
              <div className="text-[10px] text-purple-200">دخل الاشتراكات</div>
              <div className="font-extrabold text-xs text-emerald-300">
                {(stats.subscriptionsIncome || 0).toLocaleString("ar-EG")} ج.م
              </div>
            </div>
            <div className="bg-white/5 rounded-2xl p-2.5 border border-white/5">
              <div className="text-[10px] text-purple-200">طلبات معلقة</div>
              <div className="font-extrabold text-xs text-amber-300">
                {pendingSubsCount} إيصالات
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action Toast */}
      {actionToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in shadow-sm">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* Bento Navigation Tabs (5 Tabs) */}
      <div className="grid grid-cols-5 gap-1 p-1 bg-slate-200/80 dark:bg-slate-800/80 rounded-2xl border border-slate-300/60 dark:border-slate-700/60 text-center">
        <button
          onClick={() => setActiveTab("overview")}
          className={`py-2 text-[11px] font-bold rounded-xl transition flex flex-col items-center gap-1 ${
            activeTab === "overview"
              ? "bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>الرئيسية</span>
        </button>

        <button
          onClick={() => setActiveTab("subscriptions")}
          className={`py-2 text-[11px] font-bold rounded-xl transition flex flex-col items-center gap-1 relative ${
            activeTab === "subscriptions"
              ? "bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <div className="relative">
            <CreditCard className="w-3.5 h-3.5" />
            {pendingSubsCount > 0 && (
              <span className="absolute -top-1.5 -right-2 w-3.5 h-3.5 rounded-full bg-rose-500 text-white text-[8px] font-bold flex items-center justify-center">
                {pendingSubsCount}
              </span>
            )}
          </div>
          <span>InstaPay</span>
        </button>

        <button
          onClick={() => setActiveTab("stores")}
          className={`py-2 text-[11px] font-bold rounded-xl transition flex flex-col items-center gap-1 ${
            activeTab === "stores"
              ? "bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <StoreIcon className="w-3.5 h-3.5" />
          <span>المتاجر</span>
        </button>

        <button
          onClick={() => setActiveTab("users")}
          className={`py-2 text-[11px] font-bold rounded-xl transition flex flex-col items-center gap-1 ${
            activeTab === "users"
              ? "bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>المستخدمين</span>
        </button>

        <button
          onClick={() => setActiveTab("settings")}
          className={`py-2 text-[11px] font-bold rounded-xl transition flex flex-col items-center gap-1 ${
            activeTab === "settings"
              ? "bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <SettingsIcon className="w-3.5 h-3.5" />
          <span>الإعدادات</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: OVERVIEW & FINANCIAL METRICS (BENTO GRID) */}
      {/* ======================================================== */}
      {activeTab === "overview" && (
        <div className="space-y-3">
          
          <div className="grid grid-cols-2 gap-2.5">
            {/* Bento Card 1: Subscriptions Income */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500">دخل الاشتراكات</span>
                <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950 text-purple-600">
                  <CreditCard className="w-4 h-4" />
                </div>
              </div>
              <div className="text-base font-extrabold text-slate-900 dark:text-white">
                {(stats?.subscriptionsIncome || 0).toLocaleString("ar-EG")} <span className="text-[10px] text-slate-500 font-normal">ج.م</span>
              </div>
              <p className="text-[10px] text-slate-400">من باقات التجار عبر InstaPay</p>
            </div>

            {/* Bento Card 2: Orders Total Value */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500">مبيعات المنصة</span>
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="text-base font-extrabold text-blue-600 dark:text-blue-400">
                {(stats?.totalSales || 0).toLocaleString("ar-EG")} <span className="text-[10px] text-slate-500 font-normal">ج.م</span>
              </div>
              <p className="text-[10px] text-slate-400">إجمالي طلبات الشراء الناجحة</p>
            </div>

            {/* Bento Card 3: Stores Count */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500">المتاجر المسجلة</span>
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600">
                  <StoreIcon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-base font-extrabold text-slate-900 dark:text-white">
                {stats?.storesCount || 0} <span className="text-[10px] text-slate-500 font-normal">متجر</span>
              </div>
              <p className="text-[10px] text-slate-400">{stores.filter(s => s.status === "approved").length} متجر معتمد نشط</p>
            </div>

            {/* Bento Card 4: Users Count */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500">المستخدمين</span>
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="text-base font-extrabold text-slate-900 dark:text-white">
                {stats?.usersCount || 0} <span className="text-[10px] text-slate-500 font-normal">مستخدم</span>
              </div>
              <p className="text-[10px] text-slate-400">مشترين وبائعين وإداريين</p>
            </div>
          </div>

          {/* AI Status Bento Banner */}
          <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-3xl p-4 space-y-2.5 shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-blue-300" />
                <span className="text-xs font-extrabold">حالة محرك الذكاء الاصطناعي</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-bold">
                {settings.ai_provider === "openai" ? "OpenAI GPT Active" : settings.ai_provider === "gemini" ? "Gemini Active" : "Hybrid Mode"}
              </span>
            </div>
            <p className="text-xs text-blue-100/90 leading-relaxed">
              الموديل الحالي: <span className="font-mono font-bold text-amber-300">{settings.openai_model || "gpt-4o-mini"}</span>. يقوم الشات بالرد ومطابقة طلبات المشترين تلقائياً مع منتجات التجار.
            </p>
            <button
              onClick={() => setActiveTab("settings")}
              className="w-full py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>تعديل مفتاح OpenAI والإعدادات</span>
            </button>
          </div>

          {/* Quick Pending Subscriptions Banner */}
          {pendingSubsCount > 0 && (
            <div 
              onClick={() => setActiveTab("subscriptions")}
              className="p-3.5 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-3xl flex items-center justify-between cursor-pointer active:scale-98 transition shadow-xs"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                <div>
                  <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
                    يوجد {pendingSubsCount} إيصالات تحويل InstaPay معلقة
                  </div>
                  <div className="text-[10px] text-amber-700 dark:text-amber-400">انقر هنا لمراجعتها واعتمادها فوراً</div>
                </div>
              </div>
              <span className="text-xs font-bold text-amber-800 dark:text-amber-300">مراجعة ←</span>
            </div>
          )}

        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: SUBSCRIPTIONS & INSTAPAY RECEIPT APPROVALS */}
      {/* ======================================================== */}
      {activeTab === "subscriptions" && (
        <div className="space-y-3">
          
          {/* Subscriptions Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <button
              onClick={() => setSubFilter("pending")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 whitespace-nowrap ${
                subFilter === "pending"
                  ? "bg-amber-500 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              <span>معلقة ({subscriptions.filter(s => s.status === "pending").length})</span>
            </button>

            <button
              onClick={() => setSubFilter("approved")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 whitespace-nowrap ${
                subFilter === "approved"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              <span>معتمدة ({subscriptions.filter(s => s.status === "approved").length})</span>
            </button>

            <button
              onClick={() => setSubFilter("rejected")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 whitespace-nowrap ${
                subFilter === "rejected"
                  ? "bg-rose-600 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              <span>مرفوضة ({subscriptions.filter(s => s.status === "rejected").length})</span>
            </button>

            <button
              onClick={() => setSubFilter("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                subFilter === "all"
                  ? "bg-purple-600 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              الكل ({subscriptions.length})
            </button>
          </div>

          {filteredSubs.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-2">
              <CreditCard className="w-10 h-10 mx-auto text-slate-400" />
              <p className="text-xs text-slate-500 font-medium">لا توجد طلبات اشتراك في هذا القسم</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSubs.map((sub) => {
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
                          <span className="text-[10px] text-slate-400 font-mono">({sub.seller_phone})</span>
                        </div>
                        <div className="text-[10px] text-slate-500">
                          التاجر: {sub.seller_name} • {new Date(sub.created_at).toLocaleDateString("ar-EG")}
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

                    {/* Details Box */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">الباقة:</span>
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
                        <span className="text-slate-500">رقم معاملة InstaPay:</span>
                        <span className="font-mono font-bold text-purple-600 select-all">
                          {sub.instapay_reference}
                        </span>
                      </div>

                      {sub.notes && (
                        <div className="pt-1 text-[11px] text-slate-500 border-t border-slate-200 dark:border-slate-700">
                          ملاحظات الإدارة: <span className="text-slate-700 dark:text-slate-300">{sub.notes}</span>
                        </div>
                      )}

                      {sub.receipt_image && (
                        <div className="pt-1.5 flex items-center justify-between border-t border-slate-200 dark:border-slate-700">
                          <span className="text-slate-500">صورة إيصال التحويل:</span>
                          <button
                            onClick={() => setSelectedReceipt(sub.receipt_image)}
                            className="text-[11px] text-blue-600 dark:text-blue-400 font-bold flex items-center gap-1 hover:underline"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>معاينة الإيصال مكبراً</span>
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
                          <span>رفض الإيصال</span>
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

      {/* ======================================================== */}
      {/* TAB 3: STORES MANAGEMENT & MODERATION */}
      {/* ======================================================== */}
      {activeTab === "stores" && (
        <div className="space-y-3">
          
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 absolute right-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="البحث عن متجر بالاسم أو المدينة أو الهاتف..."
              value={storeSearch}
              onChange={(e) => setStoreSearch(e.target.value)}
              className="w-full pl-3 pr-10 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/30"
            />
          </div>

          <div className="space-y-3">
            {filteredStores.map((st) => (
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

                  <span className={`px-2.5 py-1 rounded-xl font-bold text-[10px] ${
                    st.plan === "pro" 
                      ? "bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300"
                      : st.plan === "basic"
                      ? "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  }`}>
                    {st.plan === "free" ? "باقة مجانية" : st.plan === "basic" ? "باقة أساسية" : "باقة احترافية"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-2">
                  <div>
                    <span className="text-slate-400">الهاتف:</span> <span className="font-mono">{st.phone}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">الحالة:</span>{" "}
                    <span className={`font-bold ${st.status === "approved" ? "text-emerald-600" : "text-rose-600"}`}>
                      {st.status === "approved" ? "معتمد نشط" : "معلق / موقوف"}
                    </span>
                  </div>
                </div>

                {/* Direct Store Plan & Status Controls */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400">ترقية:</span>
                    <select
                      value={st.plan}
                      onChange={(e) => handleUpdateStoreStatus(st.id, st.status, e.target.value)}
                      className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[11px]"
                    >
                      <option value="free">مجانية (5)</option>
                      <option value="basic">أساسية (20)</option>
                      <option value="pro">احترافية (50)</option>
                    </select>
                  </div>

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

      {/* ======================================================== */}
      {/* TAB 4: USERS & ROLES MANAGEMENT */}
      {/* ======================================================== */}
      {activeTab === "users" && (
        <div className="space-y-3">
          
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 absolute right-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="البحث بالاسم، البريد أو رقم الهاتف..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              className="w-full pl-3 pr-10 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/30"
            />
          </div>

          <div className="space-y-2.5">
            {filteredUsers.map((u) => (
              <div
                key={u.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-3.5 space-y-2.5 shadow-xs"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{u.name}</span>
                      {u.role === "admin" && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                          مدير
                        </span>
                      )}
                      {u.role === "seller" && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                          بائع
                        </span>
                      )}
                      {u.role === "buyer" && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                          مشتري
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5" dir="ltr">{u.email}</div>
                    {u.phone && <div className="text-[10px] text-slate-400 font-mono" dir="ltr">{u.phone}</div>}
                  </div>

                  {u.id !== currentUser?.id && (
                    <button
                      onClick={() => handleDeleteUser(u.id, u.name)}
                      className="p-1.5 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600 hover:bg-rose-100 transition"
                      title="حذف المستخدم"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Role Switcher */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                  <span className="text-slate-500">تغيير الصلاحية:</span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleChangeUserRole(u.id, "buyer")}
                      className={`px-2 py-1 rounded-lg font-bold ${u.role === "buyer" ? "bg-blue-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600"}`}
                    >
                      مشتري
                    </button>
                    <button
                      onClick={() => handleChangeUserRole(u.id, "seller")}
                      className={`px-2 py-1 rounded-lg font-bold ${u.role === "seller" ? "bg-emerald-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600"}`}
                    >
                      بائع
                    </button>
                    <button
                      onClick={() => handleChangeUserRole(u.id, "admin")}
                      className={`px-2 py-1 rounded-lg font-bold ${u.role === "admin" ? "bg-purple-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600"}`}
                    >
                      مدير
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 5: COMPREHENSIVE PLATFORM & AI SETTINGS */}
      {/* ======================================================== */}
      {activeTab === "settings" && (
        <form onSubmit={handleSaveSettings} className="space-y-4">
          
          {/* SECTION 1: AI ENGINE & OPENAI API KEY */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4.5 space-y-3.5 shadow-xs">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <Bot className="w-5 h-5 text-purple-600" />
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  محرك الذكاء الاصطناعي (OpenAI API)
                </h3>
                <p className="text-[10px] text-slate-500">
                  تحكم في مزود الـ AI، مفتاح الـ API والموديل المستخدم في شات التجارة
                </p>
              </div>
            </div>

            {/* AI Provider selector */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                مزود الذكاء الاصطناعي الافتراضي:
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, ai_provider: "openai" })}
                  className={`py-2 px-2 rounded-2xl text-xs font-bold border transition ${
                    settings.ai_provider === "openai"
                      ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  OpenAI (موصى به)
                </button>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, ai_provider: "gemini" })}
                  className={`py-2 px-2 rounded-2xl text-xs font-bold border transition ${
                    settings.ai_provider === "gemini"
                      ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  Google Gemini
                </button>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, ai_provider: "hybrid" })}
                  className={`py-2 px-2 rounded-2xl text-xs font-bold border transition ${
                    settings.ai_provider === "hybrid"
                      ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                      : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  Hybrid (ذكي)
                </button>
              </div>
            </div>

            {/* OpenAI API Key Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Key className="w-3.5 h-3.5 text-purple-600" />
                  <span>مفتاح OpenAI API Key:</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="text-[10px] text-purple-600 font-bold"
                >
                  {showApiKey ? "إخفاء" : "إظهار"}
                </button>
              </div>
              <input
                type={showApiKey ? "text" : "password"}
                placeholder="sk-proj-..."
                value={settings.openai_api_key}
                onChange={(e) => setSettings({ ...settings, openai_api_key: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono text-left focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                dir="ltr"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                يمكن إدخال المفتاح هنا أو ضبطه في متغير البيئة <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">OPENAI_API_KEY</code>.
              </p>
            </div>

            {/* OpenAI Model selector */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                موديل OpenAI المفضل:
              </label>
              <select
                value={settings.openai_model}
                onChange={(e) => setSettings({ ...settings, openai_model: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono"
              >
                <option value="gpt-4o-mini">gpt-4o-mini (سريع، اقتصادي، ذكي جداً)</option>
                <option value="gpt-4o">gpt-4o (الرائد والأعلى دقة)</option>
                <option value="gpt-3.5-turbo">gpt-3.5-turbo (التقليدي)</option>
              </select>
            </div>

            {/* Test Connection Button */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleTestAi}
                disabled={isTestingAi}
                className="w-full py-2.5 bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 hover:bg-purple-100 transition active:scale-98 disabled:opacity-50"
              >
                <Zap className={`w-4 h-4 ${isTestingAi ? "animate-bounce text-amber-500" : "text-purple-600"}`} />
                <span>{isTestingAi ? "جاري اختبار الاتصال بالموديل..." : "⚡ اختبار اتصال الذكاء الاصطناعي الآن"}</span>
              </button>

              {aiTestResult && (
                <div className={`mt-2.5 p-3 rounded-2xl text-xs border ${
                  aiTestResult.success 
                    ? "bg-emerald-50 dark:bg-emerald-950/70 border-emerald-300 text-emerald-800 dark:text-emerald-200"
                    : "bg-rose-50 dark:bg-rose-950/70 border-rose-300 text-rose-800 dark:text-rose-200"
                }`}>
                  <div className="font-bold flex items-center gap-1.5">
                    {aiTestResult.success ? <CheckCircle className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-rose-600" />}
                    <span>{aiTestResult.success ? "الاتصال ناجح تماماً ✓" : "فشل الاتصال"}</span>
                    {aiTestResult.latency && <span className="font-mono text-[10px] text-slate-500">({aiTestResult.latency}ms)</span>}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed">{aiTestResult.message}</p>
                </div>
              )}
            </div>

            {/* System Prompt Customization */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                توجيهات النظام للذكاء الاصطناعي (System Prompt):
              </label>
              <textarea
                rows={3}
                value={settings.ai_system_prompt}
                onChange={(e) => setSettings({ ...settings, ai_system_prompt: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs leading-relaxed"
              />
            </div>

          </div>

          {/* SECTION 2: INSTAPAY ACCOUNT SETTINGS */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4.5 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <CreditCard className="w-5 h-5 text-blue-600" />
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  إعدادات حساب واستقبال تحويلات InstaPay
                </h3>
                <p className="text-[10px] text-slate-500">
                  البيانات التي تظهر للتجار عند سداد اشتراكات الباقات
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">عنوان الـ IPA (InstaPay):</label>
                <input
                  type="text"
                  value={settings.instapay_ipa}
                  onChange={(e) => setSettings({ ...settings, instapay_ipa: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono text-left"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 mb-1">رقم الهاتف المرتبط:</label>
                <input
                  type="text"
                  value={settings.instapay_phone}
                  onChange={(e) => setSettings({ ...settings, instapay_phone: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono text-left"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 mb-1">اسم صاحب الحساب:</label>
                <input
                  type="text"
                  value={settings.instapay_name}
                  onChange={(e) => setSettings({ ...settings, instapay_name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 mb-1">اسم البنك:</label>
                <input
                  type="text"
                  value={settings.instapay_bank}
                  onChange={(e) => setSettings({ ...settings, instapay_bank: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs"
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: SUBSCRIPTION PLANS & QUOTAS PRICING */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4.5 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <Layers className="w-5 h-5 text-emerald-600" />
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  أسعار الباقات وحدود المنتجات
                </h3>
                <p className="text-[10px] text-slate-500">تخصيص أسعار الاشتراك الشهري وحد المنتجات المسموح به</p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">حد الباقة المجانية (منتجات):</label>
                  <input
                    type="number"
                    value={settings.plan_free_limit}
                    onChange={(e) => setSettings({ ...settings, plan_free_limit: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">سعر المنتج الإضافي (ج.م):</label>
                  <input
                    type="number"
                    value={settings.extra_product_price}
                    onChange={(e) => setSettings({ ...settings, extra_product_price: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">سعر الباقة الأساسية (ج.م):</label>
                  <input
                    type="number"
                    value={settings.plan_basic_price}
                    onChange={(e) => setSettings({ ...settings, plan_basic_price: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">حد منتجات الباقة الأساسية:</label>
                  <input
                    type="number"
                    value={settings.plan_basic_limit}
                    onChange={(e) => setSettings({ ...settings, plan_basic_limit: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">سعر الباقة الاحترافية (ج.م):</label>
                  <input
                    type="number"
                    value={settings.plan_pro_price}
                    onChange={(e) => setSettings({ ...settings, plan_pro_price: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">حد منتجات الباقة الاحترافية:</label>
                  <input
                    type="number"
                    value={settings.plan_pro_limit}
                    onChange={(e) => setSettings({ ...settings, plan_pro_limit: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 4: PLATFORM INFO & CONTACT */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4.5 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <Building2 className="w-5 h-5 text-amber-600" />
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  معلومات وهوية المنصة والدعم الفني
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">اسم المنصة:</label>
                <input
                  type="text"
                  value={settings.platform_name}
                  onChange={(e) => setSettings({ ...settings, platform_name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 mb-1">هاتف الدعم الفني:</label>
                <input
                  type="text"
                  value={settings.support_phone}
                  onChange={(e) => setSettings({ ...settings, support_phone: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono text-left"
                  dir="ltr"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-[10px] text-slate-500 mb-1">واتساب الدعم (مع كود الدولة):</label>
                <input
                  type="text"
                  value={settings.support_whatsapp}
                  onChange={(e) => setSettings({ ...settings, support_whatsapp: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono text-left"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* SAVE ALL SETTINGS SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={isSavingSettings}
            className="w-full py-3.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-700 text-white rounded-2xl font-bold text-xs shadow-lg shadow-purple-500/20 active:scale-98 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSavingSettings ? "جاري حفظ التعديلات..." : "حفظ كافة إعدادات المنصة والذكاء الاصطناعي"}</span>
          </button>

          {/* SECTION 5: SYSTEM MAINTENANCE TOOLS */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={handleResetDb}
              className="w-full py-2.5 px-3 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-rose-100 transition active:scale-98"
            >
              <Database className="w-4 h-4" />
              <span>إعادة تعيين وتغذية قاعدة البيانات (Reset DB)</span>
            </button>
          </div>

        </form>
      )}

      {/* MODAL: PREVIEW INSTAPAY RECEIPT IMAGE */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="relative max-w-sm w-full bg-white dark:bg-slate-900 rounded-3xl overflow-hidden p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">معاينة إيصال التحويل المرفق</h4>
              <button 
                onClick={() => setSelectedReceipt(null)} 
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold"
              >
                ✕
              </button>
            </div>
            <img 
              src={selectedReceipt} 
              alt="Receipt" 
              className="w-full rounded-2xl object-contain max-h-[70vh] border border-slate-200 dark:border-slate-800" 
              referrerPolicy="no-referrer" 
            />
          </div>
        </div>
      )}

    </div>
  );
};
