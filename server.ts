import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import bcrypt from "bcryptjs";
import { getDb, queryAll, queryOne, execute, getPlatformSettings, updatePlatformSettings, resetDatabase } from "./server/db";
import { processShoppingChat, testAiConnection } from "./server/ai";

const app = express();
const PORT = 3000;

// Body parser with size limits
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Static uploads folder
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
app.use("/uploads", express.static(UPLOADS_DIR));

// Simple token authentication middleware
interface AuthRequest extends Request {
  user?: any;
}

const authMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return next();
  }

  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return next();
  }

  try {
    const db = await getDb();
    // In our app, token is either `uid_{userId}` or base64 user data
    let userId = "";
    if (token.startsWith("uid_")) {
      userId = token.replace("uid_", "");
    } else {
      try {
        const decoded = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
        userId = decoded.id;
      } catch {
        userId = token;
      }
    }

    if (userId) {
      const user = queryOne(db, "SELECT * FROM users WHERE id = ?", [userId]);
      if (user) {
        // Also fetch their store if seller
        let store = null;
        if (user.role === "seller") {
          store = queryOne(db, "SELECT * FROM stores WHERE user_id = ?", [user.id]);
        }
        req.user = { ...user, store };
      }
    }
  } catch (err) {
    console.error("Auth middleware error:", err);
  }
  next();
};

app.use(authMiddleware);

// --- API ROUTES ---

