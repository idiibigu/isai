import { GoogleGenAI } from "@google/genai";
import { getDb, queryAll, queryOne } from "./db";

export interface AiChatMessage {
  role: "user" | "model" | "assistant" | "system";
  content: string;
}

export interface AiChatResponse {
  reply: string;
  matchedProductIds: string[];
  suggestedPrompts?: string[];
  filterContext?: {
    category?: string;
    maxPrice?: number;
    city?: string;
  };
  providerUsed?: string;
}

// Get OpenAI API Key from environment or platform settings
export async function getOpenAiApiKey(): Promise<string | null> {
  const envKey = process.env.OPENAI_API_KEY;
  if (envKey && envKey.trim()) {
    return envKey.trim();
  }
  try {
    const db = await getDb();
    const row = queryOne(db, "SELECT value FROM platform_settings WHERE key = 'openai_api_key'");
    if (row && row.value && row.value.trim()) {
      return row.value.trim();
    }
  } catch (err) {
    // ignore
  }
  return null;
}

// Get Gemini API Key
export function getGeminiApiKey(): string | null {
  return process.env.GEMINI_API_KEY || null;
}

let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const key = getGeminiApiKey();
  if (!key) return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: { "User-Agent": "aistudio-build" },
      },
    });
  }
  return geminiClient;
}

export async function processShoppingChat(
  userQuery: string,
  history: AiChatMessage[] = []
): Promise<AiChatResponse> {
  const db = await getDb();

  // Fetch active products with store info for context
  const activeProducts = queryAll(
    db,
    `SELECT p.id, p.name, p.description, p.price, p.category, p.sub_category, p.tags, p.city, s.name as store_name
     FROM products p
     JOIN stores s ON p.store_id = s.id
     WHERE p.status = 'active' AND s.status = 'approved'`
  );

  const catalogContext = JSON.stringify(
    activeProducts.map((p) => ({
      id: p.id,
      name: p.name,
      price: `${p.price} ج.م`,
      category: p.category,
      subCategory: p.sub_category,
      city: p.city,
      store: p.store_name,
      tags: JSON.parse(p.tags || "[]"),
      description: p.description,
    }))
  );

  // Load custom system prompt & provider preference from platform_settings
  let preferredProvider = "openai";
  let openaiModel = "gpt-4o-mini";
  try {
    const pRow = queryOne(db, "SELECT value FROM platform_settings WHERE key = 'ai_provider'");
    if (pRow?.value) preferredProvider = pRow.value;
    const mRow = queryOne(db, "SELECT value FROM platform_settings WHERE key = 'openai_model'");
    if (mRow?.value) openaiModel = mRow.value;
  } catch (e) {
    // fallback
  }

  const systemPrompt = `أنت المساعد الذكي وخبير التسوق لمنصة "سوق AI" في مصر والعالم العربي.
وظيفتك مساعدة المشترين في العثور على أفضل المنتجات المناسبة لطلبهم بميزانيتهم ومدينتهم وذوقهم من بين المتاجر المسجلة لدينا.

الكتالوج الحالي للمنتجات المتاحة في قاعدة البيانات:
${catalogContext}

قواعد الإجابة:
1. تحدث باللغة العربية بأسلوب ودود ومحترف ولهجة مصرية/عربية راقية وسهلة الفهم.
2. حلل طلب المشتري بدقة (الميزانية بالسعر، المدينة/المحافظة، نوع المنتج، المواصفات).
3. رشح المنتجات المطابقة من الكتالوج فقط، واذكر في ردك أسماء المنتجات وأسعارها ومميزاتها، وما إذا كانت ضمن الميزانية المطلوبة.
4. إذا لم يحدد المشتري ميزانية أو مدينة، يمكنك إرشاده وسؤاله بلطف أو عرض أفضل الخيارات المتاحة.
5. أعد الإجابة بتنسيق JSON حصراً بهذا الهيكل الدقيق:
{
  "reply": "نص رد المساعد بالعربية مع الشرح والترشيحات والنصائح التسويقية المفيدة للمشتري",
  "matchedProductIds": ["id1", "id2"],
  "suggestedPrompts": ["اقتراح لسؤال تالي 1", "اقتراح لسؤال تالي 2", "اقتراح 3"],
  "filterContext": {
    "category": "اسم التصنيف إذا تم التعرف عليه",
    "maxPrice": 5000,
    "city": "القاهرة"
  }
}`;

  // 1. Try OpenAI API if key exists or preferred
  const openAiKey = await getOpenAiApiKey();
  if (openAiKey) {
    try {
      const openAiMessages = [
        { role: "system", content: systemPrompt },
        ...history.slice(-4).map((h) => ({
          role: h.role === "model" ? "assistant" : h.role,
          content: h.content,
        })),
        { role: "user", content: userQuery },
      ];

      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: openaiModel || "gpt-4o-mini",
          messages: openAiMessages,
          response_format: { type: "json_object" },
          temperature: 0.7,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content);
          return {
            reply: parsed.reply || "يسعدني مساعدتك في العثور على المنتجات الأنسب لك!",
            matchedProductIds: Array.isArray(parsed.matchedProductIds) ? parsed.matchedProductIds : [],
            suggestedPrompts: Array.isArray(parsed.suggestedPrompts) ? parsed.suggestedPrompts : [
              "أريد منتجات أقل من 1000 جنيه",
              "هل يتوفر توصيل في الإسكندرية؟",
              "أريد عروض على الهواتف والسماعات",
            ],
            filterContext: parsed.filterContext,
            providerUsed: `OpenAI (${openaiModel})`,
          };
        }
      } else {
        const errorText = await res.text();
        console.warn("OpenAI API error response:", errorText);
      }
    } catch (openAiErr) {
      console.error("OpenAI API execution error:", openAiErr);
    }
  }

  // 2. Try Gemini API fallback
  const gemini = getGeminiClient();
  if (gemini) {
    try {
      const response = await gemini.models.generateContent({
        model: "gemini-3.7-flash",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `${systemPrompt}\n\nسجل المحادثة السابقة: ${JSON.stringify(
                  history.slice(-4)
                )}\n\nطلب المشتري الحالي: "${userQuery}"`,
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
        },
      });

      const responseText = response.text || "{}";
      const parsed = JSON.parse(responseText);

      return {
        reply: parsed.reply || "يسعدني مساعدتك في العثور على المنتجات الأنسب لك!",
        matchedProductIds: Array.isArray(parsed.matchedProductIds) ? parsed.matchedProductIds : [],
        suggestedPrompts: Array.isArray(parsed.suggestedPrompts) ? parsed.suggestedPrompts : [
          "أريد منتجات أقل من 1000 جنيه",
          "هل يتوفر توصيل في الإسكندرية؟",
          "أريد عروض على الهواتف والسماعات",
        ],
        filterContext: parsed.filterContext,
        providerUsed: "Google Gemini 3.7 Flash",
      };
    } catch (geminiErr) {
      console.error("Gemini API error, falling back to smart local matching engine:", geminiErr);
    }
  }

  // 3. Smart local NLP fallback engine
  const localResult = smartLocalMatchingEngine(userQuery, activeProducts);
  return {
    ...localResult,
    providerUsed: "Smart Local Engine (Catalog NLP Matcher)",
  };
}

