"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Bot,
  Send,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Clock,
  Sparkles,
  ArrowRight,
  ChevronRight,
  MessageSquare,
} from "lucide-react";

export interface ExamAiTutorCardProps {
  attempt: any;
  questions: any[];
  computedStats: {
    totalQuestions: number;
    correctCount: number;
    wrongCount: number;
    skippedCount: number;
    accuracy: string;
    partStatsMap: Record<
      number,
      {
        part: number;
        correct: number;
        wrong: number;
        skipped: number;
        total: number;
        accuracy: string;
        questions: number[];
      }
    >;
    questionStatusList: Array<{
      q: number;
      part: number;
      userAns: string;
      correctAns: string;
      isCorrect: boolean;
      isWrong: boolean;
      isSkipped: boolean;
      statusText: string;
    }>;
  };
  testTitle?: string;
  selectedParts?: number[];
  onNavigateToQuestion?: (questionNumber: number) => void;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  time: string;
}

function FormattedMessageContent({
  content,
  role = "assistant",
}: {
  content: string;
  role?: "user" | "assistant";
}) {
  if (role === "user") {
    return (
      <div className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed">
        {content}
      </div>
    );
  }

  return (
    <div className="text-xs sm:text-sm leading-relaxed space-y-2 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-sm sm:text-base font-black text-[#121212] dark:text-white mt-3 mb-1.5 first:mt-0 border-b border-stone-200 dark:border-stone-700 pb-1">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-sm sm:text-[15px] font-black text-[#121212] dark:text-white mt-3 mb-1.5 first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-xs sm:text-sm font-black text-[#4F6131] dark:text-[#A3C46C] mt-2.5 mb-1 first:mt-0">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-xs sm:text-sm font-bold text-[#121212] dark:text-stone-200 mt-2 mb-1 first:mt-0">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="mb-2 last:mb-0 leading-relaxed text-[#121212] dark:text-stone-200">
              {children}
            </p>
          ),
          strong: ({ children }) => (
            <strong className="font-black text-[#121212] dark:text-white">
              {children}
            </strong>
          ),
          em: ({ children }) => (
            <em className="italic text-stone-700 dark:text-stone-300">
              {children}
            </em>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-5 mb-2 space-y-1 text-[#121212] dark:text-stone-200">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 mb-2 space-y-1 text-[#121212] dark:text-stone-200">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="leading-relaxed pl-0.5 marker:text-[#6B8045] marker:font-bold">
              {children}
            </li>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-[#6B8045] bg-[#F7F4EB] dark:bg-stone-800/70 pl-3 pr-2 py-1.5 my-2 rounded-r-lg text-stone-700 dark:text-stone-300 italic">
              {children}
            </blockquote>
          ),
          code: ({ children }) => (
            <code className="px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-mono text-[11px] sm:text-xs text-[#121212] dark:text-stone-200">
              {children}
            </code>
          ),
          hr: () => (
            <hr className="my-2.5 border-stone-200 dark:border-stone-700" />
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto my-2 rounded-lg border border-stone-200 dark:border-stone-700">
              <table className="w-full text-left border-collapse text-xs">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="px-2.5 py-1.5 bg-stone-100 dark:bg-stone-800 font-black border-b border-stone-200 dark:border-stone-700">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-2.5 py-1.5 border-b border-stone-100 dark:border-stone-800">
              {children}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export default function ExamAiTutorCard({
  attempt,
  questions,
  computedStats,
  testTitle = "Đề thi TOEIC",
  selectedParts: propSelectedParts,
  onNavigateToQuestion,
}: ExamAiTutorCardProps) {
  // 1. Phân biệt phạm vi bài làm: targetParts
  const targetParts = useMemo(() => {
    if (propSelectedParts && Array.isArray(propSelectedParts) && propSelectedParts.length > 0) {
      return [...propSelectedParts]
        .map(Number)
        .filter((n) => !isNaN(n) && n >= 1 && n <= 7)
        .sort((a, b) => a - b);
    }

    if (
      attempt?.selected_parts &&
      Array.isArray(attempt.selected_parts) &&
      attempt.selected_parts.length > 0
    ) {
      return [...attempt.selected_parts]
        .map(Number)
        .filter((n) => !isNaN(n) && n >= 1 && n <= 7)
        .sort((a, b) => a - b);
    }

    const available = [
      ...new Set(questions.map((q) => q.part_number)),
    ]
      .filter((n) => typeof n === "number" && n >= 1 && n <= 7)
      .sort((a, b) => a - b);

    return available.length > 0 ? available : [1, 2, 3, 4, 5, 6, 7];
  }, [propSelectedParts, attempt, questions]);

  const isFullTest = targetParts.length >= 7;

  // 2. Nhận xét tự động rule-based ở Frontend (0 API calls lúc load trang)
  const analysis = useMemo(() => {
    const weakList: Array<{
      part: number;
      correct: number;
      wrong: number;
      total: number;
      accuracyPct: number;
      wrongQuestions: number[];
    }> = [];

    const goodList: Array<{
      part: number;
      correct: number;
      total: number;
      accuracyPct: number;
    }> = [];

    const unansweredList: Array<{
      part: number;
      total: number;
    }> = [];

    let totalAnsweredInScope = 0;

    targetParts.forEach((p) => {
      const st = computedStats?.partStatsMap?.[p] || {
        part: p,
        correct: 0,
        wrong: 0,
        skipped: 0,
        total: 0,
      };

      const answered = st.correct + st.wrong;
      totalAnsweredInScope += answered;

      if (answered > 0) {
        const accPct = Math.round((st.correct / answered) * 100);

        if (accPct < 70) {
          const wrongQs = (computedStats?.questionStatusList || [])
            .filter((item) => item.part === p && item.isWrong)
            .map((item) => item.q);

          weakList.push({
            part: p,
            correct: st.correct,
            wrong: st.wrong,
            total: st.total,
            accuracyPct: accPct,
            wrongQuestions: wrongQs,
          });
        } else {
          goodList.push({
            part: p,
            correct: st.correct,
            total: st.total,
            accuracyPct: accPct,
          });
        }
      } else {
        unansweredList.push({
          part: p,
          total: st.total,
        });
      }
    });

    // Trường hợp đặc biệt: Full Test nộp sớm khi mới làm một phần nhỏ
    const isEarlySubmit =
      isFullTest && totalAnsweredInScope > 0 && unansweredList.length >= 4;

    return {
      weakList,
      goodList,
      unansweredList,
      totalAnsweredInScope,
      isEarlySubmit,
    };
  }, [targetParts, computedStats, isFullTest]);

  // 3. Tự động sinh Quick Action Chips (1 - 3 gợi ý)
  const quickActionChips = useMemo(() => {
    const chips: string[] = [];

    // Gợi ý câu hỏi sai ở các Part yếu
    analysis.weakList.forEach((weak) => {
      if (chips.length >= 3) return;
      if (weak.wrongQuestions.length > 0) {
        if (weak.wrongQuestions.length <= 3) {
          chips.push(`Giải thích các câu sai ở Part ${weak.part}`);
        } else {
          chips.push(`Phân tích lỗi sai Part ${weak.part}`);
        }
      }
    });

    // Gợi ý mẹo làm bài cho Part yếu nếu còn chỗ
    if (chips.length < 3) {
      analysis.weakList.forEach((weak) => {
        if (chips.length >= 3) return;
        const suggestion = `Mẹo tránh bẫy cho Part ${weak.part}`;
        if (!chips.includes(suggestion)) {
          chips.push(suggestion);
        }
      });
    }

    // Gợi ý cho Part chưa kịp làm trong phạm vi nếu còn chỗ
    if (analysis.unansweredList.length > 0 && chips.length < 3) {
      const p = analysis.unansweredList[0].part;
      chips.push(`Chiến lược phân bổ thời gian và mẹo làm Part ${p}`);
    }

    // Fallback nếu làm tốt toàn bộ
    if (chips.length === 0) {
      if (analysis.goodList.length > 0) {
        chips.push("Tổng hợp các điểm ngữ pháp cần lưu ý từ đề thi này");
        chips.push("Lộ trình ôn luyện tiếp theo để giữ vững phong độ");
      } else {
        chips.push("Gợi ý phương pháp nâng điểm thi TOEIC hiệu quả");
      }
    }

    return chips.slice(0, 3);
  }, [analysis]);

  // 4. Khung chat mini tích hợp (tự động khôi phục lịch sử hội thoại theo attempt_id)
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const attemptId = attempt?.id;
    const isUuid =
      typeof attemptId === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        attemptId
      );

    if (!isUuid) {
      setMessages([]);
      return;
    }

    const controller = new AbortController();
    const loadHistory = async () => {
      try {
        setHistoryLoading(true);
        const res = await fetch(
          `/api/ai-tutor/history?attempt_id=${encodeURIComponent(attemptId)}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data.success && Array.isArray(data.messages)) {
          const restored: ChatMessage[] = data.messages.map((m: any) => ({
            id: String(m.id || `${m.role}-${Date.now()}`),
            role: m.role === "user" ? "user" : "assistant",
            content: String(m.content || ""),
            time: m.created_at
              ? new Date(m.created_at).toLocaleTimeString("vi-VN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "",
          }));
          setMessages(restored);
        }
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          console.warn("Could not restore exam AI chat history:", err);
        }
      } finally {
        setHistoryLoading(false);
      }
    };

    loadHistory();
    return () => controller.abort();
  }, [attempt?.id]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      time: new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setLoading(true);

    try {
      const userAnswers = attempt?.user_answers || {};
      const questionDetails = questions
        .filter((q) => targetParts.includes(q.part_number))
        .map((q) => {
          const uAns = (
            userAnswers[q.question_number] ||
            userAnswers[String(q.question_number)] ||
            ""
          )
            .trim()
            .toUpperCase();
          const cAns = (q.correct_option || "A").trim().toUpperCase();
          return {
            questionNumber: q.question_number,
            partNumber: q.part_number,
            questionText: q.question_text || "",
            userAnswer: uAns || "Chưa trả lời",
            correctAnswer: cAns,
            options: q.options || {},
            explanation: q.explanation || "",
            transcript: q.transcript || "",
            isCorrect: Boolean(uAns && uAns === cAns),
          };
        });

      const examContext = {
        attemptId: attempt?.id,
        testTitle,
        selectedParts: targetParts,
        weakParts: analysis.weakList.map((w) => ({
          part: w.part,
          wrongCount: w.wrong,
          totalCount: w.total,
          wrongQuestions: w.wrongQuestions,
          accuracy: w.accuracyPct,
        })),
        goodParts: analysis.goodList.map((g) => ({
          part: g.part,
          correctCount: g.correct,
          totalCount: g.total,
          accuracy: g.accuracyPct,
        })),
        skippedPartsInScope: analysis.unansweredList.map((u) => u.part),
        questionDetails,
      };

      // Sliding window: giữ tối đa 8 tin nhắn gần nhất để duy trì mạch trò chuyện xuyên suốt
      const historyPayload = messages.slice(-8).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          examContext,
        }),
      });

      const data = await res.json();
      if (data.reply) {
        const botMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.reply,
          time: new Date().toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };
        setMessages((prev) => [...prev, botMsg]);
      } else {
        const errorMsg: ChatMessage = {
          id: `assistant-err-${Date.now()}`,
          role: "assistant",
          content:
            data.error ||
            "Hệ thống tạm thời bận, vui lòng thử lại câu hỏi trong giây lát.",
          time: new Date().toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };
        setMessages((prev) => [...prev, errorMsg]);
      }
    } catch (err) {
      console.error("AI Tutor chat error:", err);
      const netErrorMsg: ChatMessage = {
        id: `assistant-neterr-${Date.now()}`,
        role: "assistant",
        content:
          "Không thể kết nối đến máy chủ Gia sư AI. Vui lòng kiểm tra kết nối mạng và thử lại.",
        time: new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, netErrorMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#1B261A] rounded-2xl border-2 border-[#121212] dark:border-[#2F422B] shadow-[4px_4px_0_#121212] dark:shadow-[4px_4px_0_#0D150C] p-5 sm:p-7 w-full overflow-hidden transition-all">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b-2 border-stone-200 dark:border-stone-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FFD23F] border-2 border-[#121212] flex items-center justify-center shadow-[2px_2px_0_#121212] shrink-0">
            <Bot className="w-5 h-5 text-[#121212]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg sm:text-xl font-black text-[#121212] dark:text-white tracking-tight">
                Bảng đánh giá &amp; Chữa bài cùng Gia sư AI
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#E8F5E9] dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                Sẵn sàng hỗ trợ
              </span>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-stone-600 dark:text-stone-400 mt-0.5">
              Phân tích độ chính xác theo phạm vi bài làm và giải đáp trực tiếp từng câu hỏi
            </p>
          </div>
        </div>

        {/* Scope Indicator Badge */}
        <div className="shrink-0 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border-2 border-[#121212] bg-[#F7F4EB] dark:bg-stone-800 text-[#121212] dark:text-white shadow-[2px_2px_0_#121212]">
            <Sparkles className="w-3.5 h-3.5 text-[#6B8045]" />
            <span>
              {isFullTest
                ? "Phạm vi: Full Test (Part 1 - 7)"
                : `Phạm vi: Luyện tập (Part ${targetParts.join(", ")})`}
            </span>
          </span>
        </div>
      </div>

      {/* Evaluation Section (Rule-based kết quả ở Frontend) - Hiển thị khoảng 3 mục và cuộn xem tiếp */}
      <div className="py-4">
        <div className="space-y-3 max-h-[235px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-stone-300 dark:scrollbar-thumb-stone-700">
          {/* Tình huống đặc biệt: Nộp sớm bài Full Test khi mới làm một phần */}
          {analysis.isEarlySubmit && (
            <div className="p-3.5 rounded-xl border-2 border-amber-300 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/20 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  Bạn nộp bài khi mới hoàn thành một phần của đề thi Full Test.
                </p>
                <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                  Các phần chưa làm được ghi nhận bỏ trống. Dưới đây là phân tích chi tiết cho các phần bạn đã thực hiện để bạn củng cố kiến thức trước khi tiếp tục các phần tiếp theo.
                </p>
              </div>
            </div>
          )}

          {/* Danh sách Part yếu (dưới 70% đúng) */}
          {analysis.weakList.map((weak) => (
            <div
              key={weak.part}
              className="p-3.5 sm:p-4 rounded-xl border-2 border-rose-300 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm text-rose-950 dark:text-rose-200">
                      Part {weak.part}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-rose-200/80 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300">
                      Cần cải thiện (Đúng {weak.accuracyPct}%)
                    </span>
                  </div>
                  <p className="text-xs text-stone-700 dark:text-stone-300 font-medium mt-1">
                    Sai {weak.wrong}/{weak.total} câu.
                    {weak.wrongQuestions.length > 0 && (
                      <span className="ml-1 text-rose-700 dark:text-rose-300 font-bold">
                        Các câu làm sai: {weak.wrongQuestions.join(", ")}.
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Quick jump to wrong questions */}
              {weak.wrongQuestions.length > 0 && onNavigateToQuestion && (
                <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                  <span className="text-[11px] text-stone-500 font-semibold">
                    Xem câu:
                  </span>
                  {weak.wrongQuestions.slice(0, 5).map((qNum) => (
                    <button
                      key={qNum}
                      type="button"
                      onClick={() => onNavigateToQuestion(qNum)}
                      className="px-2 py-0.5 rounded-md text-xs font-black bg-white dark:bg-stone-800 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950 transition cursor-pointer"
                    >
                      #{qNum}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Danh sách Part làm tốt (từ 70% trở lên) */}
          {analysis.goodList.map((good) => (
            <div
              key={good.part}
              className="p-3.5 sm:p-4 rounded-xl border-2 border-emerald-300 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/20 flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm text-emerald-950 dark:text-emerald-200">
                      Part {good.part}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-200/80 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300">
                      Làm rất tốt ({good.accuracyPct}%)
                    </span>
                  </div>
                  <p className="text-xs text-stone-700 dark:text-stone-300 font-medium mt-1">
                    Đúng {good.correct}/{good.total} câu. Bạn đã nắm rất vững kiến thức và kỹ năng của phần này!
                  </p>
                </div>
              </div>
            </div>
          ))}

          {/* Các Part trong phạm vi nhưng chưa trả lời câu nào */}
          {analysis.unansweredList.map((unans) => (
            <div
              key={unans.part}
              className="p-3.5 rounded-xl border-2 border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/40 flex items-start gap-2.5"
            >
              <HelpCircle className="w-4 h-4 text-stone-400 dark:text-stone-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-xs text-stone-700 dark:text-stone-300">
                  Part {unans.part} (Trong phạm vi bài làm):
                </span>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5 font-medium">
                  Bạn chưa trả lời câu hỏi nào trong phần này. Hãy bấm vào các gợi ý bên dưới để nhận mẹo và phương pháp làm bài từ Gia sư AI nhé.
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Action Chips */}
      <div className="pt-2 pb-5 border-t border-stone-200 dark:border-stone-800">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs font-black uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Gợi ý hỏi nhanh:
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {quickActionChips.map((chipText, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(chipText)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#F7F4EB] dark:bg-stone-800 hover:bg-[#FFD23F] dark:hover:bg-[#FFD23F] text-[#121212] dark:text-stone-200 dark:hover:text-[#121212] border-2 border-[#121212] dark:border-stone-700 hover:border-[#121212] shadow-[2px_2px_0_#121212] transition-all cursor-pointer hover:-translate-y-0.5 disabled:opacity-50 disabled:pointer-events-none"
            >
              <span>{chipText}</span>
              <ArrowRight className="w-3 h-3 shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* Integrated Mini Chatbox */}
      <div className="bg-[#FAF9F5] dark:bg-stone-900/60 rounded-xl border-2 border-[#121212] dark:border-stone-700 p-4">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-stone-200 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#6B8045]" />
            <span className="text-xs font-extrabold text-[#121212] dark:text-white uppercase tracking-wider">
              Khung giải đáp cùng Gia sư AI
            </span>
          </div>
          <span className="text-[11px] text-stone-500 font-semibold">
            {messages.length === 0
              ? "Chưa có câu hỏi nào"
              : `${messages.length} tin nhắn`}
          </span>
        </div>

        {/* Message Thread - Tăng chiều cao để theo dõi và xem nội dung giải đáp thoải mái */}
        <div
          ref={chatScrollRef}
          className="space-y-3.5 min-h-[380px] max-h-[560px] sm:max-h-[620px] overflow-y-auto pr-1.5 scrollbar-thin scrollbar-thumb-stone-300 dark:scrollbar-thumb-stone-700 mb-3.5"
        >
          {historyLoading ? (
            <div className="text-center py-12 px-4">
              <div className="w-7 h-7 border-2 border-[#6B8045] border-t-transparent rounded-full animate-spin mx-auto mb-2.5" />
              <p className="text-xs font-bold text-stone-600 dark:text-stone-400">
                Đang khôi phục lịch sử trò chuyện của bài thi này...
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-12 px-4">
              <Bot className="w-10 h-10 text-stone-400 mx-auto mb-2.5" />
              <p className="text-xs sm:text-sm font-bold text-stone-700 dark:text-stone-300">
                Bạn cần giải thích câu hỏi nào trong bài thi vừa làm?
              </p>
              <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto">
                Gõ số câu (ví dụ: &quot;câu 1&quot;, &quot;tại sao câu 2 sai&quot;) hoặc bấm vào các nút gợi ý phía trên để bắt đầu hỏi đáp cùng Gia sư AI.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed max-w-[95%] sm:max-w-[88%] border-2 ${
                    msg.role === "user"
                      ? "bg-[#6B8045] text-white border-[#121212] rounded-tr-none shadow-[2px_2px_0_#121212]"
                      : "bg-white dark:bg-[#1B261A] text-[#121212] dark:text-white border-[#121212] dark:border-stone-700 rounded-tl-none shadow-[2px_2px_0_#121212]"
                  }`}
                >
                  <FormattedMessageContent content={msg.content} role={msg.role} />
                </div>
                <span className="text-[10px] text-stone-400 dark:text-stone-500 font-semibold mt-1 px-1">
                  {msg.time}
                </span>
              </div>
            ))
          )}

          {loading && (
            <div className="flex flex-col items-start">
              <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-none bg-white dark:bg-[#1B261A] border-2 border-[#121212] dark:border-stone-700 text-[#121212] dark:text-white text-xs flex items-center gap-2 shadow-[2px_2px_0_#121212]">
                <div className="w-2 h-2 rounded-full bg-[#6B8045] animate-ping" />
                <span className="font-bold text-stone-600 dark:text-stone-300">
                  Gia sư AI đang phân tích câu hỏi...
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputMessage);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            disabled={loading}
            placeholder="Hỏi về câu hỏi (ví dụ: 'câu 1', 'tại sao câu 2 sai', 'mẹo Part 1')..."
            className="flex-1 px-3.5 py-2 text-xs sm:text-sm bg-white dark:bg-stone-800 text-[#121212] dark:text-white placeholder:text-stone-400 border-2 border-[#121212] dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6B8045] disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={loading || !inputMessage.trim()}
            className="px-4 py-2 bg-[#FFD23F] hover:bg-[#FFE072] text-[#121212] font-black text-xs sm:text-sm border-2 border-[#121212] rounded-xl shadow-[2px_2px_0_#121212] hover:-translate-y-0.5 transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none flex items-center gap-1.5 shrink-0"
          >
            <span>Gửi</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