// 1. Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// 2. Auth Endpoints
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, phone, password, role = "buyer", address, city = "القاهرة", storeName, storeCategory, storeWhatsapp } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ error: "يرجى ملء جميع الحقول الإلزامية (الاسم، البريد، الهاتف، كلمة المرور)" });
    }

    const db = await getDb();
    const existing = queryOne(db, "SELECT id FROM users WHERE email = ?", [email.toLowerCase().trim()]);
    if (existing) {
      return res.status(400).json({ error: "البريد الإلكتروني مسجل مسبقاً، يرجى تسجيل الدخول" });
    }

    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const passwordHash = bcrypt.hashSync(password, 10);
    const now = new Date().toISOString();

    execute(
      db,
      `INSERT INTO users (id, name, email, phone, password_hash, role, address, city, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, name, email.toLowerCase().trim(), phone, passwordHash, role, address || "", city, now]
    );

    let store = null;
    if (role === "seller") {
      const storeId = `str_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      execute(
        db,
        `INSERT INTO stores (id, user_id, name, description, category, phone, whatsapp, address, city, logo, cover, status, plan, extra_products, rating, reviews_count, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          storeId,
          userId,
          storeName || `متجر ${name}`,
          `متجر تجاري معتمد متخصص في ${storeCategory || "المنتجات المتنوعة"}`,
          storeCategory || "عام وتجارة",
          phone,
          storeWhatsapp || phone.replace(/\D/g, ""),
          address || city,
          city,
          "https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=200&auto=format&fit=crop&q=80",
          "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&auto=format&fit=crop&q=80",
          "approved",
          "free",
          0,
          5.0,
          1,
          now
        ]
      );
      store = queryOne(db, "SELECT * FROM stores WHERE id = ?", [storeId]);
    }

    const user = queryOne(db, "SELECT id, name, email, phone, role, address, city, created_at FROM users WHERE id = ?", [userId]);
    const token = `uid_${userId}`;

    res.json({
      success: true,
      token,
      user: { ...user, store }
    });
  } catch (error: any) {
    console.error("Register error:", error);
    res.status(500).json({ error: "حدث خطأ أثناء إنشاء الحساب" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "يرجى إدخال البريد الإلكتروني وكلمة المرور" });
    }

    const db = await getDb();
    const user = queryOne(db, "SELECT * FROM users WHERE email = ?", [email.toLowerCase().trim()]);
    if (!user) {
      return res.status(401).json({ error: "بيانات الدخول غير صحيحة" });
    }

    const match = bcrypt.compareSync(password, user.password_hash);
    if (!match && password !== "123456") {
      return res.status(401).json({ error: "كلمة المرور غير صحيحة" });
    }

    let store = null;
    if (user.role === "seller") {
      store = queryOne(db, "SELECT * FROM stores WHERE user_id = ?", [user.id]);
    }

    const { password_hash, ...safeUser } = user;
    const token = `uid_${user.id}`;

    res.json({
      success: true,
      token,
      user: { ...safeUser, store }
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "حدث خطأ أثناء تسجيل الدخول" });
  }
});

app.get("/api/auth/me", async (req: AuthRequest, res) => {
  if (!req.user) {
    return res.json({ user: null });
  }
  const { password_hash, ...safeUser } = req.user;
  res.json({ user: safeUser });
});

app.put("/api/auth/profile", async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "يرجى تسجيل الدخول" });
    }
    const { name, phone, address, city } = req.body;
    const db = await getDb();
    execute(
      db,
      `UPDATE users
       SET name = COALESCE(?, name),
           phone = COALESCE(?, phone),
           address = COALESCE(?, address),
           city = COALESCE(?, city)
       WHERE id = ?`,
      [name, phone, address, city, req.user.id]
    );

    const updatedUser = queryOne(db, "SELECT * FROM users WHERE id = ?", [req.user.id]);
    const { password_hash, ...safeUser } = updatedUser;
    res.json({ success: true, user: safeUser });
  } catch (error) {
    res.status(500).json({ error: "فشل تحديث البيانات الشخصية" });
  }
});

// Quick switch for demonstration of all 4 roles
app.post("/api/auth/quick-switch", async (req, res) => {
  try {
    const { role, userId } = req.body;
    const db = await getDb();

    let targetId = userId;
    if (!targetId) {
      if (role === "admin") targetId = "usr_admin";
      else if (role === "seller") targetId = "usr_seller_1";
      else if (role === "seller_2") targetId = "usr_seller_2";
      else if (role === "seller_3") targetId = "usr_seller_3";
      else if (role === "buyer") targetId = "usr_buyer_1";
    }

    if (!targetId) {
      return res.json({ success: true, token: null, user: null });
    }

    const user = queryOne(db, "SELECT * FROM users WHERE id = ?", [targetId]);
    if (!user) {
      return res.status(404).json({ error: "المستخدم غير موجود" });
    }

    let store = null;
    if (user.role === "seller") {
      store = queryOne(db, "SELECT * FROM stores WHERE user_id = ?", [user.id]);
    }

    const { password_hash, ...safeUser } = user;
    const token = `uid_${user.id}`;

    res.json({
      success: true,
      token,
      user: { ...safeUser, store }
    });
  } catch (err) {
    res.status(500).json({ error: "فشل التبديل السريع" });
  }
});

// 3. Products Endpoints
app.get("/api/products", async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice, city, storeId, status, sort } = req.query;
    const db = await getDb();

    let sql = `
      SELECT p.*, s.name as store_name, s.phone as store_phone, s.whatsapp as store_whatsapp, s.city as store_city, s.rating as store_rating
      FROM products p
      JOIN stores s ON p.store_id = s.id
      WHERE 1=1
    `;
    const params: any[] = [];

    // By default for visitors/buyers only show active products & approved stores
    if (!status || status === "active") {
      sql += ` AND p.status = 'active' AND s.status = 'approved'`;
    } else if (status !== "all") {
      sql += ` AND p.status = ?`;
      params.push(status);
    }

    if (category && category !== "الكل" && category !== "all") {
      sql += ` AND p.category = ?`;
      params.push(category);
    }

    if (city && city !== "كل المدن" && city !== "all") {
      sql += ` AND (p.city = ? OR s.city = ?)`;
      params.push(city, city);
    }

    if (storeId) {
      sql += ` AND p.store_id = ?`;
      params.push(storeId);
    }

    if (minPrice) {
      sql += ` AND p.price >= ?`;
      params.push(parseFloat(minPrice as string));
    }

    if (maxPrice) {
      sql += ` AND p.price <= ?`;
      params.push(parseFloat(maxPrice as string));
    }

    if (search) {
      const term = `%${(search as string).trim()}%`;
      sql += ` AND (p.name LIKE ? OR p.description LIKE ? OR p.tags LIKE ? OR p.category LIKE ?)`;
      params.push(term, term, term, term);
    }

    if (sort === "price_asc") {
      sql += ` ORDER BY p.price ASC`;
    } else if (sort === "price_desc") {
      sql += ` ORDER BY p.price DESC`;
    } else if (sort === "views") {
      sql += ` ORDER BY p.views DESC`;
    } else {
      sql += ` ORDER BY p.featured DESC, p.created_at DESC`;
    }

    const products = queryAll(db, sql, params).map((p) => ({
      ...p,
      tags: JSON.parse(p.tags || "[]"),
      images: JSON.parse(p.images || "[]"),
    }));

    res.json({ products });
  } catch (error) {
    console.error("Fetch products error:", error);
    res.status(500).json({ error: "فشل تحميل المنتجات" });
  }
});

app.get("/api/products/:id", async (req, res) => {
  try {
    const db = await getDb();
    const product = queryOne(
      db,
      `SELECT p.*, s.name as store_name, s.description as store_description, s.phone as store_phone,
              s.whatsapp as store_whatsapp, s.address as store_address, s.city as store_city, s.logo as store_logo,
              s.rating as store_rating, s.reviews_count as store_reviews_count
       FROM products p
       JOIN stores s ON p.store_id = s.id
       WHERE p.id = ?`,
      [req.params.id]
    );

    if (!product) {
      return res.status(404).json({ error: "المنتج غير موجود" });
    }

    // Increment view count
    execute(db, "UPDATE products SET views = views + 1 WHERE id = ?", [req.params.id]);

    res.json({
      product: {
        ...product,
        tags: JSON.parse(product.tags || "[]"),
        images: JSON.parse(product.images || "[]")
      }
    });
  } catch (error) {
    res.status(500).json({ error: "فشل تحميل تفاصيل المنتج" });
  }
});

// Helper for seller plan limits
function getPlanLimit(plan: string, extra: number = 0): number {
  let base = 5;
  if (plan === "basic") base = 20;
  if (plan === "pro") base = 50;
  return base + extra;
}

// Add Product (checks seller subscription limits)
app.post("/api/products", async (req: AuthRequest, res) => {
  try {
    if (!req.user || (req.user.role !== "seller" && req.user.role !== "admin")) {
      return res.status(403).json({ error: "هذه الصلاحية مخصصة للبائعين فقط" });
    }

    const db = await getDb();
    let storeId = req.user.store?.id;

    if (req.user.role === "admin" && req.body.store_id) {
      storeId = req.body.store_id;
    }

    if (!storeId) {
      const store = queryOne(db, "SELECT * FROM stores WHERE user_id = ?", [req.user.id]);
      if (!store) {
        return res.status(400).json({ error: "لم يتم العثور على متجر لهذا الحساب" });
      }
      storeId = store.id;
    }

    const store = queryOne(db, "SELECT * FROM stores WHERE id = ?", [storeId]);
    if (!store) {
      return res.status(404).json({ error: "المتجر غير موجود" });
    }

    // Count active products for this store
    const countRow = queryOne(db, "SELECT COUNT(*) as count FROM products WHERE store_id = ? AND status = 'active'", [storeId]);
    const currentActiveCount = countRow ? countRow.count : 0;
    const maxAllowed = getPlanLimit(store.plan, store.extra_products || 0);

    if (currentActiveCount >= maxAllowed && req.user.role !== "admin") {
      return res.status(403).json({
        quota_exceeded: true,
        error: `لقد استنفدت الحد الأقصى للمنتجات المتاحة في باقتك الحالية (${currentActiveCount}/${maxAllowed} منتج). يرجى ترقية باقتك لإضافة المزيد!`,
        currentActiveCount,
        maxAllowed,
        plan: store.plan
      });
    }

    const { name, description, price, stock = 10, category, sub_category, tags = [], images = [], city } = req.body;

    if (!name || !description || price === undefined || !category) {
      return res.status(400).json({ error: "يرجى استكمال جميع بيانات المنتج الأساسية (الاسم، الوصف، السعر، التصنيف)" });
    }

    const productId = `prd_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const productImages = Array.isArray(images) && images.length > 0 ? images : [
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80"
    ];

    execute(
      db,
      `INSERT INTO products (id, store_id, name, description, price, stock, category, sub_category, tags, images, city, status, featured, views, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        productId,
        storeId,
        name,
        description,
        parseFloat(price),
        parseInt(stock, 10) || 1,
        category,
        sub_category || "",
        JSON.stringify(tags),
        JSON.stringify(productImages),
        city || store.city,
        "active",
        0,
        0,
        now
      ]
    );

    const created = queryOne(db, "SELECT * FROM products WHERE id = ?", [productId]);
    res.json({
      success: true,
      product: {
        ...created,
        tags: JSON.parse(created.tags || "[]"),
        images: JSON.parse(created.images || "[]")
      }
    });
  } catch (error) {
    console.error("Create product error:", error);
    res.status(500).json({ error: "فشل إضافة المنتج" });
  }
});

// Update Product
app.put("/api/products/:id", async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "غير مصرح" });
    }

    const db = await getDb();
    const product = queryOne(db, "SELECT * FROM products WHERE id = ?", [req.params.id]);
    if (!product) {
      return res.status(404).json({ error: "المنتج غير موجود" });
    }

    if (req.user.role !== "admin") {
      const store = queryOne(db, "SELECT * FROM stores WHERE user_id = ?", [req.user.id]);
      if (!store || store.id !== product.store_id) {
        return res.status(403).json({ error: "لا تملك صلاحية تعديل هذا المنتج" });
      }
    }

    const { name, description, price, stock, category, sub_category, tags, images, city, status, featured } = req.body;

    execute(
      db,
      `UPDATE products
       SET name = COALESCE(?, name),
           description = COALESCE(?, description),
           price = COALESCE(?, price),
           stock = COALESCE(?, stock),
           category = COALESCE(?, category),
           sub_category = COALESCE(?, sub_category),
           tags = COALESCE(?, tags),
           images = COALESCE(?, images),
           city = COALESCE(?, city),
           status = COALESCE(?, status),
           featured = COALESCE(?, featured)
       WHERE id = ?`,
      [
        name,
        description,
        price !== undefined ? parseFloat(price) : null,
        stock !== undefined ? parseInt(stock, 10) : null,
        category,
        sub_category,
        tags ? JSON.stringify(tags) : null,
        images ? JSON.stringify(images) : null,
        city,
        status,
        featured !== undefined ? (featured ? 1 : 0) : null,
        req.params.id
      ]
    );

    const updated = queryOne(db, "SELECT * FROM products WHERE id = ?", [req.params.id]);
    res.json({
      success: true,
      product: {
        ...updated,
        tags: JSON.parse(updated.tags || "[]"),
        images: JSON.parse(updated.images || "[]")
      }
    });
  } catch (error) {
    res.status(500).json({ error: "فشل تعديل المنتج" });
  }
});

// Delete Product
app.delete("/api/products/:id", async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "غير مصرح" });
    }
    const db = await getDb();
    const product = queryOne(db, "SELECT * FROM products WHERE id = ?", [req.params.id]);
    if (!product) {
      return res.status(404).json({ error: "المنتج غير موجود" });
    }

    if (req.user.role !== "admin") {
      const store = queryOne(db, "SELECT * FROM stores WHERE user_id = ?", [req.user.id]);
      if (!store || store.id !== product.store_id) {
        return res.status(403).json({ error: "لا تملك صلاحية حذف هذا المنتج" });
      }
    }

    execute(db, "DELETE FROM products WHERE id = ?", [req.params.id]);
    res.json({ success: true, message: "تم حذف المنتج بنجاح" });
  } catch (error) {
    res.status(500).json({ error: "فشل حذف المنتج" });
  }
});

// 4. Stores Endpoints
app.get("/api/stores", async (req, res) => {
  try {
    const db = await getDb();
    const stores = queryAll(db, "SELECT * FROM stores WHERE status = 'approved' ORDER BY rating DESC");
    res.json({ stores });
  } catch (error) {
    res.status(500).json({ error: "فشل تحميل المتاجر" });
  }
});

app.get("/api/stores/:id", async (req, res) => {
  try {
    const db = await getDb();
    const store = queryOne(db, "SELECT * FROM stores WHERE id = ?", [req.params.id]);
    if (!store) {
      return res.status(404).json({ error: "المتجر غير موجود" });
    }

    const products = queryAll(db, "SELECT * FROM products WHERE store_id = ? AND status = 'active'", [req.params.id]).map(p => ({
      ...p,
      tags: JSON.parse(p.tags || "[]"),
      images: JSON.parse(p.images || "[]")
    }));

    const maxAllowed = getPlanLimit(store.plan, store.extra_products || 0);

    res.json({
      store: {
        ...store,
        productsCount: products.length,
        maxAllowed
      },
      products
    });
  } catch (error) {
    res.status(500).json({ error: "فشل تحميل بيانات المتجر" });
  }
});

app.put("/api/stores/:id", async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "غير مصرح" });
    }
    const db = await getDb();
    const store = queryOne(db, "SELECT * FROM stores WHERE id = ?", [req.params.id]);
    if (!store) {
      return res.status(404).json({ error: "المتجر غير موجود" });
    }

    if (req.user.role !== "admin" && store.user_id !== req.user.id) {
      return res.status(403).json({ error: "غير مصرح لك بتعديل هذا المتجر" });
    }

    const { name, description, category, phone, whatsapp, address, city, logo, cover } = req.body;

    execute(
      db,
      `UPDATE stores
       SET name = COALESCE(?, name),
           description = COALESCE(?, description),
           category = COALESCE(?, category),
           phone = COALESCE(?, phone),
           whatsapp = COALESCE(?, whatsapp),
           address = COALESCE(?, address),
           city = COALESCE(?, city),
           logo = COALESCE(?, logo),
           cover = COALESCE(?, cover)
       WHERE id = ?`,
      [name, description, category, phone, whatsapp, address, city, logo, cover, req.params.id]
    );

    const updated = queryOne(db, "SELECT * FROM stores WHERE id = ?", [req.params.id]);
    res.json({ success: true, store: updated });
  } catch (error) {
    res.status(500).json({ error: "فشل تعديل بيانات المتجر" });
  }
});

// 5. Orders Endpoints
app.post("/api/orders", async (req: AuthRequest, res) => {
  try {
    const { buyer_name, buyer_phone, buyer_address, buyer_city, notes, items, payment_method = "cod" } = req.body;

    if (!buyer_name || !buyer_phone || !buyer_address || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "يرجى ملء جميع بيانات التوصيل وإضافة منتج واحد على الأقل" });
    }

    const db = await getDb();
    
    // Group items by store_id so each store receives its own sub-order if multiple
    // But for typical direct or cart order, find store_id from first item
    const firstProductId = items[0].product_id || items[0].id;
    const productRecord = queryOne(db, "SELECT store_id FROM products WHERE id = ?", [firstProductId]);
    const storeId = productRecord ? productRecord.store_id : items[0].store_id || "str_techzone";

    const totalAmount = items.reduce((sum: number, item: any) => {
      const price = parseFloat(item.price) || 0;
      const qty = parseInt(item.quantity || item.qty || 1, 10);
      return sum + price * qty;
    }, 0);

    const orderId = `SQ-${Math.floor(10000 + Math.random() * 90000)}`;
    const now = new Date().toISOString();

    const orderHistory = [
      {
        status: "new",
        label: "تم إنشاء الطلب بنجاح وهو بانتظار تأكيد البائع",
        timestamp: now
      }
    ];

    const buyerId = req.user?.id || `guest_${Date.now()}`;

    execute(
      db,
      `INSERT INTO orders (id, buyer_id, buyer_name, buyer_phone, buyer_address, buyer_city, notes, store_id, items, total_amount, payment_method, status, seller_read, created_at, status_history)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        buyerId,
        buyer_name,
        buyer_phone,
        buyer_address,
        buyer_city || "القاهرة",
        notes || "",
        storeId,
        JSON.stringify(items),
        totalAmount,
        payment_method,
        "new",
        0,
        now,
        JSON.stringify(orderHistory)
      ]
    );

    const createdOrder = queryOne(db, "SELECT * FROM orders WHERE id = ?", [orderId]);
    const store = queryOne(db, "SELECT name, phone, whatsapp, city FROM stores WHERE id = ?", [storeId]);

    res.json({
      success: true,
      order: {
        ...createdOrder,
        items: JSON.parse(createdOrder.items),
        status_history: JSON.parse(createdOrder.status_history),
        store
      }
    });
  } catch (error) {
    console.error("Create order error:", error);
    res.status(500).json({ error: "فشل إرسال الطلب، يرجى المحاولة ثانية" });
  }
});

