import React from "react";
import { Order } from "../types";
import { 
  CheckCircle2, 
  X, 
  Printer, 
  MessageCircle, 
  MapPin, 
  Phone, 
  Calendar, 
  Package, 
  CreditCard, 
  ShieldCheck, 
  Clock, 
  Truck,
  Building2,
  QrCode
} from "lucide-react";

interface OrderReceiptModalProps {
  order: Order | null;
  onClose: () => void;
}

export const OrderReceiptModal: React.FC<OrderReceiptModalProps> = ({ order, onClose }) => {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "new": return "قيد المراجعة";
      case "confirmed": return "تم التأكيد";
      case "preparing": return "جاري التجهيز";
      case "shipped": return "تم الشحن مع المندوب";
      case "delivered": return "تم التسليم بنجاح";
      case "cancelled": return "ملغي";
      default: return status;
    }
  };

  const steps = [
    { key: "new", label: "تم الطلب", icon: Clock },
    { key: "confirmed", label: "تم التأكيد", icon: CheckCircle2 },
    { key: "preparing", label: "التجهيز", icon: Package },
    { key: "shipped", label: "الشحن", icon: Truck },
    { key: "delivered", label: "التسليم", icon: ShieldCheck },
  ];

  const currentStepIndex = () => {
    switch (order.status) {
      case "new": return 0;
      case "confirmed": return 1;
      case "preparing": return 2;
      case "shipped": return 3;
      case "delivered": return 4;
      default: return 0;
    }
  };

  const whatsappPhone = order.store_whatsapp || order.store_phone || "201011223344";
  const whatsappMsg = encodeURIComponent(
    `مرحباً، أتابع حالة طلبي رقم #${order.id} من متجركم في سوق AI بإجمالي ${order.total_amount} ج.م`
  );
  const whatsappUrl = `https://wa.me/${whatsappPhone.replace(/\D/g, "")}?text=${whatsappMsg}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-h-[94vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 z-10 animate-in slide-in-from-bottom-5 duration-250">
        
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white/90 dark:bg-slate-900/90 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              إيصال الطلب الرقمي المعتمد
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-2 rounded-2xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title="طباعة الإيصال"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Receipt Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 print:p-0">
          
          {/* Status Tracker Bento Card */}
          <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-slate-900 rounded-3xl border border-blue-200/80 dark:border-blue-900/50 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] text-blue-700 dark:text-blue-400 font-bold">
                  حالة الطلب الحالية:
                </span>
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {getStatusLabel(order.status)}
                </h4>
              </div>
              <span className="text-[11px] font-mono px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 font-bold text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                #{order.id}
              </span>
            </div>

            {/* Stepper Dots */}
            {order.status !== "cancelled" && (
              <div className="relative flex items-center justify-between pt-2">
                <div className="absolute top-4 left-4 right-4 h-0.5 bg-slate-200 dark:bg-slate-700 -z-0" />
                <div 
                  className="absolute top-4 right-4 h-0.5 bg-blue-600 dark:bg-blue-400 -z-0 transition-all duration-500"
                  style={{ width: `${(currentStepIndex() / 4) * 85}%` }}
                />

                {steps.map((s, idx) => {
                  const isDone = idx <= currentStepIndex();
                  const isCurrent = idx === currentStepIndex();
                  const Icon = s.icon;

                  return (
                    <div key={s.key} className="relative z-10 flex flex-col items-center gap-1">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold transition-transform ${
                          isDone
                            ? "bg-blue-600 text-white shadow-xs"
                            : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                        } ${isCurrent ? "ring-2 ring-blue-400 scale-110" : ""}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[9px] font-bold text-slate-700 dark:text-slate-300">
                        {s.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detailed Printable Receipt Box */}
          <div className="p-4 bg-white dark:bg-slate-800/80 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-3.5 shadow-xs">
            
            {/* Header info */}
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  سوق <span className="text-blue-600">AI</span>
                </h2>
                <p className="text-[10px] text-slate-500">منصة التجارة الذكية بالذكاء الاصطناعي</p>
              </div>
              <div className="text-left font-mono text-[10px] text-slate-500">
                <div>{new Date(order.created_at).toLocaleDateString("ar-EG")}</div>
                <div>{new Date(order.created_at).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}</div>
              </div>
            </div>

            {/* Buyer & Delivery info */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="space-y-0.5">
                <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">اسم العميل:</span>
                <div className="font-bold text-slate-900 dark:text-white">{order.buyer_name}</div>
              </div>
              <div className="space-y-0.5 text-left">
                <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">رقم الهاتف:</span>
                <div className="font-bold font-mono text-slate-900 dark:text-white">{order.buyer_phone}</div>
              </div>
              <div className="col-span-2 space-y-0.5 pt-1">
                <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">عنوان التسليم:</span>
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                  <span>{order.buyer_city} - {order.buyer_address}</span>
                </div>
              </div>
              {order.notes && (
                <div className="col-span-2 text-[10px] text-slate-500 bg-slate-50 dark:bg-slate-700/50 p-2.5 rounded-2xl">
                  <span className="font-bold">ملاحظات:</span> {order.notes}
                </div>
              )}
            </div>

            {/* Ordered Items Table */}
            <div className="border-t border-slate-100 dark:border-slate-700 pt-3 space-y-2">
              <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                قائمة المنتجات:
              </div>

              <div className="space-y-2">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-slate-50 dark:border-slate-700/40">
                    <div className="flex items-center gap-2 max-w-[70%]">
                      {item.image && (
                        <img src={item.image} alt="" className="w-8 h-8 rounded-xl object-cover" referrerPolicy="no-referrer" />
                      )}
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white truncate">{item.product_name}</div>
                        <div className="text-[10px] text-slate-500">{item.quantity} × {item.price.toLocaleString("ar-EG")} ج.م</div>
                      </div>
                    </div>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {(item.price * item.quantity).toLocaleString("ar-EG")} ج.م
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Total breakdown */}
            <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-slate-500">
                <span>طريقة الدفع:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {order.payment_method === "cod" ? "الدفع عند الاستلام (كاش)" : "تحويل مباشر للبائع"}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm font-extrabold text-slate-900 dark:text-white pt-1">
                <span>الإجمالي الكلي المطلوب:</span>
                <span className="text-blue-600 dark:text-blue-400 font-extrabold text-base">
                  {order.total_amount.toLocaleString("ar-EG")} ج.م
                </span>
              </div>
            </div>

            {/* Store contact info */}
            {order.store_name && (
              <div className="border-t border-slate-100 dark:border-slate-700 pt-3 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-slate-400">البائع المسؤول:</span>
                  <div className="font-bold text-slate-900 dark:text-white">{order.store_name}</div>
                </div>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-[11px] font-bold flex items-center gap-1.5 shadow-xs active:scale-95 transition"
                >
                  <MessageCircle className="w-3.5 h-3.5 fill-current" />
                  <span>تواصل مع البائع</span>
                </a>
              </div>
            )}

          </div>

        </div>

        {/* Footer */}
        <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 sticky bottom-0 z-20">
          <button
            onClick={onClose}
            className="w-full py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-900 dark:text-white rounded-2xl font-bold text-xs active:scale-95 transition"
          >
            إغلاق ومتابعة التسوق
          </button>
        </div>

      </div>
    </div>
  );
};
