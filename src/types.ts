export type UserRole = "buyer" | "seller" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  address?: string;
  city?: string;
  created_at: string;
  store?: Store | null;
}

export type StorePlan = "free" | "basic" | "pro";
export type StoreStatus = "pending" | "approved" | "suspended";

export interface Store {
  id: string;
  user_id: string;
  name: string;
  description: string;
  category: string;
  phone: string;
  whatsapp: string;
  address: string;
  city: string;
  logo?: string;
  cover?: string;
  status: StoreStatus;
  plan: StorePlan;
  plan_expiry?: string | null;
  extra_products: number;
  rating: number;
  reviews_count: number;
  created_at: string;
  productsCount?: number;
  maxAllowed?: number;
}

export type ProductStatus = "active" | "hidden" | "rejected";

export interface Product {
  id: string;
  store_id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  sub_category?: string;
  tags: string[];
  images: string[];
  city: string;
  status: ProductStatus;
  featured?: number;
  views?: number;
  created_at: string;
  // Joined store fields
  store_name?: string;
  store_phone?: string;
  store_whatsapp?: string;
  store_address?: string;
  store_city?: string;
  store_rating?: number;
  store_reviews_count?: number;
}

export type OrderStatus = "new" | "confirmed" | "preparing" | "shipped" | "delivered" | "cancelled";
export type PaymentMethod = "cod" | "direct_transfer";

export interface OrderItem {
  product_id: string;
  product_name: string;
  price: number;
  quantity: number;
  image?: string;
  store_id?: string;
}

export interface OrderStatusHistoryItem {
  status: OrderStatus;
  label: string;
  timestamp: string;
}

export interface Order {
  id: string;
  buyer_id: string;
  buyer_name: string;
  buyer_phone: string;
  buyer_address: string;
  buyer_city: string;
  notes?: string;
  store_id: string;
  items: OrderItem[];
  total_amount: number;
  payment_method: PaymentMethod;
  status: OrderStatus;
  seller_read: number;
  created_at: string;
  status_history: OrderStatusHistoryItem[];
  store_name?: string;
  store_phone?: string;
  store_whatsapp?: string;
  store_city?: string;
}

export type SubscriptionStatus = "pending" | "approved" | "rejected";

export interface Subscription {
  id: string;
  store_id: string;
  store_name: string;
  seller_name: string;
  seller_phone: string;
  plan: StorePlan | "extra";
  amount: number;
  extra_count: number;
  instapay_reference: string;
  receipt_image: string;
  status: SubscriptionStatus;
  notes?: string;
  created_at: string;
  reviewed_at?: string;
}

export interface PlanInfo {
  id: StorePlan;
  name: string;
  price: number;
  period: string;
  maxProducts: number;
  badge: string;
  isPopular?: boolean;
  features: string[];
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
  products?: Product[];
  suggestedPrompts?: string[];
  filterContext?: {
    category?: string;
    maxPrice?: number;
    city?: string;
  };
}

export interface CartItem {
  product: Product;
  quantity: number;
}
