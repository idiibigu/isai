import React from "react";
import { useCart } from "../context/CartContext";
import { 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  ShoppingBag, 
  Zap, 
  ArrowLeft,
  Truck
} from "lucide-react";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onProceedCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  onProceedCheckout,
}) => {
  if (!isOpen) return null;

  const { items, updateQuantity, removeFromCart, clearCart, totalAmount } = useCart();

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 z-10 animate-in slide-in-from-bottom-5">
        
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-blue-600" />
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              سلة المشتريات ({items.length})
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                onClick={clearCart}
                className="text-[11px] text-rose-500 font-bold hover:underline"
              >
                تفريغ السلة
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Cart List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-3xl bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">سلة التسوق فارغة</h4>
              <p className="text-[11px] text-slate-500">
                تصفح المنتجات في الرئيسية أو اطلب من شات الذكاء الاصطناعي لإضافتها هنا.
              </p>
            </div>
          ) : (
            items.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-3xl p-3 flex items-center justify-between gap-2.5"
              >
                <img
                  src={product.images && product.images[0] ? product.images[0] : ""}
                  alt=""
                  className="w-14 h-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 flex-shrink-0"
                  referrerPolicy="no-referrer"
                />

                <div className="flex-1 min-w-0 space-y-0.5">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {product.name}
                  </h4>
                  <div className="text-[10px] text-blue-600 font-bold">
                    {product.store_name}
                  </div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {(product.price * quantity).toLocaleString("ar-EG")} ج.م
                  </div>
                </div>

                {/* Quantity Controls */}
                <div className="flex items-center gap-1.5 bg-white dark:bg-slate-700 rounded-2xl p-1 border border-slate-200 dark:border-slate-600">
                  <button
                    onClick={() => updateQuantity(product.id, quantity - 1)}
                    className="w-6 h-6 rounded-xl bg-slate-100 dark:bg-slate-600 text-slate-800 dark:text-slate-200 flex items-center justify-center font-bold text-xs"
                  >
                    -
                  </button>
                  <span className="w-5 text-center text-xs font-bold font-mono">
                    {quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(product.id, quantity + 1)}
                    className="w-6 h-6 rounded-xl bg-slate-100 dark:bg-slate-600 text-slate-800 dark:text-slate-200 flex items-center justify-center font-bold text-xs"
                  >
                    +
                  </button>
                </div>

                <button
                  onClick={() => removeFromCart(product.id)}
                  className="p-2 text-slate-400 hover:text-rose-500 transition"
                  title="إزالة"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-600 dark:text-slate-300">الإجمالي النهائي:</span>
              <span className="text-sm font-extrabold text-blue-600 font-mono">
                {totalAmount.toLocaleString("ar-EG")} ج.م
              </span>
            </div>

            <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-medium">
              <Truck className="w-3.5 h-3.5" />
              <span>الدفع عند الاستلام متاح لجميع الطلبات</span>
            </div>

            <button
              onClick={() => {
                onClose();
                onProceedCheckout();
              }}
              className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 text-white rounded-2xl font-bold text-xs shadow-md active:scale-95 transition flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>متابعة الشراء وإنهاء الطلب</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