export async function testAiConnection(provider: "openai" | "gemini", apiKey?: string, model?: string) {
  if (provider === "openai") {
    const key = apiKey || (await getOpenAiApiKey());
    if (!key) {
      return { success: false, error: "مفتاح OpenAI API Key غير موجود، يرجى إدخاله أولاً." };
    }
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: model || "gpt-4o-mini",
          messages: [
            { role: "system", content: "You are a test assistant. Answer in Arabic briefly." },
            { role: "user", content: "مرحباً، هل اتصال الذكاء الاصطناعي يعمل بنجاح في سوق AI؟" },
          ],
          max_tokens: 100,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        return { success: false, error: `فشل الاتصال بـ OpenAI (${res.status}): ${errText}` };
      }

      const data = await res.json();
      return {
        success: true,
        message: "تم الاتصال بـ OpenAI بنجاح!",
        responseSample: data.choices?.[0]?.message?.content || "اتصال نشط وفعال",
      };
    } catch (e: any) {
      return { success: false, error: `خطأ أثناء الاتصال: ${e.message}` };
    }
  } else {
    const key = apiKey || getGeminiApiKey();
    if (!key) {
      return { success: false, error: "مفتاح Gemini API Key غير موجود." };
    }
    try {
      const genAi = new GoogleGenAI({ apiKey: key });
      const resp = await genAi.models.generateContent({
        model: "gemini-3.7-flash",
        contents: "قل مرحباً سوق AI بالعربية",
      });
      return {
        success: true,
        message: "تم الاتصال بـ Gemini API بنجاح!",
        responseSample: resp.text,
      };
    } catch (e: any) {
      return { success: false, error: `خطأ أثناء الاتصال: ${e.message}` };
    }
  }
}

