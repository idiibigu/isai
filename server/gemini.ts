import { GoogleGenAI } from "@google/genai";
import { getDb, queryAll } from "./db";

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

export interface AiChatMessage {
  role: "user" | "model" | "assistant";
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
}

export async function processShoppingChat(
  userQuery: string,
  history: AiChatMessage[] = []
): Promise<AiChatResponse> {
  const db = await getDb();
  
  // Fetch active products with store names for context
  const activeProducts = queryAll(
    db,
    `SELECT p.id, p.name, p.description, p.price, p.category, p.sub_category, p.tags, p.city, s.name as store_name
     FROM products p
     JOIN stores s ON p.store_id = s.id
     WHERE p.status = 'active' AND s.status = 'approved'`
  );

  const ai = getAiClient();

  if (ai) {
    try {
      const catalogContext = JSON.stringify(
        activeProducts.map((p) => ({
          id: p.id,
          name: p.name,
          price: `${p.price} جنيه مصري`,
          category: p.category,
          subCategory: p.sub_category,
          city: p.city,
          store: p.store_name,
          tags: JSON.parse(p.tags || "[]"),
          description: p.description
        }))
      );

      const systemPrompt = `أنت المساعد الذكي وخبير التسوق لمنصة "سوق AI" في مصر والعالم العربي.
وظيفتك مساعدة المشترين في العثور على أفضل المنتجات المناسبة لطلبهم بميزانيتهم ومدينتهم وذوقهم من بين المتاجر المسجلة لدينا.

الكتالوج الحالي للمنتجات المتاحة في قاعدة البيانات:
${catalogContext}

قواعد الإجابة:
1. تحدث باللغة العربية بأسلوب ودود ومحترف ولهجة مصرية/عربية راقية وسهلة الفهم.
2. حلل طلب المشتري بدقة (الميزانية بالسعر، المدينة/المحافظة، نوع المنتج، المواصفات).
3. رشح المنتجات المطابقة من الكتالوج فقط، واذكر في ردك أسماء المنتجات وأسعارها ومميزاتها، وما إذا كانت ضمن الميزانية المطلوبة.
4. إذا لم يحدد المشتري ميزانية أو مدينة، يمكنك إرشاده وسؤاله بلطف أو عرض أفضل الخيارات المتاحة.
5. أعد الإجابة بتنسيق JSON حصراً بهذا الهيكل:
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

      const response = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `${systemPrompt}\n\nسجل المحادثة السابقة: ${JSON.stringify(
                  history.slice(-4)
                )}\n\nطلب المشتري الحالي: "${userQuery}"`
              }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json"
        }
      });

      const responseText = response.text || "{}";
      const parsed = JSON.parse(responseText);

      return {
        reply: parsed.reply || "يسعدني مساعدتك في العثور على المنتجات الأنسب لك!",
        matchedProductIds: Array.isArray(parsed.matchedProductIds) ? parsed.matchedProductIds : [],
        suggestedPrompts: Array.isArray(parsed.suggestedPrompts) ? parsed.suggestedPrompts : [
          "أريد منتجات أقل من 1000 جنيه",
          "هل يتوفر توصيل في الإسكندرية؟",
          "أريد عروض على الهواتف والسماعات"
        ],
        filterContext: parsed.filterContext
      };
    } catch (error) {
      console.error("Gemini API error, falling back to smart local matching engine:", error);
    }
  }

  // Smart local fallback NLP engine if GEMINI_API_KEY is not set or request fails
  return smartLocalMatchingEngine(userQuery, activeProducts);
}

function smartLocalMatchingEngine(query: string, products: any[]): AiChatResponse {
  const normalized = query.toLowerCase().trim();

  // Extract budget number e.g., "أقل من 5000", "5000 جنيه", "تحت 1000"
  let maxPrice: number | undefined;
  const priceMatch = normalized.match(/(?:أقل من|تحت|بحدود|ميزانية|سعر|اقل من|حدود)\s*(\d+)/) ||
                     normalized.match(/(\d+)\s*(?:جنيه|ج\.م|ج)/);
  if (priceMatch && priceMatch[1]) {
    maxPrice = parseFloat(priceMatch[1]);
  }

  // Extract city
  let detectedCity: string | undefined;
  if (normalized.includes("قاهرة") || normalized.includes("القاهرة")) detectedCity = "القاهرة";
  else if (normalized.includes("إسكندرية") || normalized.includes("اسكندرية") || normalized.includes("الاسكندرية")) detectedCity = "الإسكندرية";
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

    // Check price boundary
    if (maxPrice !== undefined) {
      if (prod.price <= maxPrice) {
        score += 5;
      } else {
        score -= 3;
      }
    }

    // Check city
    if (detectedCity && cityNorm.includes(detectedCity.toLowerCase())) {
      score += 4;
    }

    // Keyword matching
    const keywords = ["هاتف", "موبايل", "سماعة", "ساعة", "أيربودز", "عباية", "فستان", "عطر", "بخور", "أزياء", "إلكترونيات"];
    for (const kw of keywords) {
      if (normalized.includes(kw)) {
        if (nameNorm.includes(kw) || tagsNorm.includes(kw) || catNorm.includes(kw) || subNorm.includes(kw)) {
          score += 6;
        }
      }
    }

    // General token matches
    const tokens = normalized.split(/\s+/).filter(t => t.length > 2);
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
      "سماعات وساعات ذكية بأسعار مخفضة"
    ],
    filterContext: {
      maxPrice,
      city: detectedCity
    }
  };
}
