import React, { useState, useEffect, useRef } from "react";
import { Product, ChatMessage } from "../types";
import { 
  Bot, 
  User as UserIcon, 
  Send, 
  Sparkles, 
  Zap, 
  ShoppingBag, 
  Mic, 
  RefreshCw, 
  MapPin, 
  Star,
  CheckCircle,
  HelpCircle,
  ExternalLink
} from "lucide-react";

interface AiChatViewProps {
  initialPrompt?: string;
  onSelectProduct: (product: Product) => void;
  onInstantOrder: (product: Product) => void;
}

export const AiChatView: React.FC<AiChatViewProps> = ({
  initialPrompt,
  onSelectProduct,
  onInstantOrder,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg_welcome",
      sender: "ai",
      text: "أهلاً بك في المساعد الذكي لـ سوق AI! 🌟\n\nأنا هنا لمساعدتك في العثور على أي منتج تريده بميزانيتك ومدينتك. كيف يمكنني خدمتك اليوم؟",
      timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
      suggestedPrompts: [
        "📱 أريد هاتفًا أقل من 5000 جنيه في القاهرة",
        "✨ ابحث لي عن عطور رجالية فخمة",
        "👗 فساتين وعبايات راقية في الإسكندرية",
        "🎧 سماعات بلوتوث عازلة للضوضاء"
      ]
    }
  ]);

  const [inputPrompt, setInputPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      handleSend(initialPrompt);
    }
  }, [initialPrompt]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputPrompt).trim();
    if (!text || isLoading) return;

    const userMsgId = `user_${Date.now()}`;
    const newMessages: ChatMessage[] = [
      ...messages,
      {
        id: userMsgId,
        sender: "user",
        text,
        timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })
      }
    ];

    setMessages(newMessages);
    setInputPrompt("");
    setIsLoading(true);

    try {
      // Build brief history format for backend
      const history = newMessages.slice(-6).map((m) => ({
        role: m.sender === "user" ? "user" : "model",
        content: m.text
      }));

      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text, history })
      });

      const data = await res.json();

      const aiMsgId = `ai_${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: aiMsgId,
          sender: "ai",
          text: data.reply || "عذراً، لم أتمكن من استخراج النتائج بدقة، يرجى إعادة صياغة السؤال.",
          timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
          products: data.products || [],
          suggestedPrompts: data.suggestedPrompts || [
            "أريد منتجات أقل من 1000 جنيه",
            "هل يوجد شحن لمحافظات أخرى؟",
            "عرض تفاصيل المنتج"
          ],
          filterContext: data.filterContext
        }
      ]);
    } catch (error) {
      console.error("AI Chat error:", error);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai_${Date.now()}`,
          sender: "ai",
          text: "حدث خطأ غير متوقع أثناء الاتصال بالذكاء الاصطناعي. يمكنك تكرار السؤال أو تصفح المنتجات من الرئيسية.",
          timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVoiceInput = () => {
    setIsRecording(true);
    // Simulate voice recording recognition for realistic Egyptian prompt
    setTimeout(() => {
      setIsRecording(false);
      setInputPrompt("أريد هاتف شاومي بميزانية 5000 جنيه في القاهرة");
    }, 1500);
  };

  const resetChat = () => {
    setMessages([
      {
        id: "msg_welcome",
        sender: "ai",
        text: "تم بدء محادثة جديدة! 🌟 اكتب لي طلبك بالتفصيل وسأبحث لك عن أفضل الخيارات في سوق AI.",
        timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
        suggestedPrompts: [
          "📱 أريد هاتفًا أقل من 5000 جنيه في القاهرة",
          "✨ ابحث لي عن عطور رجالية فخمة",
          "👗 فساتين وعبايات راقية في الإسكندرية",
          "🎧 سماعات وساعات ذكية"
        ]
      }
    ]);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-125px)] max-w-md mx-auto">
      
      {/* Top Chat Info Header */}
      <div className="px-4 py-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between z-10">
        <div className="flex items-center gap-2.5">
          <div className="relative w-9 h-9 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-sm">
            <Bot className="w-4.5 h-4.5" />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white dark:border-slate-900" />
          </div>
          <div>
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>المساعد الذكي (سوق AI)</span>
              <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded-md">نشط</span>
            </h2>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              يفهم طلبك ويرشح لك أفضل المنتجات فوراً
            </p>
          </div>
        </div>

        <button
          onClick={resetChat}
          className="p-2 rounded-2xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="محادثة جديدة"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.sender === "user";

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-start" : "items-end"} space-y-1.5 animate-in fade-in slide-in-from-bottom-2 duration-200`}
            >
              {/* Message Bubble */}
              <div className="flex items-end gap-2 max-w-[90%]">
                {!isUser && (
                  <div className="w-7 h-7 rounded-2xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                )}

                <div
                  className={`px-4 py-3 rounded-3xl text-xs leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? "bg-blue-600 text-white rounded-br-sm shadow-md shadow-blue-600/20 font-medium"
                      : "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200/90 dark:border-slate-800 rounded-bl-sm shadow-xs"
                  }`}
                >
                  {msg.text}
                </div>

                {isUser && (
                  <div className="w-7 h-7 rounded-2xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center flex-shrink-0 shadow-xs mb-1">
                    <UserIcon className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>

              {/* Matched Product Cards Carousel in AI Response */}
              {msg.products && msg.products.length > 0 && (
                <div className="w-full pl-8 pr-2 space-y-2 mt-2">
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-blue-700 dark:text-blue-400">
                    <span className="flex items-center gap-1">
                      <ShoppingBag className="w-3.5 h-3.5" />
                      المنتجات المرشحة لطلبك ({msg.products.length}):
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {msg.products.map((prod) => (
                      <div
                        key={prod.id}
                        onClick={() => onSelectProduct(prod)}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 rounded-3xl p-3 flex items-center gap-3 cursor-pointer active:scale-[0.99] transition shadow-xs"
                      >
                        <img
                          src={prod.images && prod.images[0] ? prod.images[0] : "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200"}
                          alt={prod.name}
                          className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-800"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold truncate">
                              {prod.store_name}
                            </span>
                            <div className="flex items-center gap-0.5 text-[9px] text-slate-500">
                              <MapPin className="w-2.5 h-2.5" />
                              <span>{prod.city}</span>
                            </div>
                          </div>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {prod.name}
                          </h4>
                          <div className="flex items-center justify-between pt-0.5">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                              {prod.price.toLocaleString("ar-EG")} ج.م
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onInstantOrder(prod);
                              }}
                              className="px-3 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-1 shadow-xs active:scale-95 transition"
                            >
                              <Zap className="w-2.5 h-2.5 fill-current" />
                              <span>طلب مباشر</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Dynamic Suggested Next Prompts */}
              {msg.suggestedPrompts && msg.suggestedPrompts.length > 0 && (
                <div className="w-full flex gap-1.5 overflow-x-auto no-scrollbar pt-1 pr-8">
                  {msg.suggestedPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSend(prompt)}
                      className="text-[11px] px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/70 border border-blue-200/80 dark:border-blue-800 text-blue-700 dark:text-blue-300 whitespace-nowrap active:scale-95 transition hover:bg-blue-100"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {/* Timestamp */}
              <span className="text-[9px] text-slate-400 dark:text-slate-500 px-2">
                {msg.timestamp}
              </span>
            </div>
          );
        })}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex items-end gap-2 max-w-[85%] animate-in fade-in">
            <div className="w-7 h-7 rounded-2xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs mb-1">
              <Sparkles className="w-3.5 h-3.5 animate-spin" />
            </div>
            <div className="px-4 py-3 rounded-3xl rounded-bl-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 shadow-xs">
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
              <span className="text-[11px] font-medium">جاري فحص كتالوج المتاجر والأسعار...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form Bar */}
      <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          {/* Voice/Mic button */}
          <button
            type="button"
            onClick={handleVoiceInput}
            className={`p-2.5 rounded-2xl border transition active:scale-95 flex items-center justify-center ${
              isRecording
                ? "bg-rose-500 text-white border-rose-500 animate-pulse"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
            }`}
            title="البحث الصوتي"
          >
            <Mic className="w-4 h-4" />
          </button>

          {/* Text Input */}
          <input
            type="text"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder={isRecording ? "جاري الاستماع لطلبك..." : "اطلب أي منتج (مثال: هاتف أقل من 5000 ج.م)..."}
            className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
          />

          {/* Send Button */}
          <button
            type="submit"
            disabled={!inputPrompt.trim() || isLoading}
            className={`p-2.5 rounded-2xl text-white font-bold transition active:scale-95 shadow-md flex items-center justify-center ${
              inputPrompt.trim() && !isLoading
                ? "bg-blue-600 hover:bg-blue-700 shadow-blue-600/20"
                : "bg-slate-300 dark:bg-slate-700 cursor-not-allowed opacity-60"
            }`}
          >
            <Send className="w-4 h-4 rotate-180" />
          </button>
        </form>
      </div>

    </div>
  );
};
