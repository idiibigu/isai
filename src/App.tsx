import React, { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { ThemeProvider } from "./context/ThemeContext";
import { Navbar } from "./components/Navbar";
import { BottomNav } from "./components/BottomNav";
import { HomeView } from "./components/HomeView";
import { AiChatView } from "./components/AiChatView";
import { OrdersView } from "./components/OrdersView";
import { SellerDashboard } from "./components/SellerDashboard";
import { AdminDashboard } from "./components/AdminDashboard";
import { ProfileView } from "./components/ProfileView";
import { ProductDetailModal } from "./components/ProductDetailModal";
import { CheckoutModal } from "./components/CheckoutModal";
import { OrderReceiptModal } from "./components/OrderReceiptModal";
import { CartDrawer } from "./components/CartDrawer";
import { AuthModal } from "./components/AuthModal";
import { PwaInstallBanner } from "./components/PwaInstallBanner";
import { Product, Store, Order } from "./types";

function MainAppShell() {
  const { user } = useAuth();
  
  // Navigation
  const [activeTab, setActiveTab] = useState<string>("home");
  const [aiChatInitialPrompt, setAiChatInitialPrompt] = useState<string | undefined>(undefined);

  // Modals & Drawers
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [instantOrderProduct, setInstantOrderProduct] = useState<Product | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<Order | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Unread orders badge for sellers
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user?.role === "admin") {
      setActiveTab("profile");
    }
  }, [user?.role]);

  useEffect(() => {
    if (user?.role === "seller") {
      fetch("/api/orders/store", {
        headers: { Authorization: `Bearer ${localStorage.getItem("souq_token")}` }
      })
        .then(res => res.json())
        .then(data => {
          if (data.orders) {
            const count = data.orders.filter((o: Order) => o.status === "new").length;
            setUnreadCount(count);
          }
        })
        .catch(console.error);
    }
  }, [user]);

  const handleNavigateToAiChat = (initialPrompt?: string) => {
    setAiChatInitialPrompt(initialPrompt);
    setActiveTab("ai_chat");
  };

  const handleInstantOrder = (product: Product) => {
    setSelectedProduct(null);
    setInstantOrderProduct(product);
    setIsCheckoutOpen(true);
  };

  const handleProceedCartCheckout = () => {
    setInstantOrderProduct(null);
    setIsCheckoutOpen(true);
  };

  const handleOrderSuccess = (order: Order) => {
    setIsCheckoutOpen(false);
    setSelectedReceiptOrder(order);
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case "home":
        return (
          <HomeView
            onSelectProduct={(p) => setSelectedProduct(p)}
            onInstantOrder={handleInstantOrder}
            onNavigateToAiChat={handleNavigateToAiChat}
            onSelectStore={(st) => {
              // Can filter products by this store or navigate
              setActiveTab("home");
            }}
          />
        );

      case "ai_chat":
        return (
          <AiChatView
            initialPrompt={aiChatInitialPrompt}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onInstantOrder={handleInstantOrder}
          />
        );

      case "orders":
        return (
          <OrdersView
            onSelectOrder={(order) => setSelectedReceiptOrder(order)}
            onNavigateHome={() => setActiveTab("home")}
          />
        );

      case "profile":
        if (user?.role === "seller") {
          return <SellerDashboard />;
        }
        if (user?.role === "admin") {
          return <AdminDashboard />;
        }
        return (
          <ProfileView
            onOpenAuth={() => setIsAuthOpen(true)}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        );

      default:
        return (
          <HomeView
            onSelectProduct={(p) => setSelectedProduct(p)}
            onInstantOrder={handleInstantOrder}
            onNavigateToAiChat={handleNavigateToAiChat}
            onSelectStore={() => {}}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-600 selection:text-white transition-colors">
      
      {/* Mobile PWA install prompt banner */}
      <PwaInstallBanner />

      {/* Mobile Shell Wrapper with Bento Container Framing */}
      <div className="max-w-md mx-auto min-h-screen bg-slate-50 dark:bg-slate-900 shadow-2xl border-x border-slate-200/80 dark:border-slate-800/80 relative flex flex-col">
        
        {/* Sticky Top Navbar */}
        <Navbar
          onOpenCart={() => setIsCartOpen(true)}
          onOpenAuth={() => setIsAuthOpen(true)}
          onNavigateTab={(tab) => setActiveTab(tab)}
          activeTab={activeTab}
        />

        {/* Main Dynamic View */}
        <main className="flex-1">
          {renderActiveView()}
        </main>

        {/* Fixed Mobile Bottom Navigation */}
        <BottomNav
          activeTab={activeTab}
          onTabChange={(tab) => {
            setAiChatInitialPrompt(undefined);
            setActiveTab(tab);
          }}
          unreadOrdersCount={unreadCount}
        />

      </div>

      {/* MODALS & DRAWERS */}
      
      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onInstantOrder={handleInstantOrder}
      />

      {/* Checkout / Order Confirmation Modal */}
      {isCheckoutOpen && (
        <CheckoutModal
          instantProduct={instantOrderProduct}
          onClose={() => {
            setIsCheckoutOpen(false);
            setInstantOrderProduct(null);
          }}
          onOrderSuccess={handleOrderSuccess}
        />
      )}

      {/* Order Digital Receipt Modal */}
      <OrderReceiptModal
        order={selectedReceiptOrder}
        onClose={() => setSelectedReceiptOrder(null)}
      />

      {/* Shopping Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onProceedCheckout={handleProceedCartCheckout}
      />

      {/* Auth / Register Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CartProvider>
          <MainAppShell />
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