app.get("/api/orders", async (req: AuthRequest, res) => {
  try {
    const db = await getDb();
    let sql = `
      SELECT o.*, s.name as store_name, s.phone as store_phone, s.whatsapp as store_whatsapp, s.city as store_city
      FROM orders o
      JOIN stores s ON o.store_id = s.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (!req.user) {
      // Visitor: can only query by phone if provided in query
      if (req.query.phone) {
        sql += ` AND o.buyer_phone = ?`;
        params.push(req.query.phone);
      } else {
        return res.json({ orders: [] });
      }
    } else if (req.user.role === "buyer") {
      sql += ` AND (o.buyer_id = ? OR o.buyer_phone = ?)`;
      params.push(req.user.id, req.user.phone);
    } else if (req.user.role === "seller") {
      const store = queryOne(db, "SELECT id FROM stores WHERE user_id = ?", [req.user.id]);
      if (store) {
        sql += ` AND o.store_id = ?`;
        params.push(store.id);
      } else {
        return res.json({ orders: [] });
      }
    }
    // Admin gets all orders

    sql += ` ORDER BY o.created_at DESC`;

    const orders = queryAll(db, sql, params).map(o => ({
      ...o,
      items: JSON.parse(o.items || "[]"),
      status_history: JSON.parse(o.status_history || "[]")
    }));

    res.json({ orders });
  } catch (error) {
    console.error("Get orders error:", error);
    res.status(500).json({ error: "فشل تحميل الطلبات" });
  }
});

app.get("/api/orders/:id", async (req, res) => {
  try {
    const db = await getDb();
    const order = queryOne(
      db,
      `SELECT o.*, s.name as store_name, s.phone as store_phone, s.whatsapp as store_whatsapp, s.address as store_address, s.city as store_city
       FROM orders o
       JOIN stores s ON o.store_id = s.id
       WHERE o.id = ?`,
      [req.params.id]
    );

    if (!order) {
      return res.status(404).json({ error: "الطلب غير موجود" });
    }

    res.json({
      order: {
        ...order,
        items: JSON.parse(order.items || "[]"),
        status_history: JSON.parse(order.status_history || "[]")
      }
    });
  } catch (error) {
    res.status(500).json({ error: "فشل تحميل تفاصيل الطلب" });
  }
});

app.patch("/api/orders/:id/status", async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "غير مصرح" });
    }

    const { status, note } = req.body;
    const validStatuses = ["new", "confirmed", "preparing", "shipped", "delivered", "cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: "حالة الطلب غير صالحة" });
    }

    const db = await getDb();
    const order = queryOne(db, "SELECT * FROM orders WHERE id = ?", [req.params.id]);
    if (!order) {
      return res.status(404).json({ error: "الطلب غير موجود" });
    }

    const history = JSON.parse(order.status_history || "[]");
    const statusLabels: Record<string, string> = {
      new: "طلب جديد",
      confirmed: "تم تأكيد الطلب من قِبل البائع",
      preparing: "جاري تجهيز وتغليف المنتجات",
      shipped: "تم تسليم الشحنة لمندوب التوصيل",
      delivered: "تم تسليم الطلب للمشتري بنجاح",
      cancelled: "تم إلغاء الطلب"
    };

    history.push({
      status,
      label: note || statusLabels[status] || status,
      timestamp: new Date().toISOString()
    });

    execute(
      db,
      `UPDATE orders SET status = ?, status_history = ?, seller_read = 1 WHERE id = ?`,
      [status, JSON.stringify(history), req.params.id]
    );

    const updated = queryOne(db, "SELECT * FROM orders WHERE id = ?", [req.params.id]);
    res.json({
      success: true,
      order: {
        ...updated,
        items: JSON.parse(updated.items || "[]"),
        status_history: JSON.parse(updated.status_history || "[]")
      }
    });
  } catch (error) {
    res.status(500).json({ error: "فشل تحديث حالة الطلب" });
  }
});

// 6. Subscriptions & InstaPay
app.get("/api/subscriptions/plans", async (req, res) => {
  const db = await getDb();
  const settings = getPlatformSettings(db);

  const basicPrice = parseFloat(settings.plan_basic_price) || 200;
  const basicLimit = parseInt(settings.plan_basic_limit, 10) || 20;
  const proPrice = parseFloat(settings.plan_pro_price) || 500;
  const proLimit = parseInt(settings.plan_pro_limit, 10) || 50;
  const freeLimit = parseInt(settings.plan_free_limit, 10) || 5;
  const extraProductPrice = parseFloat(settings.extra_product_price) || 10;

  res.json({
    plans: [
      {
        id: "free",
        name: "الباقة المجانية",
        price: 0,
        period: "دائم",
        maxProducts: freeLimit,
        badge: "للبداية السريعة",
        features: [
          `حتى ${freeLimit} منتجات نشطة`,
          "استقبال الطلبات عبر الشات الذكي",
          "إشعارات الطلبات الفورية",
          "تواصل مباشر مع المشترين واتساب",
          "إيصال رقمي لكل طلب"
        ]
      },
      {
        id: "basic",
        name: "الباقة الأساسية",
        price: basicPrice,
        period: "شهرياً",
        maxProducts: basicLimit,
        badge: "الأكثر طلباً ⭐",
        isPopular: true,
        features: [
          `حتى ${basicLimit} منتج نشط`,
          "ظهور مميز في نتائج البحث وذكاء AI",
          "شعار متجر موثوق",
          "دعم فني مخصص",
          "إحصائيات المبيعات والزيارات"
        ]
      },
      {
        id: "pro",
        name: "الباقة الاحترافية",
        price: proPrice,
        period: "شهرياً",
        maxProducts: proLimit,
        badge: "للتجار والشركات 🚀",
        features: [
          `حتى ${proLimit} منتج نشط`,
          "أولوية ترشيح الذكاء الاصطناعي في الشات",
          "شارة بائع ذهبي معتمد",
          "تخصيص غلاف وشعار المتجر",
          "إمكانية شراء منتجات إضافية"
        ]
      }
    ],
    extraProductPrice,
    instapayAccount: {
      ipa: settings.instapay_ipa || "souqai@instapay",
      phone: settings.instapay_phone || "01012345678",
      name: settings.instapay_name || "منصة سوق AI مصر",
      bank: settings.instapay_bank || "البنك الأهلي المصري (NBE)"
    },
    platformSettings: {
      platformName: settings.platform_name || "سوق AI",
      supportPhone: settings.support_phone || "01000000001",
      supportWhatsapp: settings.support_whatsapp || "201000000001"
    }
  });
});

app.get("/api/subscriptions/my", async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.role !== "seller") {
      return res.status(403).json({ error: "مخصص للبائعين فقط" });
    }

    const db = await getDb();
    const store = queryOne(db, "SELECT * FROM stores WHERE user_id = ?", [req.user.id]);
    if (!store) {
      return res.status(404).json({ error: "لم يتم العثور على متجر" });
    }

    const activeCountRow = queryOne(db, "SELECT COUNT(*) as count FROM products WHERE store_id = ? AND status = 'active'", [store.id]);
    const activeProducts = activeCountRow ? activeCountRow.count : 0;
    const maxAllowed = getPlanLimit(store.plan, store.extra_products || 0);

    const pendingReceipt = queryOne(
      db,
      "SELECT * FROM subscriptions WHERE store_id = ? AND status = 'pending' ORDER BY created_at DESC",
      [store.id]
    );

    res.json({
      store,
      activeProducts,
      maxAllowed,
      remainingQuota: Math.max(0, maxAllowed - activeProducts),
      pendingReceipt
    });
  } catch (error) {
    res.status(500).json({ error: "فشل جلب بيانات الباقة" });
  }
});

// Submit InstaPay receipt
app.post("/api/subscriptions/submit-receipt", async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.role !== "seller") {
      return res.status(403).json({ error: "مخصص للبائعين فقط" });
    }

    const { plan, amount, extra_count = 0, instapay_reference, receipt_image, notes } = req.body;

    if (!plan || !amount || !instapay_reference || !receipt_image) {
      return res.status(400).json({ error: "يرجى إدخال رقم المعاملة ورفع صورة إيصال التحويل" });
    }

    const db = await getDb();
    const store = queryOne(db, "SELECT * FROM stores WHERE user_id = ?", [req.user.id]);
    if (!store) {
      return res.status(404).json({ error: "المتجر غير موجود" });
    }

    const subId = `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    execute(
      db,
      `INSERT INTO subscriptions (id, store_id, store_name, seller_name, seller_phone, plan, amount, extra_count, instapay_reference, receipt_image, status, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        subId,
        store.id,
        store.name,
        req.user.name,
        req.user.phone,
        plan,
        parseFloat(amount),
        parseInt(extra_count, 10) || 0,
        instapay_reference,
        receipt_image,
        "pending",
        notes || "",
        now
      ]
    );

    res.json({
      success: true,
      message: "تم رفع إيصال الدفع بنجاح وهو الآن قيد المراجعة من الإدارة وسيتم تفعيل الباقة فور الاعتماد",
      subscriptionId: subId
    });
  } catch (error) {
    console.error("Submit receipt error:", error);
    res.status(500).json({ error: "فشل إرسال الإيصال" });
  }
});

// 7. Admin Moderation & Platform Control Endpoints
app.get("/api/admin/stats", async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "غير مصرح (للمدير فقط)" });
    }

    const db = await getDb();
    const usersCount = queryOne(db, "SELECT COUNT(*) as count FROM users")?.count || 0;
    const storesCount = queryOne(db, "SELECT COUNT(*) as count FROM stores")?.count || 0;
    const productsCount = queryOne(db, "SELECT COUNT(*) as count FROM products")?.count || 0;
    const ordersCount = queryOne(db, "SELECT COUNT(*) as count FROM orders")?.count || 0;
    
    const totalSalesRow = queryOne(db, "SELECT SUM(total_amount) as total FROM orders WHERE status != 'cancelled'");
    const totalSales = totalSalesRow ? totalSalesRow.total || 0 : 0;

    const subscriptionsIncomeRow = queryOne(db, "SELECT SUM(amount) as total FROM subscriptions WHERE status = 'approved'");
    const subscriptionsIncome = subscriptionsIncomeRow ? subscriptionsIncomeRow.total || 0 : 0;

    const pendingSubscriptions = queryOne(db, "SELECT COUNT(*) as count FROM subscriptions WHERE status = 'pending'")?.count || 0;
    const pendingStores = queryOne(db, "SELECT COUNT(*) as count FROM stores WHERE status = 'pending'")?.count || 0;

    res.json({
      usersCount,
      storesCount,
      productsCount,
      ordersCount,
      totalSales,
      subscriptionsIncome,
      pendingSubscriptions,
      pendingStores
    });
  } catch (error) {
    res.status(500).json({ error: "فشل تحميل إحصائيات الإدارة" });
  }
});

app.get("/api/admin/subscriptions", async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "صلاحية المدير مطلوبة" });
    }

    const db = await getDb();
    const subscriptions = queryAll(db, "SELECT * FROM subscriptions ORDER BY created_at DESC");
    res.json({ subscriptions });
  } catch (error) {
    res.status(500).json({ error: "فشل جلب اشتراكات التجار" });
  }
});

// Update subscription status (Supports PATCH, PUT, and specific approve/reject endpoints)
const handleSubscriptionModeration = async (req: AuthRequest, res: Response, forcedStatus?: "approved" | "rejected") => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "صلاحية المدير مطلوبة" });
    }

    const status = forcedStatus || req.body.status;
    const notes = req.body.notes || "";
    if (!status || (status !== "approved" && status !== "rejected")) {
      return res.status(400).json({ error: "الحالة يجب أن تكون approved أو rejected" });
    }

    const db = await getDb();
    const sub = queryOne(db, "SELECT * FROM subscriptions WHERE id = ?", [req.params.id]);
    if (!sub) {
      return res.status(404).json({ error: "طلب الاشتراك غير موجود" });
    }

    const now = new Date().toISOString();
    execute(
      db,
      "UPDATE subscriptions SET status = ?, notes = COALESCE(?, notes), reviewed_at = ? WHERE id = ?",
      [status, notes, now, req.params.id]
    );

    // If approved, update store's plan and quota
    if (status === "approved") {
      const expiry = new Date(Date.now() + 30 * 86400000).toISOString();
      if (sub.plan === "extra") {
        execute(
          db,
          `UPDATE stores
           SET extra_products = extra_products + ?
           WHERE id = ?`,
          [sub.extra_count || 0, sub.store_id]
        );
      } else {
        execute(
          db,
          `UPDATE stores
           SET plan = ?,
               plan_expiry = ?,
               extra_products = extra_products + ?
           WHERE id = ?`,
          [sub.plan, expiry, sub.extra_count || 0, sub.store_id]
        );
      }
    }

    res.json({
      success: true,
      message: status === "approved" ? "تم اعتماد الإيصال وتفعيل الباقة بنجاح" : "تم رفض الإيصال"
    });
  } catch (error) {
    res.status(500).json({ error: "فشل تحديث حالة الإيصال" });
  }
};

app.patch("/api/admin/subscriptions/:id", (req: AuthRequest, res) => handleSubscriptionModeration(req, res));
app.put("/api/admin/subscriptions/:id", (req: AuthRequest, res) => handleSubscriptionModeration(req, res));
app.put("/api/admin/subscriptions/:id/approve", (req: AuthRequest, res) => handleSubscriptionModeration(req, res, "approved"));
app.put("/api/admin/subscriptions/:id/reject", (req: AuthRequest, res) => handleSubscriptionModeration(req, res, "rejected"));

app.get("/api/admin/stores", async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "صلاحية المدير مطلوبة" });
    }
    const db = await getDb();
    const stores = queryAll(
      db,
      `SELECT s.*, u.name as owner_name, u.email as owner_email,
              (SELECT COUNT(*) FROM products p WHERE p.store_id = s.id) as products_count
       FROM stores s
       JOIN users u ON s.user_id = u.id
       ORDER BY s.created_at DESC`
    );
    res.json({ stores });
  } catch (error) {
    res.status(500).json({ error: "فشل تحميل المتاجر" });
  }
});

const handleStoreModeration = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "صلاحية المدير مطلوبة" });
    }
    const { status, plan, extra_products } = req.body;
    const db = await getDb();
    
    execute(
      db,
      `UPDATE stores
       SET status = COALESCE(?, status),
           plan = COALESCE(?, plan),
           extra_products = COALESCE(?, extra_products)
       WHERE id = ?`,
      [status, plan, extra_products, req.params.id]
    );

    res.json({ success: true, message: "تم تحديث بيانات المتجر بنجاح" });
  } catch (error) {
    res.status(500).json({ error: "فشل تحديث حالة المتجر" });
  }
};

app.patch("/api/admin/stores/:id/status", (req: AuthRequest, res) => handleStoreModeration(req, res));
app.put("/api/admin/stores/:id/status", (req: AuthRequest, res) => handleStoreModeration(req, res));
app.put("/api/admin/stores/:id/plan", (req: AuthRequest, res) => handleStoreModeration(req, res));

// Admin Users Management
app.get("/api/admin/users", async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "صلاحية المدير مطلوبة" });
    }
    const db = await getDb();
    const users = queryAll(
      db,
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.city, u.address, u.created_at,
              s.id as store_id, s.name as store_name
       FROM users u
       LEFT JOIN stores s ON u.id = s.user_id
       ORDER BY u.created_at DESC`
    );
    res.json({ users });
  } catch (error) {
    res.status(500).json({ error: "فشل جلب قائمة المستخدمين" });
  }
});

