import React, { useState } from "react";
import { Product } from "../types";
import { useCart } from "../context/CartContext";
import { 
  X, 
  MapPin, 
  Star, 
  MessageCircle, 
  Phone, 
  ShieldCheck, 
  ShoppingCart, 
  Zap, 
  Truck, 
  CheckCircle2, 
  Share2, 
  Heart,
  ChevronLeft,
  ChevronRight,
  Package
} from "lucide-react";

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onInstantOrder: (product: Product) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onInstantOrder,
}) => {
  if (!product) return null;

  const { addToCart } = useCart();
  const [selectedImgIndex, setSelectedImgIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [copiedToast, setCopiedToast] = useState(false);
  const [addedToast, setAddedToast] = useState(false);

  const images = product.images && product.images.length > 0
    ? product.images
    : ["https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600"];

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: `شاهد ${product.name} على منصة سوق AI بسعر ${product.price} ج.م`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2000);
    }
  };

  const handleAddToCart = () => {
    addToCart(product, quantity);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2000);
  };

  const whatsappPhone = product.store_whatsapp || product.store_phone || "201011223344";
  const whatsappMsg = encodeURIComponent(
    `مرحباً، أستفسر بخصوص منتج "${product.name}" المعروض في سوق AI بسعر ${product.price} ج.م`
  );
  const whatsappUrl = `https://wa.me/${whatsappPhone.replace(/\D/g, "")}?text=${whatsappMsg}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
      
      {/* Backdrop close click */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal / Bottom Sheet Card */}
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 z-10 animate-in slide-in-from-bottom-5 duration-250">
        
        {/* Top Header Bar */}
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white/90 dark:bg-slate-900/90 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {product.category}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="p-2 rounded-2xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title="مشاركة"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          
          {/* Main Gallery Image */}
          <div className="relative w-full aspect-4/3 rounded-3xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800">
            <img
              src={images[selectedImgIndex]}
              alt={product.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />

            {/* Price Badge in Overlay */}
            <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-2xl bg-slate-950/85 backdrop-blur-md text-white font-extrabold text-sm shadow-lg flex items-baseline gap-1">
              <span>{product.price.toLocaleString("ar-EG")}</span>
              <span className="text-[10px] font-normal text-slate-300">جنيه مصري</span>
            </div>

            {/* Status / Stock Badge */}
            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-xl bg-emerald-600 text-white font-bold text-[10px] shadow-md">
              {product.stock > 0 ? `متوفر بالمخزن (${product.stock})` : "نفذ من المخزن"}
            </div>
          </div>

          {/* Thumbnails if multiple images */}
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImgIndex(idx)}
                  className={`w-14 h-14 rounded-2xl overflow-hidden border-2 transition ${
                    selectedImgIndex === idx
                      ? "border-blue-500 scale-105"
                      : "border-slate-200 dark:border-slate-800 opacity-60"
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </button>
              ))}
            </div>
          )}

          {/* Product Title & Details */}
          <div className="space-y-2">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
              {product.name}
            </h2>

            <div className="flex items-center gap-3 text-xs text-slate-500">
              <div className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>{product.city || product.store_city}</span>
              </div>
              <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                <Truck className="w-3.5 h-3.5" />
                <span>دفع عند الاستلام متاح</span>
              </div>
            </div>
          </div>

          {/* Seller Store Card */}
          <div className="bg-slate-50 dark:bg-slate-800/80 rounded-3xl p-3.5 border border-slate-200 dark:border-slate-700/60 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                  {product.store_name ? product.store_name[0] : "م"}
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      {product.store_name || "متجر معتمد"}
                    </h4>
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-500 fill-blue-500/20" />
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-amber-500 font-bold">
                    <Star className="w-3 h-3 fill-current" />
                    <span>{product.store_rating || 4.9} (بائع موثوق في سوق AI)</span>
                  </div>
                </div>
              </div>

              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-800">
                بائع معتمد
              </span>
            </div>

            {/* Direct Contact Buttons with Seller */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200 dark:border-slate-700">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 shadow-xs"
              >
                <MessageCircle className="w-4 h-4 fill-current" />
                <span>واتساب البائع</span>
              </a>

              <a
                href={`tel:${product.store_phone || "01011223344"}`}
                className="py-2.5 px-3 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-200 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <Phone className="w-4 h-4" />
                <span>اتصال هاتفي</span>
              </a>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              وصف ومواصفات المنتج:
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-3xl border border-slate-100 dark:border-slate-800 whitespace-pre-line">
              {product.description}
            </p>
          </div>

          {/* Tags */}
          {product.tags && product.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {product.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="text-[10px] px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Quantity Selector */}
          <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              الكمية المطلوبة:
            </span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-8 h-8 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 font-bold text-sm flex items-center justify-center active:scale-90"
              >
                -
              </button>
              <span className="font-extrabold text-sm min-w-5 text-center text-slate-900 dark:text-white">
                {quantity}
              </span>
              <button
                onClick={() => setQuantity(Math.min(product.stock || 99, quantity + 1))}
                className="w-8 h-8 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 font-bold text-sm flex items-center justify-center active:scale-90"
              >
                +
              </button>
            </div>
          </div>

        </div>

        {/* Fixed Action Footer */}
        <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 sticky bottom-0 z-20 space-y-2">
          
          {/* Toast alert */}
          {addedToast && (
            <div className="py-2 text-center text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950 rounded-2xl animate-in fade-in">
              ✓ تمت إضافة {quantity} قطعة إلى السلة
            </div>
          )}

          {copiedToast && (
            <div className="py-2 text-center text-xs font-bold text-blue-600 bg-blue-50 rounded-2xl animate-in fade-in">
              ✓ تم نسخ رابط المنتج للمشاركة
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {/* Add to Cart */}
            <button
              onClick={handleAddToCart}
              className="py-3 px-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-900 dark:text-white font-bold text-xs flex items-center justify-center gap-2 transition active:scale-95"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>إضافة للسلة</span>
            </button>

            {/* Instant Order Button */}
            <button
              onClick={() => {
                onClose();
                onInstantOrder({ ...product, price: product.price });
              }}
              className="py-3 px-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 active:scale-95 transition"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>شراء وطلب فوري</span>
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
