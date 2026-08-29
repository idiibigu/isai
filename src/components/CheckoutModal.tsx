import React, { useState } from "react";
import { Product, Order, OrderItem, PaymentMethod } from "../types";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import confetti from "canvas-confetti";
import { 
  X, 
  MapPin, 
  Phone, 
  User as UserIcon, 
  FileText, 
  CreditCard, 
  Banknote, 
  ShieldCheck, 
  Truck, 
  CheckCircle,
  AlertCircle,
  Sparkles
} from "lucide-react";

interface CheckoutModalProps {
  instantProduct?: Product | null;
  onClose: () => void;
  onOrderSuccess: (order: Order) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  instantProduct,
  onClose,
  onOrderSuccess,
}) => {
  const { user } = useAuth();
  const { items: cartItems, clearCart } = useCart();

  // Form states
  const [buyerName, setBuyerName] = useState(user?.name || "");
  const [buyerPhone, setBuyerPhone] = useState(user?.phone || "");
  const [buyerAddress, setBuyerAddress] = useState(user?.address || "");
  const [buyerCity, setBuyerCity] = useState(user?.city || "القاهرة");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const itemsToOrder: OrderItem[] = instantProduct
    ? [
        {
          product_id: instantProduct.id,
          product_name: instantProduct.name,
          price: instantProduct.price,
          quantity: 1,
          image: instantProduct.images && instantProduct.images[0] ? instantProduct.images[0] : "",
          store_id: instantProduct.store_id,
        },
      ]
    : cartItems.map((c) => ({
        product_id: c.product.id,
        product_name: c.product.name,
        price: c.product.price,
        quantity: c.quantity,
        image: c.product.images && c.product.images[0] ? c.product.images[0] : "",
        store_id: c.product.store_id,
      }));

  const totalAmount = itemsToOrder.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!buyerName.trim() || !buyerPhone.trim() || !buyerAddress.trim()) {
      setErrorMsg("يرجى ملء جميع بيانات التوصيل الإلزامية (الاسم، الهاتف، العنوان بالتفصيل)");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(localStorage.getItem("souq_token") ? { Authorization: `Bearer ${localStorage.getItem("souq_token")}` } : {})
        },
        body: JSON.stringify({
          buyer_name: buyerName.trim(),
          buyer_phone: buyerPhone.trim(),
          buyer_address: buyerAddress.trim(),
          buyer_city: buyerCity,
          notes: notes.trim(),
          items: itemsToOrder,
          payment_method: paymentMethod
        })
      });

      const data = await res.json();

      if (res.ok && data.order) {
        // Trigger celebratory confetti
        try {
          confetti({
            particleCount: 80,
            spread: 60,
            origin: { y: 0.6 }
          });
        } catch {}

        if (!instantProduct) {
          clearCart();
        }

        onOrderSuccess(data.order);
      } else {
        setErrorMsg(data.error || "تعذر إتمام الطلب، يرجى المحاولة ثانية");
      }
    } catch (err) {
      setErrorMsg("تعذر الاتصال بالخادم، تحقق من اتصال الإنترنت");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 z-10 animate-in slide-in-from-bottom-5 duration-250">
        
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white/90 dark:bg-slate-900/90 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                تأكيد طلب الشراء وتفاصيل التوصيل
              </h3>
              <p className="text-[10px] text-slate-500">
                {itemsToOrder.length} منتج • إجمالي {totalAmount.toLocaleString("ar-EG")} ج.م
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Items Summary Bento Box */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
              ملخص المنتجات المطلوبة:
            </span>
            <div className="space-y-1.5">
              {itemsToOrder.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 max-w-[70%]">
                    <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold text-[10px] flex items-center justify-center">
                      {item.quantity}×
                    </span>
                    <span className="text-slate-800 dark:text-slate-200 truncate">{item.product_name}</span>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {(item.price * item.quantity).toLocaleString("ar-EG")} ج.م
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Buyer Information Section */}
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <UserIcon className="w-3.5 h-3.5 text-blue-600" />
              <span>بيانات المستلم وعنوان التوصيل:</span>
            </h4>

            {/* Name */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                الاسم بالكامل: *
              </label>
              <input
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="مثال: محمد الشناوي"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                رقم الهاتف (للتواصل والتسليم): *
              </label>
              <input
                type="tel"
                required
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="مثال: 01012345678"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 text-left"
                dir="ltr"
              />
            </div>

            {/* City */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                المدينة / المحافظة: *
              </label>
              <select
                value={buyerCity}
                onChange={(e) => setBuyerCity(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 font-medium"
              >
                <option value="القاهرة">القاهرة</option>
                <option value="الجيزة">الجيزة</option>
                <option value="الإسكندرية">الإسكندرية</option>
                <option value="المنصورة">المنصورة (الدقهلية)</option>
                <option value="طنطا">طنطا (الغربية)</option>
                <option value="الشرقية">الشرقية</option>
                <option value="محافظة أخرى">محافظة أخرى</option>
              </select>
            </div>

            {/* Address */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                العنوان بالتفصيل (الشارع، رقم العمارة، الشقة): *
              </label>
              <textarea
                required
                rows={2}
                value={buyerAddress}
                onChange={(e) => setBuyerAddress(e.target.value)}
                placeholder="مثال: شارع مصطفى النحاس، عمارة 14، الدور الرابع، شقة 8"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            {/* Notes */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                ملاحظات للبائع أو مندوب الشحن (اختياري):
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: يرجى الاتصال قبل الوصول بساعة"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
              طريقة الدفع:
            </h4>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("cod")}
                className={`p-3 rounded-2xl border text-right transition flex flex-col justify-between space-y-1.5 ${
                  paymentMethod === "cod"
                    ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 shadow-xs"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/50 text-slate-700 dark:text-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Banknote className="w-4 h-4 text-blue-600" />
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-200 dark:bg-blue-900 text-blue-800 dark:text-blue-300 font-bold">
                    افتراضي
                  </span>
                </div>
                <div>
                  <div className="text-xs font-bold">الدفع عند الاستلام</div>
                  <div className="text-[10px] text-slate-500">ادفع كاش عند استلام طلبك</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("direct_transfer")}
                className={`p-3 rounded-2xl border text-right transition flex flex-col justify-between space-y-1.5 ${
                  paymentMethod === "direct_transfer"
                    ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 shadow-xs"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/50 text-slate-700 dark:text-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">
                    فوري
                  </span>
                </div>
                <div>
                  <div className="text-xs font-bold">تحويل مباشر للبائع</div>
                  <div className="text-[10px] text-slate-500">إنستاباي أو فودافون كاش</div>
                </div>
              </button>
            </div>
          </div>

          {/* Guarantee Note */}
          <div className="p-2.5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-900/50 text-[10px] text-blue-800 dark:text-blue-300 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 flex-shrink-0 text-blue-600" />
            <span>طلبك محمي وموثق، وسيتم إصدار إيصال رقمي معتمد فور التأكيد.</span>
          </div>

          {/* Submit Button in Footer */}
          <div className="pt-2 sticky bottom-0 bg-white dark:bg-slate-900">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl font-extrabold text-sm shadow-xl shadow-blue-600/30 flex items-center justify-center gap-2 active:scale-95 transition disabled:opacity-50"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  جاري تسجيل الطلب وإصدار الإيصال...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  <span>تأكيد الطلب الآن ({totalAmount.toLocaleString("ar-EG")} ج.م)</span>
                </span>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