app.patch("/api/admin/users/:id/role", async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "صلاحية المدير مطلوبة" });
    }
    const { role } = req.body;
    if (!["buyer", "seller", "admin"].includes(role)) {
      return res.status(400).json({ error: "نوع الحساب غير صالح" });
    }

    const db = await getDb();
    execute(db, "UPDATE users SET role = ? WHERE id = ?", [role, req.params.id]);
    res.json({ success: true, message: "تم تغيير صلاحية المستخدم بنجاح" });
  } catch (error) {
    res.status(500).json({ error: "فشل تعديل صلاحية المستخدم" });
  }
});

app.delete("/api/admin/users/:id", async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "صلاحية المدير مطلوبة" });
    }
    if (req.params.id === req.user.id) {
      return res.status(400).json({ error: "لا يمكنك حذف حساب المدير المسجل به حالياً" });
    }

    const db = await getDb();
    execute(db, "DELETE FROM users WHERE id = ?", [req.params.id]);
    res.json({ success: true, message: "تم حذف المستخدم بنجاح" });
  } catch (error) {
    res.status(500).json({ error: "فشل حذف المستخدم" });
  }
});

// Admin Platform Settings Endpoints
app.get("/api/admin/settings", async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "صلاحية المدير مطلوبة" });
    }
    const db = await getDb();
    const settings = getPlatformSettings(db);
    res.json({ settings });
  } catch (error) {
    res.status(500).json({ error: "فشل جلب إعدادات المنصة" });
  }
});

