import initSqlJs, { Database } from "sql.js";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";

const DB_FILE = path.join(process.cwd(), "database.sqlite");

let dbInstance: Database | null = null;

// Helper to save database to disk
export function persistDatabase(): void {
  if (dbInstance) {
    try {
      const data = dbInstance.export();
      const buffer = Buffer.from(data);
      fs.writeFileSync(DB_FILE, buffer);
    } catch (err) {
      console.error("Failed to persist SQLite database to disk:", err);
    }
  }
}

export async function getDb(): Promise<Database> {
  if (dbInstance) {
    return dbInstance;
  }

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_FILE)) {
    try {
      const filebuffer = fs.readFileSync(DB_FILE);
      dbInstance = new SQL.Database(filebuffer);
      console.log("Loaded existing SQLite database from disk.");
      return dbInstance;
    } catch (e) {
      console.warn("Could not read existing database, creating fresh one:", e);
    }
  }

  dbInstance = new SQL.Database();
  console.log("Initialized new SQLite database.");
  initSchema(dbInstance);
  seedInitialData(dbInstance);
  persistDatabase();

  return dbInstance;
}

function initSchema(db: Database) {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('buyer', 'seller', 'admin')),
      address TEXT,
      city TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stores (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL,
      phone TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      logo TEXT,
      cover TEXT,
      status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'suspended')),
      plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'basic', 'pro')),
      plan_expiry TEXT,
      extra_products INTEGER DEFAULT 0,
      rating REAL DEFAULT 4.8,
      reviews_count INTEGER DEFAULT 12,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      store_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      stock INTEGER NOT NULL DEFAULT 10,
      category TEXT NOT NULL,
      sub_category TEXT,
      tags TEXT NOT NULL DEFAULT '[]',
      images TEXT NOT NULL DEFAULT '[]',
      city TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'hidden', 'rejected')),
      featured INTEGER DEFAULT 0,
      views INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (store_id) REFERENCES stores(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      buyer_id TEXT,
      buyer_name TEXT NOT NULL,
      buyer_phone TEXT NOT NULL,
      buyer_address TEXT NOT NULL,
      buyer_city TEXT NOT NULL,
      notes TEXT,
      store_id TEXT NOT NULL,
      items TEXT NOT NULL,
      total_amount REAL NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'cod' CHECK (payment_method IN ('cod', 'direct_transfer')),
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled')),
      seller_read INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      status_history TEXT NOT NULL,
      FOREIGN KEY (store_id) REFERENCES stores(id)
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      store_id TEXT NOT NULL,
      store_name TEXT NOT NULL,
      seller_name TEXT NOT NULL,
      seller_phone TEXT NOT NULL,
      plan TEXT NOT NULL CHECK (plan IN ('basic', 'pro', 'extra')),
      amount REAL NOT NULL,
      extra_count INTEGER DEFAULT 0,
      instapay_reference TEXT NOT NULL,
      receipt_image TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      notes TEXT,
      created_at TEXT NOT NULL,
      reviewed_at TEXT,
      FOREIGN KEY (store_id) REFERENCES stores(id)
    );

    CREATE TABLE IF NOT EXISTS favorites (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS platform_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

function seedInitialData(db: Database) {
  const hash = bcrypt.hashSync("123456", 10);
  const now = new Date().toISOString();

  // 1. Users (Admin, 3 Sellers, 2 Buyers)
  const users = [
    {
      id: "usr_admin",
      name: "أحمد منصور (المدير العام)",
      email: "admin@souqai.com",
      phone: "01000000001",
      password_hash: hash,
      role: "admin",
      address: "مصر الجديدة، القاهرة",
      city: "القاهرة",
      created_at: now
    },
    {
      id: "usr_seller_1",
      name: "م / طارق العوضي",
      email: "seller1@souqai.com",
      phone: "01011223344",
      password_hash: hash,
      role: "seller",
      address: "شارع التحرير، الدقي",
      city: "الجيزة",
      created_at: now
    },
    {
      id: "usr_seller_2",
      name: "سارة المهدي",
      email: "seller2@souqai.com",
      phone: "01122334455",
      password_hash: hash,
      role: "seller",
      address: "سموحة، الإسكندرية",
      city: "الإسكندرية",
      created_at: now
    },
    {
      id: "usr_seller_3",
      name: "كريم عبد الخالق",
      email: "seller3@souqai.com",
      phone: "01233445566",
      password_hash: hash,
      role: "seller",
      address: "شارع النصر، المعادي",
      city: "القاهرة",
      created_at: now
    },
    {
      id: "usr_buyer_1",
      name: "محمد الشناوي",
      email: "buyer@souqai.com",
      phone: "01099887766",
      password_hash: hash,
      role: "buyer",
      address: "عمارة 14، الحي العاشر، مدينة نصر",
      city: "القاهرة",
      created_at: now
    }
  ];

  for (const u of users) {
    db.run(
      `INSERT INTO users (id, name, email, phone, password_hash, role, address, city, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [u.id, u.name, u.email, u.phone, u.password_hash, u.role, u.address, u.city, u.created_at]
    );
  }

  // 2. Stores
  const stores = [
    {
      id: "str_techzone",
      user_id: "usr_seller_1",
      name: "تيك زون - للأجهزة الذكية والإلكترونيات",
      description: "متجر متخصص في أحدث الهواتف الذكية والساعات وسماعات الأيربودز الأصلية مع ضمان معتمد وخدمة توصيل فورية.",
      category: "إلكترونيات وهواتف",
      phone: "01011223344",
      whatsapp: "201011223344",
      address: "مول العرب، بوابة 3، الجيزة",
      city: "الجيزة",
      logo: "https://images.unsplash.com/photo-1511707171634-5f897ff02560?w=200&auto=format&fit=crop&q=80",
      cover: "https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=800&auto=format&fit=crop&q=80",
      status: "approved",
      plan: "basic",
      plan_expiry: new Date(Date.now() + 30 * 86400000).toISOString(),
      extra_products: 5,
      rating: 4.9,
      reviews_count: 48,
      created_at: now
    },
    {
      id: "str_elegance",
      user_id: "usr_seller_2",
      name: "إليجانس فاشون & عبايات",
      description: "أرقى موديلات العبايات الخليجية، الفساتين التركية، والملابس الكاجوال الراقية بخامات قطنية ممتازة وتفصيل يدوي دقيق.",
      category: "أزياء وموضة",
      phone: "01122334455",
      whatsapp: "201122334455",
      address: "شارع فؤاد، محطة الرمل",
      city: "الإسكندرية",
      logo: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=200&auto=format&fit=crop&q=80",
      cover: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&auto=format&fit=crop&q=80",
      status: "approved",
      plan: "free",
      plan_expiry: null,
      extra_products: 0,
      rating: 4.8,
      reviews_count: 32,
      created_at: now
    },
    {
      id: "str_oudroyale",
      user_id: "usr_seller_3",
      name: "عود رويال - عطور وبخور شرقي",
      description: "تركيبات عطور فرنسية وشرقية فاخرة، دهن عود خالص، بخور ملكي ومعطرات منزلية بثبات يدوم لأيام.",
      category: "عطور وتجميل",
      phone: "01233445566",
      whatsapp: "201233445566",
      address: "شارع 9، المعادي",
      city: "القاهرة",
      logo: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=200&auto=format&fit=crop&q=80",
      cover: "https://images.unsplash.com/photo-1615634260167-c8cdede054de?w=800&auto=format&fit=crop&q=80",
      status: "approved",
      plan: "pro",
      plan_expiry: new Date(Date.now() + 60 * 86400000).toISOString(),
      extra_products: 0,
      rating: 4.9,
      reviews_count: 57,
      created_at: now
    }
  ];

  for (const s of stores) {
    db.run(
      `INSERT INTO stores (id, user_id, name, description, category, phone, whatsapp, address, city, logo, cover, status, plan, plan_expiry, extra_products, rating, reviews_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [s.id, s.user_id, s.name, s.description, s.category, s.phone, s.whatsapp, s.address, s.city, s.logo, s.cover, s.status, s.plan, s.plan_expiry, s.extra_products, s.rating, s.reviews_count, s.created_at]
    );
  }

  // 3. Products
  const products = [
    // Tech Zone
    {
      id: "prd_phone_1",
      store_id: "str_techzone",
      name: "هاتف شاومي ريدمي 13C - ذاكرة 128GB رام 6GB",
      description: "هاتف اقتصادي ممتاز بشاشة 6.74 بوصة وتردد 90Hz، بطارية 5000 مللي أمبير مع شاحن سريع 18W، كاميرا ثلاثية 50 ميجابكسل تدعم الذكاء الاصطناعي.",
      price: 4850,
      stock: 14,
      category: "إلكترونيات وهواتف",
      sub_category: "هواتف ذكية",
      tags: JSON.stringify(["هاتف", "شاومي", "أقل من 5000", "موبايل", "رخيص", "القاهرة", "الجيزة"]),
      images: JSON.stringify([
        "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1511707171634-5f897ff02560?w=600&auto=format&fit=crop&q=80"
      ]),
      city: "القاهرة",
      status: "active",
      featured: 1,
      views: 340,
      created_at: now
    },
    {
      id: "prd_phone_2",
      store_id: "str_techzone",
      name: "سامسونج جالاكسي A15 - ذاكرة 128GB رام 4GB أزرق كحلي",
      description: "شاشة سوبر أموليد 6.5 بوصة مذهلة، معالج قوي Helio G99 للألعاب والتصفح السلس، كاميرا رئيسية 50MP فائقة الوضوح مع ضمان محلي معتمد.",
      price: 6400,
      stock: 8,
      category: "إلكترونيات وهواتف",
      sub_category: "هواتف ذكية",
      tags: JSON.stringify(["سامسونج", "هاتف", "جالاكسي", "موبايل", "القاهرة", "شاشة أموليد"]),
      images: JSON.stringify([
        "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=600&auto=format&fit=crop&q=80"
      ]),
      city: "الجيزة",
      status: "active",
      featured: 1,
      views: 520,
      created_at: now
    },
    {
      id: "prd_earbuds_1",
      store_id: "str_techzone",
      name: "سماعة أيربودز برو بلوتوث مع عزل الضوضاء النشط (ANC)",
      description: "صوت نقي ثلاثي الأبعاد مع ميكروفون مزدوج للمكالمات الواضحة، بطارية تدوم حتى 30 ساعة مع علبة الشحن، مقاومة للماء والتعرق.",
      price: 850,
      stock: 25,
      category: "إلكترونيات وهواتف",
      sub_category: "سماعات وإكسسوارات",
      tags: JSON.stringify(["سماعة", "أيربودز", "بلوتوث", "عزل ضوضاء", "أقل من 1000"]),
      images: JSON.stringify([
        "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&auto=format&fit=crop&q=80"
      ]),
      city: "القاهرة",
      status: "active",
      featured: 0,
      views: 180,
      created_at: now
    },
    {
      id: "prd_watch_1",
      store_id: "str_techzone",
      name: "ساعة ذكية ألترا 2 Ultra الذكية بشاشة لمس AMOLED",
      description: "قياس نبضات القلب ونسبة الأكسجين وضغط الدم، تدعم إجراء واستقبال المكالمات باللغة العربية، مقاومة للماء مع 3 أحزمة ملونة مجانية.",
      price: 1200,
      stock: 19,
      category: "إلكترونيات وهواتف",
      sub_category: "ساعات ذكية",
      tags: JSON.stringify(["ساعة ذكية", "ألترا", "مكالمات", "رياضة", "شاشة لمس"]),
      images: JSON.stringify([
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80"
      ]),
      city: "القاهرة",
      status: "active",
      featured: 1,
      views: 290,
      created_at: now
    },
    // Elegance Fashion
    {
      id: "prd_abaya_1",
      store_id: "str_elegance",
      name: "عباية ملكية سوداء بتطريز ليزر ناعم وقماش كريب ملكي",
      description: "تصميم خليجي فضفاض وأنيق مناسب للمناسبات الرسمية واليومية، قماش كريب فاخر خفيف وغير شفاف مع طرحة مطابقة مجانًا.",
      price: 1350,
      stock: 12,
      category: "أزياء وموضة",
      sub_category: "عبايات وملابس نسائية",
      tags: JSON.stringify(["عباية", "فاشون", "أسود", "سيدات", "خليجي", "الإسكندرية", "تطريز"]),
      images: JSON.stringify([
        "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600&auto=format&fit=crop&q=80"
      ]),
      city: "الإسكندرية",
      status: "active",
      featured: 1,
      views: 410,
      created_at: now
    },
    {
      id: "prd_dress_1",
      store_id: "str_elegance",
      name: "فستان سهرة تركي أنيق بتطريز يدوي ولون زمردي جذاب",
      description: "فستان كلاسيكي راقٍ مصنوع من قماش الساتان والحرير الإيطالي، قصة مريحة تناسب مختلف القياسات مع حزام خصر مرصع.",
      price: 2400,
      stock: 6,
      category: "أزياء وموضة",
      sub_category: "فساتين سهرة",
      tags: JSON.stringify(["فستان", "سهرة", "تركي", "مناسبات", "الإسكندرية", "راقي"]),
      images: JSON.stringify([
        "https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=600&auto=format&fit=crop&q=80"
      ]),
      city: "الإسكندرية",
      status: "active",
      featured: 1,
      views: 275,
      created_at: now
    },
    // Oud Royale
    {
      id: "prd_perfume_1",
      store_id: "str_oudroyale",
      name: "عطر رويال بلاك إنتنس - ثبات 48 ساعة 100ml",
      description: "مزيج ساحر من دهن العود الكمبودي والباتشولي والفانيليا المدخنة، عطر شتوي دافئ يمنحك حضوراً مميزاً ومثيراً للإعجاب.",
      price: 950,
      stock: 30,
      category: "عطور وتجميل",
      sub_category: "عطور رجالية",
      tags: JSON.stringify(["عطر", "رجالي", "عود", "ثبات عالي", "القاهرة", "أقل من 1000"]),
      images: JSON.stringify([
        "https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=600&auto=format&fit=crop&q=80"
      ]),
      city: "القاهرة",
      status: "active",
      featured: 1,
      views: 630,
      created_at: now
    },
    {
      id: "prd_bakhoor_1",
      store_id: "str_oudroyale",
      name: "صندوق بخور ملكي مسقى بماء الورد والمسك الأبيض",
      description: "قطع خشب العود الطبيعي المعتق، تنشر رائحة هادئة تملأ البيت بالطاقة الإيجابية والنقاء، تأتي في علبة هدايا فاخرة من الخشب المنقوش.",
      price: 420,
      stock: 45,
      category: "عطور وتجميل",
      sub_category: "بخور ومعطرات",
      tags: JSON.stringify(["بخور", "مسك", "بيت", "معطر", "هدايا", "القاهرة"]),
      images: JSON.stringify([
        "https://images.unsplash.com/photo-1615634260167-c8cdede054de?w=600&auto=format&fit=crop&q=80"
      ]),
      city: "القاهرة",
      status: "active",
      featured: 0,
      views: 195,
      created_at: now
    }
  ];

  for (const p of products) {
    db.run(
      `INSERT INTO products (id, store_id, name, description, price, stock, category, sub_category, tags, images, city, status, featured, views, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.id, p.store_id, p.name, p.description, p.price, p.stock, p.category, p.sub_category, p.tags, p.images, p.city, p.status, p.featured, p.views, p.created_at]
    );
  }

  // 4. Sample Order
  const sampleOrderItems = [
    {
      product_id: "prd_phone_1",
      product_name: "هاتف شاومي ريدمي 13C - ذاكرة 128GB",
      price: 4850,
      quantity: 1,
      image: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&auto=format&fit=crop&q=80"
    }
  ];

  const orderHistory = [
    { status: "new", label: "تم إنشاء الطلب بنجاح", timestamp: new Date(Date.now() - 3600000).toISOString() },
    { status: "confirmed", label: "تم تأكيد الطلب من البائع", timestamp: new Date(Date.now() - 1800000).toISOString() }
  ];

  db.run(
    `INSERT INTO orders (id, buyer_id, buyer_name, buyer_phone, buyer_address, buyer_city, notes, store_id, items, total_amount, payment_method, status, seller_read, created_at, status_history)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      "SQ-92841",
      "usr_buyer_1",
      "محمد الشناوي",
      "01099887766",
      "عمارة 14، الحي العاشر، مدينة نصر",
      "القاهرة",
      "يرجى الاتصال قبل الوصول بنصف ساعة",
      "str_techzone",
      JSON.stringify(sampleOrderItems),
      4850,
      "cod",
      "confirmed",
      1,
      new Date(Date.now() - 3600000).toISOString(),
      JSON.stringify(orderHistory)
    ]
  );

  // 5. Sample Subscription Receipt
  db.run(
    `INSERT INTO subscriptions (id, store_id, store_name, seller_name, seller_phone, plan, amount, extra_count, instapay_reference, receipt_image, status, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      "sub_rec_101",
      "str_techzone",
      "تيك زون - للأجهزة الذكية والإلكترونيات",
      "م / طارق العوضي",
      "01011223344",
      "basic",
      200,
      0,
      "INSTA-992019482",
      "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=80",
      "approved",
      "تم اعتماد الترقية للباقة الأساسية 20 منتج",
      new Date(Date.now() - 86400000).toISOString()
    ]
  );

  db.run(
    `INSERT INTO subscriptions (id, store_id, store_name, seller_name, seller_phone, plan, amount, extra_count, instapay_reference, receipt_image, status, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      "sub_rec_102",
      "str_elegance",
      "إليجانس فاشون & عبايات",
      "سارة المهدي",
      "01122334455",
      "basic",
      200,
      0,
      "INSTA-884019231",
      "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=80",
      "pending",
      "تحويل قيمة الاشتراك الشهري للباقة الأساسية",
      new Date().toISOString()
    ]
  );

  // 6. Platform Settings
  const defaultSettings: Record<string, string> = {
    platform_name: "سوق AI مصر",
    platform_tagline: "منصة التجارة الذكية بالذكاء الاصطناعي",
    support_phone: "01000000001",
    support_whatsapp: "201000000001",
    support_email: "support@souqai.com",
    maintenance_mode: "0",
    allow_new_sellers: "1",
    min_order_amount: "50",
    sales_commission_percent: "0",
    instapay_ipa: "souqai@instapay",
    instapay_phone: "01012345678",
    instapay_name: "منصة سوق AI مصر",
    instapay_bank: "البنك الأهلي المصري (NBE)",
    plan_free_limit: "5",
    plan_basic_price: "200",
    plan_basic_limit: "20",
    plan_pro_price: "500",
    plan_pro_limit: "50",
    extra_product_price: "10",
    ai_provider: "openai",
    openai_model: "gpt-4o-mini",
    openai_api_key: "",
    ai_system_prompt: "أنت المساعد الذكي وخبير التسوق لمنصة سوق AI في مصر والعالم العربي."
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    db.run(
      `INSERT OR REPLACE INTO platform_settings (key, value) VALUES (?, ?)`,
      [key, value]
    );
  }
}

// SQL Query Helpers for convenience
export function queryAll<T = any>(db: Database, sql: string, params: any[] = []): T[] {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: T[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return rows;
}

export function queryOne<T = any>(db: Database, sql: string, params: any[] = []): T | null {
  const results = queryAll<T>(db, sql, params);
  return results.length > 0 ? results[0] : null;
}

export function execute(db: Database, sql: string, params: any[] = []): void {
  // sql.js throws on `undefined` bind values; normalize to null so
  // COALESCE-based partial updates work when a field is simply omitted.
  db.run(sql, params.map((p) => (p === undefined ? null : p)));
  persistDatabase();
}

export function getPlatformSettings(db: Database): Record<string, string> {
  // Ensure table exists
  db.run(`CREATE TABLE IF NOT EXISTS platform_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);`);
  const rows = queryAll<{ key: string; value: string }>(db, "SELECT key, value FROM platform_settings");
  const result: Record<string, string> = {
    platform_name: "سوق AI مصر",
    platform_tagline: "منصة التجارة الذكية بالذكاء الاصطناعي",
    support_phone: "01000000001",
    support_whatsapp: "201000000001",
    support_email: "support@souqai.com",
    maintenance_mode: "0",
    allow_new_sellers: "1",
    min_order_amount: "50",
    sales_commission_percent: "0",
    instapay_ipa: "souqai@instapay",
    instapay_phone: "01012345678",
    instapay_name: "منصة سوق AI مصر",
    instapay_bank: "البنك الأهلي المصري (NBE)",
    plan_free_limit: "5",
    plan_basic_price: "200",
    plan_basic_limit: "20",
    plan_pro_price: "500",
    plan_pro_limit: "50",
    extra_product_price: "10",
    ai_provider: "openai",
    openai_model: "gpt-4o-mini",
    openai_api_key: "",
    ai_system_prompt: "أنت المساعد الذكي وخبير التسوق لمنصة سوق AI في مصر والعالم العربي."
  };
  for (const r of rows) {
    result[r.key] = r.value;
  }
  return result;
}

export function updatePlatformSettings(db: Database, settings: Record<string, any>): void {
  db.run(`CREATE TABLE IF NOT EXISTS platform_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);`);
  for (const [key, value] of Object.entries(settings)) {
    if (value !== undefined && value !== null) {
      db.run(`INSERT OR REPLACE INTO platform_settings (key, value) VALUES (?, ?)`, [key, String(value)]);
    }
  }
  persistDatabase();
}

export async function resetDatabase(): Promise<Database> {
  const SQL = await initSqlJs();
  dbInstance = new SQL.Database();
  initSchema(dbInstance);
  seedInitialData(dbInstance);
  persistDatabase();
  return dbInstance;
}
