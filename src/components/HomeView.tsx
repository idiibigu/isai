import React, { useState, useEffect } from "react";
import { Product, Store } from "../types";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { 
  Search, 
  Sparkles, 
  MapPin, 
  Star, 
  Heart, 
  ShoppingCart, 
  SlidersHorizontal, 
  Zap, 
  CheckCircle2, 
  Store as StoreIcon,
  ArrowLeft,
  ChevronRight,
  TrendingUp,
  Tag,
  Eye
} from "lucide-react";

interface HomeViewProps {
  onSelectProduct: (product: Product) => void;
  onInstantOrder: (product: Product) => void;
  onNavigateToAiChat: (initialPrompt?: string) => void;
  onSelectStore: (store: Store) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onSelectProduct,
  onInstantOrder,
  onNavigateToAiChat,
  onSelectStore,
}) => {
  const { addToCart } = useCart();
  const { user, token } = useAuth();
  
  const [products, setProducts] = useState<Product[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("الكل");
  const [selectedCity, setSelectedCity] = useState("كل المدن");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [addedToast, setAddedToast] = useState<string | null>(null);

  const categories = [
    { id: "الكل", label: "الكل", emoji: "🛍️" },
    { id: "إلكترونيات وهواتف", label: "إلكترونيات وهواتف", emoji: "📱" },
    { id: "أزياء وموضة", label: "أزياء وموضة", emoji: "👗" },
    { id: "عطور وتجميل", label: "عطور وتجميل", emoji: "✨" },
    { id: "مستلزمات منزلية", label: "مستلزمات منزلية", emoji: "🏡" },
    { id: "مأكولات وحلويات", label: "مأكولات وحلويات", emoji: "🍰" },
  ];

  const cities = ["كل المدن", "القاهرة", "الجيزة", "الإسكندرية", "المنصورة", "طنطا"];

  const quickPrompts = [
    "📱 هاتف أقل من 5000 ج.م في القاهرة",
    "👗 فساتين وعبايات في الإسكندرية",
    "✨ عطور وبخور ملكي أصلي",
    "🎧 سماعات وساعات ذكية عصرية",
  ];

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      let url = `/api/products?status=active`;
      if (selectedCategory !== "الكل") url += `&category=${encodeURIComponent(selectedCategory)}`;
      if (selectedCity !== "كل المدن") url += `&city=${encodeURIComponent(selectedCity)}`;
      if (searchQuery.trim()) url += `&search=${encodeURIComponent(searchQuery.trim())}`;
      if (sortBy) url += `&sort=${sortBy}`;

      const res = await fetch(url);
      const data = await res.json();
      if (data.products) {
        setProducts(data.products);
      }
    } catch (err) {
      console.error("Fetch products error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStores = async () => {
    try {
      const res = await fetch("/api/stores");
      const data = await res.json();
      if (data.stores) setStores(data.stores);
    } catch (err) {
      console.error("Fetch stores error:", err);
    }
  };

  const fetchFavorites = async () => {
    if (!token) return;
    try {
      const res = await fetch("/api/favorites", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.favorites) {
        setFavorites(data.favorites.map((f: any) => f.id));
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory, selectedCity, sortBy]);

  useEffect(() => {
    fetchStores();
    fetchFavorites();
  }, [token]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProducts();
  };

  const toggleFavorite = async (e: React.MouseEvent, productId: string) => {
    e.stopPropagation();
    if (!token) {
      // Local toggle for guest
      setFavorites(prev => 
        prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]
      );
      return;
    }

    const isFav = favorites.includes(productId);
    if (isFav) {
      setFavorites(prev => prev.filter(id => id !== productId));
      await fetch(`/api/favorites/${productId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
    } else {
      setFavorites(prev => [...prev, productId]);
      await fetch(`/api/favorites/${productId}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
    }
  };

  const handleAddToCart = (e: React.MouseEvent, prod: Product) => {
    e.stopPropagation();
    addToCart(prod, 1);
    setAddedToast(`تمت إضافة "${prod.name}" إلى السلة بنجاح`);
    setTimeout(() => setAddedToast(null), 2500);
  };

  return (
    <div className="pb-24 max-w-md mx-auto px-4 pt-3 space-y-4">
      
      {/* Toast Alert */}
      {addedToast && (
        <div className="fixed top-18 left-4 right-4 z-50 bg-blue-600 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-xl flex items-center justify-between animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span className="truncate max-w-[280px]">{addedToast}</span>
          </div>
        </div>
      )}

      {/* AI Interactive Bento Hero Card */}
      <div 
        onClick={() => onNavigateToAiChat()}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900 via-slate-900 to-indigo-950 p-5 text-white shadow-xl shadow-blue-950/20 border border-blue-800/40 cursor-pointer active:scale-[0.99] transition-all"
      >
        <div className="absolute top-0 left-0 w-36 h-36 bg-blue-500/15 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex items-start justify-between">
          <div className="space-y-1.5 max-w-[75%]">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-[11px] font-extrabold">
              <Sparkles className="w-3.5 h-3.5 text-blue-300 animate-spin" />
              <span>مساعد التسوق الذكي AI</span>
            </div>
            <h2 className="text-base font-extrabold leading-snug">
              اطلب أي منتج بالعامية.. وسوق AI هيلاقيه فوراً!
            </h2>
            <p className="text-xs text-slate-300">
              مثل: "عاوز موبايل أقل من 5000 جنيه في القاهرة"
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
            <Zap className="w-6 h-6 fill-current" />
          </div>
        </div>

        {/* Quick prompt pills */}
        <div className="mt-3.5 pt-3 border-t border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {quickPrompts.slice(0, 2).map((prompt, idx) => (
            <button
              key={idx}
              onClick={(e) => {
                e.stopPropagation();
                onNavigateToAiChat(prompt);
              }}
              className="text-[11px] px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 whitespace-nowrap text-slate-200 border border-white/10 flex items-center gap-1 transition"
            >
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Traditional Search & Filter Bento Bar */}
      <form onSubmit={handleSearchSubmit} className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن منتج، متجر، أو تصنيف..."
              className="w-full pr-10 pl-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition shadow-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => { setSearchQuery(""); fetchProducts(); }}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            )}
          </div>
          
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2.5 rounded-2xl border transition active:scale-95 flex items-center justify-center ${
              showFilters || selectedCity !== "كل المدن" || sortBy !== "featured"
                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800"
            }`}
            title="تصفية النتائج"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Collapsible Bento Filter Row */}
        {showFilters && (
          <div className="p-3.5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3 animate-in fade-in duration-150 text-xs shadow-sm">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 dark:text-slate-300">المدينة / المحافظة:</span>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {cities.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedCity(c)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-medium transition ${
                      selectedCity === c
                        ? "bg-blue-600 text-white font-bold"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-2.5">
              <span className="font-bold text-slate-700 dark:text-slate-300">الترتيب حسب:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3 py-1 rounded-xl text-[11px] outline-none font-medium"
              >
                <option value="featured">المقترح والمميز</option>
                <option value="price_asc">الأقل سعراً</option>
                <option value="price_desc">الأعلى سعراً</option>
                <option value="views">الأكثر مشاهدة</option>
              </select>
            </div>
          </div>
        )}
      </form>

      {/* Category Bento Scroll Slider */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        {categories.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all active:scale-95 ${
                isActive
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-blue-300"
              }`}
            >
              <span>{cat.emoji}</span>
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Verified Stores Bento Spotlight Slider */}
      {stores.length > 0 && selectedCategory === "الكل" && !searchQuery && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <StoreIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                متاجر موثوقة في سوق AI
              </h3>
            </div>
            <span className="text-[11px] text-blue-600 dark:text-blue-400 font-bold">
              تصفح الكل
            </span>
          </div>

          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {stores.map((store) => (
              <div
                key={store.id}
                onClick={() => onSelectStore(store)}
                className="min-w-[175px] max-w-[175px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-3 cursor-pointer active:scale-95 transition-all shadow-xs hover:shadow-sm space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={store.logo || "https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=100"}
                    alt={store.name}
                    className="w-10 h-10 rounded-2xl object-cover border border-slate-200 dark:border-slate-800"
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {store.name}
                    </h4>
                    <div className="flex items-center gap-1 text-[10px] text-amber-500 font-bold">
                      <Star className="w-3 h-3 fill-current" />
                      <span>{store.rating || 4.9}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <span>{store.city}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 font-bold text-[9px] border border-emerald-200/60 dark:border-emerald-800/60">
                    معتمد ✓
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bento Products Grid Section */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
              {searchQuery ? `نتائج البحث عن "${searchQuery}"` : "أحدث المنتجات والعروض"}
            </h3>
          </div>
          <span className="text-[11px] text-slate-500 font-medium">
            {products.length} منتج
          </span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white dark:bg-slate-900 rounded-3xl p-3 border border-slate-200 dark:border-slate-800 space-y-2.5 animate-pulse">
                <div className="w-full aspect-square bg-slate-200 dark:bg-slate-800 rounded-2xl" />
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 text-center border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <Search className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                لم نجد منتجات مطابقة لهذا البحث
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                جرب البحث بكلمات أخرى أو استعن بشات الذكاء الاصطناعي لاقتراح البدائل!
              </p>
            </div>
            <button
              onClick={() => onNavigateToAiChat(searchQuery)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md active:scale-95 transition"
            >
              <Sparkles className="w-4 h-4" />
              <span>البحث بواسطة شات AI</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {products.map((product) => {
              const isFav = favorites.includes(product.id);
              const mainImage = product.images && product.images[0] 
                ? product.images[0] 
                : "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400";

              return (
                <div
                  key={product.id}
                  onClick={() => onSelectProduct(product)}
                  className="group bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-blue-500/50 rounded-3xl overflow-hidden p-2.5 flex flex-col justify-between cursor-pointer transition-all shadow-xs hover:shadow-md active:scale-[0.98]"
                >
                  <div className="space-y-2">
                    
                    {/* Image Container with Badges */}
                    <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                      <img
                        src={mainImage}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                      />

                      {/* Favorite Heart Button */}
                      <button
                        type="button"
                        onClick={(e) => toggleFavorite(e, product.id)}
                        className={`absolute top-2 left-2 w-7 h-7 rounded-xl backdrop-blur-md flex items-center justify-center transition active:scale-90 shadow-xs ${
                          isFav
                            ? "bg-rose-500 text-white"
                            : "bg-white/85 dark:bg-slate-900/85 text-slate-700 dark:text-slate-300 hover:text-rose-500"
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? "fill-current" : ""}`} />
                      </button>

                      {/* City Badge */}
                      <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-slate-900/80 backdrop-blur-md text-white text-[9px] font-bold flex items-center gap-0.5">
                        <MapPin className="w-2.5 h-2.5 text-blue-400" />
                        <span>{product.city || product.store_city}</span>
                      </div>

                      {/* Featured Badge */}
                      {Boolean(product.featured) && (
                        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-lg bg-amber-500 text-slate-950 text-[9px] font-extrabold flex items-center gap-0.5 shadow-xs">
                          <Zap className="w-2.5 h-2.5 fill-current" />
                          <span>مميز</span>
                        </div>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="space-y-1">
                      <div className="text-[10px] text-blue-600 dark:text-blue-400 font-bold truncate">
                        {product.store_name}
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                        {product.name}
                      </h4>
                    </div>
                  </div>

                  {/* Price & Actions Bottom */}
                  <div className="pt-2.5 mt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex items-baseline justify-between">
                      <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                        {product.price.toLocaleString("ar-EG")}{" "}
                        <span className="text-[10px] font-medium text-slate-500">ج.م</span>
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {product.stock > 0 ? `متوفر (${product.stock})` : "نفذت الكمية"}
                      </span>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5">
                      {/* Direct Order Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInstantOrder(product);
                        }}
                        className="col-span-3 py-2 px-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-[11px] flex items-center justify-center gap-1 shadow-sm active:scale-95 transition"
                      >
                        <Zap className="w-3 h-3 fill-current" />
                        <span>طلب فوري</span>
                      </button>

                      {/* Add to Cart Button */}
                      <button
                        type="button"
                        onClick={(e) => handleAddToCart(e, product)}
                        className="col-span-2 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-[11px] flex items-center justify-center active:scale-95 transition"
                        title="أضف للسلة"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};