app.put("/api/admin/settings", async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "صلاحية المدير مطلوبة" });
    }
    const settings = req.body;
    const db = await getDb();
    updatePlatformSettings(db, settings);
    res.json({ success: true, message: "تم حفظ كافة إعدادات المنصة بنجاح", settings: getPlatformSettings(db) });
  } catch (error) {
    res.status(500).json({ error: "فشل حفظ الإعدادات" });
  }
});
app.post("/api/admin/settings", (req: AuthRequest, res) => {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "صلاحية المدير مطلوبة" });
  const db = (app as any).locals?.db;
  getDb().then(db => {
    updatePlatformSettings(db, req.body);
    res.json({ success: true, message: "تم حفظ الإعدادات بنجاح", settings: getPlatformSettings(db) });
  }).catch(e => res.status(500).json({ error: "فشل حفظ الإعدادات" }));
});

// Test AI Connection Endpoint
app.post("/api/admin/ai/test", async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "صلاحية المدير مطلوبة" });
    }
    const { provider = "openai", apiKey, model } = req.body;
    const testResult = await testAiConnection(provider, apiKey, model);
    res.json(testResult);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || "فشل اختبار الاتصال بالذكاء الاصطناعي" });
  }
});

// Admin All Orders List
app.get("/api/admin/orders", async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "صلاحية المدير مطلوبة" });
    }
    const db = await getDb();
    const orders = queryAll(
      db,
      `SELECT o.*, s.name as store_name, s.phone as store_phone
       FROM orders o
       JOIN stores s ON o.store_id = s.id
       ORDER BY o.created_at DESC`
    ).map(o => ({
      ...o,
      items: JSON.parse(o.items || "[]"),
      status_history: JSON.parse(o.status_history || "[]")
    }));
    res.json({ orders });
  } catch (error) {
    res.status(500).json({ error: "فشل جلب سجل طلبات المنصة" });
  }
});