function smartLocalMatchingEngine(query: string, products: any[]): AiChatResponse {
  const normalized = query.toLowerCase().trim();

  // Extract budget number
  let maxPrice: number | undefined;
  const priceMatch =
    normalized.match(/(?:أقل من|تحت|بحدود|ميزانية|سعر|اقل من|حدود)\s*(\d+)/) ||
    normalized.match(/(\d+)\s*(?:جنيه|ج\.م|ج)/);
  if (priceMatch && priceMatch[1]) {
    maxPrice = parseFloat(priceMatch[1]);
  }

  // Extract city
  let detectedCity: string | undefined;
  if (normalized.includes("قاهرة") || normalized.includes("القاهرة")) detectedCity = "القاهرة";
  else if (
    normalized.includes("إسكندرية") ||
    normalized.includes("اسكندرية") ||
    normalized.includes("الاسكندرية")
  )
    detectedCity = "الإسكندرية";
  else if (normalized.includes("جيزة") || normalized.includes("الجيزة")) detectedCity = "الجيزة";

  // Score products
  const scored = products.map((prod) => {
    let score = 0;
    const nameNorm = prod.name.toLowerCase();
    const descNorm = (prod.description || "").toLowerCase();
    const catNorm = (prod.category || "").toLowerCase();
    const subNorm = (prod.sub_category || "").toLowerCase();
    const tagsNorm = (prod.tags || "").toLowerCase();
    const cityNorm = (prod.city || "").toLowerCase();

    if (maxPrice !== undefined) {
      if (prod.price <= maxPrice) {
        score += 5;
      } else {
        score -= 3;
      }
    }

    if (detectedCity && cityNorm.includes(detectedCity.toLowerCase())) {
      score += 4;
    }

    const keywords = [
      "هاتف",
      "موبايل",
      "سماعة",
      "ساعة",
      "أيربودز",
      "عباية",
      "فستان",
      "عطر",
      "بخور",
      "أزياء",
      "إلكترونيات",
      "شاومي",
      "سامسونج",
    ];
    for (const kw of keywords) {
      if (normalized.includes(kw)) {
        if (
          nameNorm.includes(kw) ||
          tagsNorm.includes(kw) ||
          catNorm.includes(kw) ||
          subNorm.includes(kw)
        ) {
          score += 6;
        }
      }
    }

    const tokens = normalized.split(/\s+/).filter((t) => t.length > 2);
    for (const t of tokens) {
      if (nameNorm.includes(t) || descNorm.includes(t) || tagsNorm.includes(t)) {
        score += 2;
      }
    }

    return { product: prod, score };
  });

  const matching = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.product);

  const matchedProductIds = matching.slice(0, 4).map((p) => p.id);

  let reply = "";
  if (matchedProductIds.length > 0) {
    reply = `أهلاً بك! لقد فحصت المنتجات المتاحة في "سوق AI" ووجدت لك ${matchedProductIds.length} من الخيارات الممتازة المطابقة لطلبك`;
    if (maxPrice) reply += ` بميزانية ${maxPrice} ج.م`;
    if (detectedCity) reply += ` في ${detectedCity}`;
    reply += `. يمكنك استعراض التفاصيل أدناه والطلب مباشرة أو إضافتها للسلة:`;
  } else {
    reply = `أهلاً بك في سوق AI! تفضل بطلب أي منتج (مثل: "هواتف في القاهرة"، "سماعات بلوتوث أقل من 1000 جنيه"، أو "عطور فاخرة") وسأقوم بالبحث الفوري بين جميع المتاجر لدينا لعرض أفضل العروض لك.`;
  }

  return {
    reply,
    matchedProductIds,
    suggestedPrompts: [
      "أريد هاتفًا أقل من 5000 جنيه في القاهرة",
      "ابحث لي عن عطور شرقية وبخور",
      "أريد فساتين وعبايات في الإسكندرية",
      "سماعات وساعات ذكية بأسعار مخفضة",
    ],
    filterContext: {
      maxPrice,
      city: detectedCity,
    },
  };
}
