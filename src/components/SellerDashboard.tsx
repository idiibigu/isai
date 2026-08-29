import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Product, Store, StorePlan, PlanInfo, Subscription } from "../types";
import { 
  Store as StoreIcon, 
  Plus, 
  Package, 
  Sparkles, 
  CreditCard, 
  AlertTriangle, 
  CheckCircle2, 
  Edit3, 
  Trash2, 
  Eye, 
  EyeOff, 
  Upload, 
  FileText, 
  Phone, 
  MessageCircle, 
  TrendingUp, 
  Layers, 
  ShieldCheck, 
  X,
  Clock
} from "lucide-react";

export const SellerDashboard: React.FC = () => {
  const { user, token, refreshUser } = useAuth();
  
  const [store, setStore] = useState<Store | null>(user?.store || null);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"products" | "subscription" | "store_settings">("products");

  // Add/Edit Product Modal State
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodName, setProdName] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodStock, setProdStock] = useState("10");
  const [prodCategory, setProdCategory] = useState("إلكترونيات وهواتف");
  const [prodCity, setProdCity] = useState("القاهرة");
  const [prodTags, setProdTags] = useState("");
  const [prodImageUrl, setProdImageUrl] = useState("");
  const [isSavingProd, setIsSavingProd] = useState(false);
  const [prodError, setProdError] = useState("");

  // Subscription / InstaPay State
  const [selectedPlan, setSelectedPlan] = useState<StorePlan | "extra">("basic");
  const [extraProductsCount, setExtraProductsCount] = useState(1);
  const [instapayRef, setInstapayRef] = useState("");
  const [receiptImage, setReceiptImage] = useState("");
  const [isSubmittingSub, setIsSubmittingSub] = useState(false);
  const [subToast, setSubToast] = useState("");
  const [subError, setSubError] = useState("");

  // Plans, InstaPay account info & pending receipt fetched from server (admin-configurable)
  const [plans, setPlans] = useState<PlanInfo[]>([]);
  const [extraProductPrice, setExtraProductPrice] = useState(10);
  const [instapayAccount, setInstapayAccount] = useState({ ipa: "souqai@instapay", phone: "01012345678", name: "منصة سوق AI مصر", bank: "" });
  const [pendingReceipt, setPendingReceipt] = useState<Subscription | null>(null);

  const fetchSubscriptionInfo = async () => {
    try {
      const plansRes = await fetch("/api/subscriptions/plans");
      const plansData = await plansRes.json();
      if (plansData.plans) setPlans(plansData.plans);
      if (plansData.extraProductPrice) setExtraProductPrice(plansData.extraProductPrice);
      if (plansData.instapayAccount) setInstapayAccount(plansData.instapayAccount);

      if (token) {
        const myRes = await fetch("/api/subscriptions/my", {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (myRes.ok) {
          const myData = await myRes.json();
          setPendingReceipt(myData.pendingReceipt || null);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchSubscriptionInfo();
  }, [token]);

  const getPlanInfo = (planId: StorePlan) => plans.find(p => p.id === planId);

  // Store Settings State
  const [storeName, setStoreName] = useState(store?.name || "");
  const [storeDesc, setStoreDesc] = useState(store?.description || "");
  const [storeCategory, setStoreCategory] = useState(store?.category || "");
  const [storePhone, setStorePhone] = useState(store?.phone || "");
  const [storeWhatsapp, setStoreWhatsapp] = useState(store?.whatsapp || "");
  const [storeAddress, setStoreAddress] = useState(store?.address || "");
  const [storeCity, setStoreCity] = useState(store?.city || "القاهرة");
  const [storeLogo, setStoreLogo] = useState(store?.logo || "");
  const [storeCover, setStoreCover] = useState(store?.cover || "");
  const [isSavingStore, setIsSavingStore] = useState(false);
  const [storeSettingsToast, setStoreSettingsToast] = useState("");
  const [storeSettingsError, setStoreSettingsError] = useState("");

  useEffect(() => {
    if (store) {
      setStoreName(store.name || "");
      setStoreDesc(store.description || "");
      setStoreCategory(store.category || "");
      setStorePhone(store.phone || "");
      setStoreWhatsapp(store.whatsapp || "");
      setStoreAddress(store.address || "");
      setStoreCity(store.city || "القاهرة");
      setStoreLogo(store.logo || "");
      setStoreCover(store.cover || "");
    }
  }, [store]);

  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    setStoreSettingsError("");
    setStoreSettingsToast("");
    setIsSavingStore(true);
    try {
      const res = await fetch(`/api/stores/${store.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: storeName.trim(),
          description: storeDesc.trim(),
          category: storeCategory.trim(),
          phone: storePhone.trim(),
          whatsapp: storeWhatsapp.trim(),
          address: storeAddress.trim(),
          city: storeCity,
          logo: storeLogo.trim(),
          cover: storeCover.trim()
        })
      });
      const data = await res.json();
      if (res.ok && data.store) {
        setStore(data.store);
        setStoreSettingsToast("تم حفظ بيانات المتجر بنجاح");
        refreshUser();
      } else {
        setStoreSettingsError(data.error || "تعذر حفظ بيانات المتجر");
      }
    } catch (err) {
      setStoreSettingsError("تعذر الاتصال بالخادم");
    } finally {
      setIsSavingStore(false);
    }
  };

  // Quota calculation
  const planLimits: Record<StorePlan, number> = {
    free: getPlanInfo("free")?.maxProducts ?? 5,
    basic: getPlanInfo("basic")?.maxProducts ?? 20,
    pro: getPlanInfo("pro")?.maxProducts ?? 50,
  };

  const currentPlan = store?.plan || "free";
  const maxAllowedProducts = (planLimits[currentPlan] || 5) + (store?.extra_products || 0);
  const activeProductsCount = products.filter(p => p.status === "active").length;
  const isQuotaFull = activeProductsCount >= maxAllowedProducts;

  const fetchStoreData = async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      // 1. Fetch current user profile with store
      const meRes = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const meData = await meRes.json();
      if (meData.user?.store) {
        setStore(meData.user.store);
      }

      // 2. Fetch products of this store
      if (meData.user?.store?.id) {
        const prodRes = await fetch(`/api/products?store_id=${meData.user.store.id}`);
        const prodData = await prodRes.json();
        if (prodData.products) {
          setProducts(prodData.products);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStoreData();
  }, [token]);

  // Open modal for new product
  const handleOpenNewProduct = () => {
    setEditingProduct(null);
    setProdName("");
    setProdDesc("");
    setProdPrice("");
    setProdStock("10");
    setProdCategory("إلكترونيات وهواتف");
    setProdCity(store?.city || "القاهرة");
    setProdTags("");
    setProdImageUrl("https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500");
    setProdError("");
    setShowProductModal(true);
  };

  // Open modal for editing product
  const handleOpenEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProdName(p.name);
    setProdDesc(p.description);
    setProdPrice(p.price.toString());
    setProdStock(p.stock.toString());
    setProdCategory(p.category);
    setProdCity(p.city || store?.city || "القاهرة");
    setProdTags(p.tags ? p.tags.join("، ") : "");
    setProdImageUrl(p.images && p.images[0] ? p.images[0] : "");
    setProdError("");
    setShowProductModal(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProdError("");

    if (!prodName.trim() || !prodPrice || !prodDesc.trim()) {
      setProdError("يرجى ملء كافة البيانات الإلزامية للمنتج");
      return;
    }

    setIsSavingProd(true);

    try {
      const payload = {
        name: prodName.trim(),
        description: prodDesc.trim(),
        price: parseFloat(prodPrice),
        stock: parseInt(prodStock) || 0,
        category: prodCategory,
        city: prodCity,
        tags: prodTags.split(/[,،\s]+/).filter(Boolean),
        images: [prodImageUrl.trim() || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500"]
      };

      let res;
      if (editingProduct) {
        res = await fetch(`/api/products/${editingProduct.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch("/api/products", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      }

      const data = await res.json();

      if (res.ok && data.product) {
        setShowProductModal(false);
        fetchStoreData();
      } else {
        setProdError(data.error || "تعذر حفظ المنتج");
      }
    } catch (err) {
      setProdError("تعذر الاتصال بالخادم");
    } finally {
      setIsSavingProd(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا المنتج نهائياً من المتجر؟")) return;
    try {
      await fetch(`/api/products/${productId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      setProducts(prev => prev.filter(p => p.id !== productId));
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleStatus = async (p: Product) => {
    const nextStatus = p.status === "active" ? "hidden" : "active";
    try {
      const res = await fetch(`/api/products/${p.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (data.product) {
        setProducts(prev => prev.map(item => item.id === p.id ? data.product : item));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Submit InstaPay receipt for subscription upgrade
  const handleSubmitSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubError("");
    setSubToast("");

    if (!instapayRef.trim()) {
      setSubError("يرجى إدخال الرقم المرجعي للتحويل عبر InstaPay أو المحفظة");
      return;
    }

    setIsSubmittingSub(true);

    try {
      const res = await fetch("/api/subscriptions/submit-receipt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          plan: selectedPlan,
          amount: getSubTotalAmount(),
          extra_count: selectedPlan === "extra" ? extraProductsCount : 0,
          instapay_reference: instapayRef.trim(),
          receipt_image: receiptImage.trim() || "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400"
        })
      });

      const data = await res.json();

      if (res.ok) {
        setSubToast(data.message || "تم إرسال إيصال الدفع للإدارة بنجاح! سيتم تفعيل باقتك فور مراجعة التحويل.");
        setInstapayRef("");
        setReceiptImage("");
        fetchSubscriptionInfo();
      } else {
        setSubError(data.error || "فشل إرسال طلب الاشتراك");
      }
    } catch (err) {
      setSubError("تعذر الاتصال بالخادم");
    } finally {
      setIsSubmittingSub(false);
    }
  };

  const getSubTotalAmount = () => {
    if (selectedPlan === "basic") return getPlanInfo("basic")?.price ?? 200;
    if (selectedPlan === "pro") return getPlanInfo("pro")?.price ?? 500;
    if (selectedPlan === "extra") return extraProductsCount * extraProductPrice;
    return 0;
  };

  return (
    <div className="pb-24 max-w-md mx-auto px-4 pt-3 space-y-4">
      
      {/* Store Header Card */}
      <div className="bg-slate-900 rounded-3xl p-4.5 text-white shadow-xl border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-extrabold text-lg shadow-lg">
              <StoreIcon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-extrabold">{store?.name || "متجري في سوق AI"}</h2>
                <ShieldCheck className="w-4 h-4 text-blue-400" />
              </div>
              <p className="text-xs text-slate-300">
                {store?.category || "متجر معتمد"} • {store?.city || "القاهرة"}
              </p>
            </div>
          </div>

          <div className="px-2.5 py-1 rounded-xl bg-blue-500/20 border border-blue-400/40 text-blue-300 font-extrabold text-xs">
            {currentPlan === "free" ? "باقة مجانية" : currentPlan === "basic" ? "باقة أساسية" : "باقة احترافية"}
          </div>
        </div>

        {/* Product Quota Meter */}
        <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200">المنتجات النشطة المتاحة:</span>
            <span className="font-extrabold font-mono text-blue-400">
              {activeProductsCount} / {maxAllowedProducts} منتج
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isQuotaFull ? "bg-rose-500" : "bg-blue-500"
              }`}
              style={{ width: `${Math.min(100, (activeProductsCount / maxAllowedProducts) * 100)}%` }}
            />
          </div>

          {/* Quota warning */}
          {isQuotaFull && (
            <div className="pt-1 flex items-center justify-between text-[11px] text-amber-300">
              <span className="flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                وصلت للحد الأقصى لمنتجات باقتك!
              </span>
              <button
                onClick={() => setActiveTab("subscription")}
                className="font-extrabold text-white underline hover:text-blue-300"
              >
                ترقية الباقة الآن
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab("products")}
          className={`py-2 text-xs font-bold rounded-xl transition ${
            activeTab === "products"
              ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          المنتجات ({products.length})
        </button>

        <button
          onClick={() => setActiveTab("subscription")}
          className={`py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
            activeTab === "subscription"
              ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>الباقات</span>
        </button>

        <button
          onClick={() => setActiveTab("store_settings")}
          className={`py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
            activeTab === "store_settings"
              ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          <StoreIcon className="w-3.5 h-3.5" />
          <span>بيانات المتجر</span>
        </button>
      </div>

      {/* TAB 1: Products Management */}
      {activeTab === "products" && (
        <div className="space-y-3">
          
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              قائمة منتجات المتجر
            </h3>
            
            <button
              onClick={handleOpenNewProduct}
              disabled={isQuotaFull}
              className="py-2 px-3.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl text-xs font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة منتج جديد</span>
            </button>
          </div>

          {products.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
                <Package className="w-6 h-6" />
              </div>
              <p className="text-xs text-slate-500">
                لم تقم بإضافة منتجات بعد. انقر على "إضافة منتج جديد" للبدء في البيع!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {products.map((prod) => {
                const isHidden = prod.status === "hidden";
                const img = prod.images && prod.images[0] ? prod.images[0] : "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200";

                return (
                  <div
                    key={prod.id}
                    className={`bg-white dark:bg-slate-900 border rounded-3xl p-3 flex items-center justify-between gap-3 transition shadow-xs ${
                      isHidden
                        ? "border-slate-200 dark:border-slate-800 opacity-60 bg-slate-50"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <img
                      src={img}
                      alt=""
                      className="w-14 h-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-800 flex-shrink-0"
                      referrerPolicy="no-referrer"
                    />

                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {prod.name}
                        </span>
                        {isHidden && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold">
                            مخفي
                          </span>
                        )}
                      </div>

                      <div className="text-xs font-extrabold text-blue-600 dark:text-blue-400">
                        {prod.price.toLocaleString("ar-EG")} ج.م
                        <span className="text-[10px] text-slate-500 font-normal mr-2">
                          (المخزون: {prod.stock})
                        </span>
                      </div>

                      <div className="text-[10px] text-slate-400 truncate">
                        {prod.category} • {prod.city}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleToggleStatus(prod)}
                        className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition"
                        title={isHidden ? "إظهار المنتج" : "إخفاء المنتج مؤقتاً"}
                      >
                        {isHidden ? <EyeOff className="w-3.5 h-3.5 text-rose-500" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        onClick={() => handleOpenEditProduct(prod)}
                        className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 hover:bg-blue-100 transition"
                        title="تعديل المنتج"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleDeleteProduct(prod.id)}
                        className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600 hover:bg-rose-100 transition"
                        title="حذف المنتج"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      )}

      {/* TAB 2: Subscriptions & InstaPay Upgrades */}
      {activeTab === "subscription" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          
          {subToast && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{subToast}</span>
            </div>
          )}

          {subError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/80 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{subError}</span>
            </div>
          )}

          {pendingReceipt && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-2">
              <Clock className="w-4 h-4 flex-shrink-0" />
              <span>لديك إيصال تحويل قيد المراجعة من الإدارة (المبلغ: {pendingReceipt.amount} ج.م). سيتم إعلامك فور الاعتماد.</span>
            </div>
          )}

          {/* Pricing Plans Selector */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              اختر باقة الاشتراك المناسبة لمتجرك:
            </h3>

            {/* Plan 1: Basic */}
            <div
              onClick={() => setSelectedPlan("basic")}
              className={`p-3.5 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                selectedPlan === "basic"
                  ? "border-blue-600 bg-blue-50/80 dark:bg-blue-950/40 shadow-xs"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">الباقة الأساسية</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 font-bold">
                    الأكثر طلباً
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  إمكانية عرض حتى {getPlanInfo("basic")?.maxProducts ?? 20} منتج نشط في المتجر
                </div>
              </div>
              <div className="text-left font-mono">
                <div className="font-extrabold text-sm text-blue-600">{getPlanInfo("basic")?.price ?? 200} ج.م</div>
                <div className="text-[10px] text-slate-400">شهرياً</div>
              </div>
            </div>

            {/* Plan 2: Pro */}
            <div
              onClick={() => setSelectedPlan("pro")}
              className={`p-3.5 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                selectedPlan === "pro"
                  ? "border-blue-600 bg-blue-50/80 dark:bg-blue-950/40 shadow-xs"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">الباقة الاحترافية</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 font-bold">
                    للمتاجر الكبيرة
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  إمكانية عرض حتى {getPlanInfo("pro")?.maxProducts ?? 50} منتج + شارة متجر مميز في الذكاء الاصطناعي
                </div>
              </div>
              <div className="text-left font-mono">
                <div className="font-extrabold text-sm text-purple-600">{getPlanInfo("pro")?.price ?? 500} ج.م</div>
                <div className="text-[10px] text-slate-400">شهرياً</div>
              </div>
            </div>

            {/* Plan 3: Extra Products Addon */}
            <div
              onClick={() => setSelectedPlan("extra")}
              className={`p-3.5 rounded-2xl border cursor-pointer transition space-y-2.5 ${
                selectedPlan === "extra"
                  ? "border-blue-600 bg-blue-50/80 dark:bg-blue-950/40 shadow-xs"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    منتجات إضافية مخصصة
                  </span>
                  <div className="text-[11px] text-slate-500">
                    {extraProductPrice} جنيه لكل منتج إضافي دائم
                  </div>
                </div>
                <div className="text-left font-mono">
                  <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {extraProductsCount * extraProductPrice} ج.م
                  </div>
                </div>
              </div>

              {selectedPlan === "extra" && (
                <div className="flex items-center justify-between pt-2 border-t border-blue-200 dark:border-blue-900/50">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    العدد المطلوب إضافته:
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setExtraProductsCount(Math.max(1, extraProductsCount - 1)); }}
                      className="w-7 h-7 rounded-xl bg-white dark:bg-slate-800 border font-bold text-xs"
                    >
                      -
                    </button>
                    <span className="font-extrabold font-mono text-xs">{extraProductsCount}</span>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setExtraProductsCount(extraProductsCount + 1); }}
                      className="w-7 h-7 rounded-xl bg-white dark:bg-slate-800 border font-bold text-xs"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* InstaPay Transfer Info Card */}
          <div className="p-4 bg-slate-900 rounded-3xl text-white space-y-3 border border-slate-800 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-500 flex items-center justify-center font-bold">
                  ⚡
                </div>
                <h4 className="text-xs font-extrabold">بيانات التحويل عبر InstaPay</h4>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30">
                حساب رسمي
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-xl bg-white/10">
                <span className="text-slate-300">عنوان الدفع IPA:</span>
                <span className="font-mono font-bold text-purple-200 select-all">{instapayAccount.ipa}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-white/10">
                <span className="text-slate-300">رقم الهاتف / المحفظة:</span>
                <span className="font-mono font-bold text-purple-200 select-all">{instapayAccount.phone}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-white/10">
                <span className="text-slate-300">اسم المستلم:</span>
                <span className="font-bold text-purple-200">{instapayAccount.name}</span>
              </div>
            </div>

            <div className="pt-1 text-[11px] text-purple-300 font-medium">
              💡 حول مبلغ <span className="font-extrabold underline">{getSubTotalAmount()} ج.م</span> ثم أدخل الرقم المرجعي أدناه.
            </div>
          </div>

          {/* InstaPay Verification Form */}
          <form onSubmit={handleSubmitSubscription} className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
              بيانات إيصال التحويل:
            </h4>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                الرقم المرجعي للتحويل (Reference / Transaction ID): *
              </label>
              <input
                type="text"
                required
                value={instapayRef}
                onChange={(e) => setInstapayRef(e.target.value)}
                placeholder="مثال: IPY-928410294"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                رابط صورة إيصال التحويل (اختياري للتأكيد الفوري):
              </label>
              <input
                type="url"
                value={receiptImage}
                onChange={(e) => setReceiptImage(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingSub}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 text-white rounded-2xl font-bold text-xs shadow-md active:scale-95 transition disabled:opacity-50"
            >
              {isSubmittingSub ? "جاري الإرسال للإدارة..." : `إرسال إيصال التحويل بمبلغ (${getSubTotalAmount()} ج.م)`}
            </button>
          </form>

        </div>
      )}

      {/* TAB 3: Store Settings */}
      {activeTab === "store_settings" && (
        <form onSubmit={handleSaveStoreSettings} className="space-y-4 animate-in fade-in duration-150">

          {storeSettingsToast && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{storeSettingsToast}</span>
            </div>
          )}

          {storeSettingsError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/80 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{storeSettingsError}</span>
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3.5 shadow-xs">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
              البيانات العامة للمتجر:
            </h4>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">اسم المتجر: *</label>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">وصف المتجر:</label>
              <textarea
                rows={2}
                value={storeDesc}
                onChange={(e) => setStoreDesc(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">تصنيف المتجر:</label>
                <input
                  type="text"
                  value={storeCategory}
                  onChange={(e) => setStoreCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">المدينة:</label>
                <select
                  value={storeCity}
                  onChange={(e) => setStoreCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="القاهرة">القاهرة</option>
                  <option value="الجيزة">الجيزة</option>
                  <option value="الإسكندرية">الإسكندرية</option>
                  <option value="المنصورة">المنصورة</option>
                  <option value="طنطا">طنطا</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">هاتف المتجر:</label>
                <input
                  type="text"
                  value={storePhone}
                  onChange={(e) => setStorePhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono text-slate-900 dark:text-slate-100"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">واتساب المتجر:</label>
                <input
                  type="text"
                  value={storeWhatsapp}
                  onChange={(e) => setStoreWhatsapp(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono text-slate-900 dark:text-slate-100"
                  dir="ltr"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">عنوان المتجر التفصيلي:</label>
              <input
                type="text"
                value={storeAddress}
                onChange={(e) => setStoreAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">رابط شعار المتجر (Logo):</label>
              <input
                type="url"
                value={storeLogo}
                onChange={(e) => setStoreLogo(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">رابط صورة غلاف المتجر (Cover):</label>
              <input
                type="url"
                value={storeCover}
                onChange={(e) => setStoreCover(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSavingStore}
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-xs shadow-md active:scale-95 transition disabled:opacity-50"
          >
            {isSavingStore ? "جاري الحفظ..." : "حفظ بيانات المتجر"}
          </button>

        </form>
      )}

      {/* Modal: Add or Edit Product */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in">
          <div className="fixed inset-0" onClick={() => setShowProductModal(false)} />

          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 z-10 animate-in slide-in-from-bottom-5">
            
            <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                {editingProduct ? "تعديل بيانات المنتج" : "إضافة منتج جديد للمتجر"}
              </h3>
              <button
                onClick={() => setShowProductModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="flex-1 overflow-y-auto p-4 space-y-3.5">
              
              {prodError && (
                <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-xs">
                  {prodError}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  اسم المنتج: *
                </label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="مثال: سماعة بلوتوث لاسلكية عازلة للضوضاء"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    السعر (بالجنيه المصري): *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    placeholder="مثال: 450"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-bold text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    الكمية المتاحة: *
                  </label>
                  <input
                    type="number"
                    required
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    placeholder="10"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    التصنيف الرئيسي: *
                  </label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 font-medium"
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
                    المدينة / المحافظة: *
                  </label>
                  <select
                    value={prodCity}
                    onChange={(e) => setProdCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 font-medium"
                  >
                    <option value="القاهرة">القاهرة</option>
                    <option value="الجيزة">الجيزة</option>
                    <option value="الإسكندرية">الإسكندرية</option>
                    <option value="المنصورة">المنصورة</option>
                    <option value="طنطا">طنطا</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  رابط صورة المنتج:
                </label>
                <input
                  type="url"
                  value={prodImageUrl}
                  onChange={(e) => setProdImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  الكلمات الدلالية / وسوم البحث (مفصولة بفاصلة):
                </label>
                <input
                  type="text"
                  value={prodTags}
                  onChange={(e) => setProdTags(e.target.value)}
                  placeholder="مثال: سماعة، بلوتوث، عازل، أصلي"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  وصف المنتج وتفاصيله: *
                </label>
                <textarea
                  required
                  rows={3}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="اكتب مواصفات المنتج والضمان والمميزات..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="pt-2 sticky bottom-0 bg-white dark:bg-slate-900">
                <button
                  type="submit"
                  disabled={isSavingProd}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-xs shadow-md active:scale-95 transition disabled:opacity-50"
                >
                  {isSavingProd ? "جاري حفظ المنتج..." : "حفظ ونشر في المتجر"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