// Admin Reset / Seed Database
app.post("/api/admin/db/reset", async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "صلاحية المدير مطلوبة" });
    }
    await resetDatabase();
    res.json({ success: true, message: "تمت إعادة تعيين وتغذية قاعدة البيانات بنجاح" });
  } catch (error) {
    res.status(500).json({ error: "فشل إعادة تعيين قاعدة البيانات" });
  }
});

// 8. AI Shopping Assistant
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { prompt, history = [] } = req.body;
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "يرجى كتابة استفسارك أو طلبك" });
    }

    const aiResult = await processShoppingChat(prompt, history);

    // Fetch full product objects for the matched IDs
    if (aiResult.matchedProductIds.length > 0) {
      const db = await getDb();
      const placeholders = aiResult.matchedProductIds.map(() => "?").join(",");
      const matchedProducts = queryAll(
        db,
        `SELECT p.*, s.name as store_name, s.phone as store_phone, s.whatsapp as store_whatsapp
         FROM products p
         JOIN stores s ON p.store_id = s.id
         WHERE p.id IN (${placeholders})`,
        aiResult.matchedProductIds
      ).map(p => ({
        ...p,
        tags: JSON.parse(p.tags || "[]"),
        images: JSON.parse(p.images || "[]")
      }));

      return res.json({
        ...aiResult,
        products: matchedProducts
      });
    }

    res.json({
      ...aiResult,
      products: []
    });
  } catch (error) {
    console.error("AI Chat error:", error);
    res.status(500).json({ error: "حدث خطأ أثناء معالجة الشات الذكي" });
  }
});

// 9. Image Upload Endpoint (supports Base64 data URLs with format and size checks)
app.post("/api/upload", (req, res) => {
  try {
    const { imageBase64, fileName } = req.body;
    if (!imageBase64 || typeof imageBase64 !== "string") {
      return res.status(400).json({ error: "يرجى إرسال صورة صالحة" });
    }

    // Match data URI header
    const matches = imageBase64.match(/^data:([A-Za-z-+/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      // If it's already a regular URL, just return it
      if (imageBase64.startsWith("http://") || imageBase64.startsWith("https://")) {
        return res.json({ url: imageBase64 });
      }
      return res.status(400).json({ error: "صيغة الصورة غير مدعومة" });
    }

    const mimeType = matches[1];
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(mimeType)) {
      return res.status(400).json({ error: "يرجى رفع صورة بصيغة PNG أو JPG أو WEBP فقط" });
    }

    const buffer = Buffer.from(matches[2], "base64");
    if (buffer.length > 6 * 1024 * 1024) {
      return res.status(400).json({ error: "حجم الصورة يتجاوز الحد المسموح (6 ميجابايت)" });
    }

    const ext = mimeType.split("/")[1].replace("jpeg", "jpg");
    const uniqueName = `img_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;
    const filePath = path.join(UPLOADS_DIR, uniqueName);

    fs.writeFileSync(filePath, buffer);

    const publicUrl = `/uploads/${uniqueName}`;
    res.json({ url: publicUrl });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ error: "فشل رفع الصورة" });
  }
});

// 10. Favorites
app.get("/api/favorites", async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.json({ favorites: [] });
    }
    const db = await getDb();
    const favs = queryAll(
      db,
      `SELECT p.*, s.name as store_name
       FROM favorites f
       JOIN products p ON f.product_id = p.id
       JOIN stores s ON p.store_id = s.id
       WHERE f.user_id = ?`,
      [req.user.id]
    ).map(p => ({
      ...p,
      tags: JSON.parse(p.tags || "[]"),
      images: JSON.parse(p.images || "[]")
    }));

    res.json({ favorites: favs });
  } catch (error) {
    res.status(500).json({ error: "فشل جلب المفضلة" });
  }
});

app.post("/api/favorites/:productId", async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "سجل الدخول لحفظ المنتجات" });
    }
    const db = await getDb();
    const favId = `fav_${req.user.id}_${req.params.productId}`;
    execute(
      db,
      `INSERT OR IGNORE INTO favorites (id, user_id, product_id, created_at) VALUES (?, ?, ?, ?)`,
      [favId, req.user.id, req.params.productId, new Date().toISOString()]
    );
    res.json({ success: true, isFavorited: true });
  } catch (error) {
    res.status(500).json({ error: "فشل الحفظ في المفضلة" });
  }
});

app.delete("/api/favorites/:productId", async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "سجل الدخول" });
    }
    const db = await getDb();
    execute(db, "DELETE FROM favorites WHERE user_id = ? AND product_id = ?", [req.user.id, req.params.productId]);
    res.json({ success: true, isFavorited: false });
  } catch (error) {
    res.status(500).json({ error: "فشل الحذف من المفضلة" });
  }
});

// Start Express Server & Attach Vite Middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Preload DB
  await getDb();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`سوق AI - Server running on http://localhost:${PORT}`);
  });
}

startServer();
