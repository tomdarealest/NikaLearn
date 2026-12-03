"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, Calendar, CheckCircle2, Clock, RotateCcw } from "lucide-react";

export interface TestAttemptStat {
  id: string;
  test_id: string;
  test_title: string;
  display_label: string;
  is_full_test: boolean;
  selected_parts: number[];
  correct_count: number;
  wrong_count: number;
  skipped_count: number;
  total_questions: number;
  accuracy_rate: number;
  accuracy_display: string;
  time_taken_seconds: number;
  created_at: string;
  formatted_date: string;
  formatted_time: string;
  full_timestamp: string;
}

interface ExamAccuracyChartProps {
  username: string;
}

export default function ExamAccuracyChart({ username }: ExamAccuracyChartProps) {
  const [attempts, setAttempts] = useState<TestAttemptStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const fetchAttempts = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/users/${encodeURIComponent(username)}/test-attempts`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setAttempts(data.data);
      }
    } catch (err) {
      console.warn("Lỗi tải lịch sử bài thi:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (username) {
      fetchAttempts();
    }
  }, [username]);

  // Scroll to the right (most recent attempts) after data load
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = scrollContainerRef.current.scrollWidth;
    }
  }, [attempts]);

  // Calculations
  const totalAttempts = attempts.length;
  const avgAccuracy = totalAttempts > 0
    ? Math.round((attempts.reduce((sum, a) => sum + a.accuracy_rate, 0) / totalAttempts) * 10) / 10
    : 0;
  const maxAccuracy = totalAttempts > 0
    ? Math.max(...attempts.map((a) => a.accuracy_rate))
    : 0;

  const formatSeconds = (secs: number) => {
    if (!secs) return "0s";
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    if (m === 0) return `${s}s`;
    return `${m}m ${s}s`;
  };

  return (
    <div className="bg-white dark:bg-[#1B261A] rounded-2xl border-2 border-[#121212] dark:border-[#2F422B] shadow-[4px_4px_0_#121212] dark:shadow-[4px_4px_0_#0D150C] p-5 sm:p-7 w-full overflow-hidden">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b-2 border-stone-200 dark:border-stone-800">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-8 h-8 rounded-xl bg-[#FFD23F] border-2 border-[#121212] flex items-center justify-center shadow-[2px_2px_0_#121212]">
              <BarChart3 className="w-4 h-4 text-[#121212]" />
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-[#121212] dark:text-white tracking-tight">
              Tỉ lệ đúng làm bài thi
            </h3>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-stone-600 dark:text-stone-300">
            Biểu đồ cột ghi nhận tỉ lệ làm bài chính xác theo thời gian thực của từng lần thi
          </p>
        </div>

        {/* Quick summary stat badges */}
        {totalAttempts > 0 && (
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <div className="px-3.5 py-1.5 rounded-xl bg-[#F7F4EB] dark:bg-stone-800 border-2 border-[#121212] shadow-[2px_2px_0_#121212] text-center">
              <span className="block text-[10px] font-black uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Lượt làm bài
              </span>
              <span className="text-sm font-black text-[#121212] dark:text-white">
                {totalAttempts} lần
              </span>
            </div>

            <div className="px-3.5 py-1.5 rounded-xl bg-[#E0F2FE] dark:bg-sky-950 border-2 border-[#121212] shadow-[2px_2px_0_#121212] text-center">
              <span className="block text-[10px] font-black uppercase tracking-wider text-sky-800 dark:text-sky-300">
                Đúng TB
              </span>
              <span className="text-sm font-black text-[#0369A1] dark:text-sky-300">
                {avgAccuracy.toString().replace(".", ",")}%
              </span>
            </div>

            <div className="px-3.5 py-1.5 rounded-xl bg-[#FFD23F] border-2 border-[#121212] shadow-[2px_2px_0_#121212] text-center">
              <span className="block text-[10px] font-black uppercase tracking-wider text-[#121212]">
                Cao nhất
              </span>
              <span className="text-sm font-black text-[#121212]">
                {maxAccuracy.toString().replace(".", ",")}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Main Chart Body */}
      {loading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-[#6B8045] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : totalAttempts === 0 ? (
        <div className="text-center py-14 px-4">
          <div className="w-16 h-16 rounded-2xl bg-[#FFD23F] border-2 border-[#121212] shadow-[3px_3px_0_#121212] flex items-center justify-center text-[#121212] mx-auto mb-4">
            <BarChart3 className="w-8 h-8 stroke-[2.5]" />
          </div>
          <h4 className="text-xl font-black text-[#121212] dark:text-white mb-2 tracking-tight">
            Chưa có kết quả làm bài thi
          </h4>
          <p className="text-stone-600 dark:text-stone-400 font-semibold text-sm max-w-md mx-auto mb-6">
            Hãy bắt đầu làm đề thi TOEIC để hệ thống tự động đo lường và hiển thị tỉ lệ đúng của bạn trên biểu đồ!
          </p>
          <Link
            href="/exam"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border-2 border-[#121212] bg-[#6B8045] hover:bg-[#556834] text-white font-black text-sm shadow-[3px_3px_0_#121212] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#121212] transition-all"
          >
            <span>Luyện thi ngay</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </Link>
        </div>
      ) : (
        <div className="pt-6 pb-2">
          {/* Chart Viewport */}
          <div className="relative">
            {/* Horizontal Grid lines (0%, 25%, 50%, 75%, 100%) */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none select-none pr-2 pb-16">
              {[100, 75, 50, 25, 0].map((pct) => (
                <div key={pct} className="flex items-center w-full">
                  <span className="w-10 text-[10px] font-black text-stone-400 dark:text-stone-500 text-right pr-2">
                    {pct}%
                  </span>
                  <div className="flex-1 border-b border-dashed border-stone-200 dark:border-stone-800" />
                </div>
              ))}
            </div>

            {/* Scrollable Column Area */}
            <div
              ref={scrollContainerRef}
              className="pl-12 overflow-x-auto pb-4 pt-8 scrollbar-thin scrollbar-thumb-stone-300 dark:scrollbar-thumb-stone-700"
            >
              <div
                className="flex items-end gap-6 sm:gap-8 min-w-max pb-16 h-72 relative"
                style={{ minHeight: "280px" }}
              >
                {attempts.map((attempt, index) => {
                  const isHovered = hoveredIndex === index;
                  // Column height: percentage from 0% to 100%. Min 8% so low percentages like 1.5% are clearly visible
                  const normalizedHeight = attempt.accuracy_rate === 0
                    ? 5
                    : Math.max(8, Math.min(100, attempt.accuracy_rate));

                  // Determine color styling based on accuracy
                  let colBg = "bg-[#6B8045] hover:bg-[#556834]";
                  let badgeBg = "bg-[#121212] text-white";
                  if (attempt.accuracy_rate >= 80) {
                    colBg = "bg-[#7CB342] hover:bg-[#689F38]";
                    badgeBg = "bg-[#7CB342] text-white border-2 border-[#121212]";
                  } else if (attempt.accuracy_rate >= 50) {
                    colBg = "bg-[#FFD23F] hover:bg-[#FFE072]";
                    badgeBg = "bg-[#FFD23F] text-[#121212] border-2 border-[#121212]";
                  } else if (attempt.accuracy_rate < 10) {
                    colBg = "bg-[#A7D170] hover:bg-[#8EC252]";
                    badgeBg = "bg-[#A7D170] text-[#121212] border-2 border-[#121212]";
                  }

                  return (
                    <div
                      key={attempt.id}
                      className="flex flex-col items-center relative group"
                      onMouseEnter={() => setHoveredIndex(index)}
                      onMouseLeave={() => setHoveredIndex(null)}
                    >
                      {/* Accurate rate badge sitting directly on top of the bar */}
                      <div className="mb-2 transition-transform duration-200 group-hover:-translate-y-1">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-black tracking-wider whitespace-nowrap shadow-[1.5px_1.5px_0_#121212] ${badgeBg}`}
                        >
                          {attempt.accuracy_display}
                        </span>
                      </div>

                      {/* Bar Column */}
                      <div className="w-14 sm:w-16 flex items-end justify-center h-48">
                        <div
                          className={`w-full rounded-t-xl border-2 border-[#121212] shadow-[3px_0_0_#121212] transition-all duration-300 cursor-pointer ${colBg} ${
                            isHovered ? "ring-4 ring-[#FFD23F] -translate-y-1 shadow-[4px_0_0_#121212]" : ""
                          }`}
                          style={{
                            height: `${normalizedHeight}%`,
                            maxHeight: "100%",
                          }}
                        />
                      </div>

                      {/* Labels below the base: 1) Part / Test name, 2) Real-time date */}
                      <div className="absolute top-full mt-2 flex flex-col items-center text-center w-20">
                        {/* Part / Test Name */}
                        <span className="text-xs font-black text-[#121212] dark:text-white truncate max-w-full">
                          {attempt.display_label}
                        </span>
                        {/* Real-time date of attempt */}
                        <span className="text-[10px] font-extrabold text-stone-500 dark:text-stone-400 mt-0.5 whitespace-nowrap">
                          {attempt.formatted_date}
                        </span>
                      </div>

                      {/* Interactive Hover Tooltip */}
                      {isHovered && (
                        <div
                          className="absolute z-50 bottom-full mb-10 w-52 bg-[#121212] text-white p-3 rounded-2xl border-2 border-[#FFD23F] shadow-[4px_4px_0_#FFD23F] pointer-events-none animate-in fade-in zoom-in-95 duration-150"
                        >
                          <div className="border-b border-stone-700 pb-1.5 mb-2 flex items-center justify-between">
                            <span className="font-black text-xs text-[#FFD23F] truncate">
                              {attempt.test_title}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 bg-white/10 rounded font-bold text-stone-300">
                              {attempt.is_full_test ? "Full 7 Part" : `Part ${attempt.selected_parts.join(', ')}`}
                            </span>
                          </div>

                          <div className="space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-stone-400">Tỉ lệ đúng:</span>
                              <span className="font-black text-[#FFD23F] text-sm">
                                {attempt.accuracy_display}
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="text-stone-400">Số câu đúng:</span>
                              <span className="font-bold text-emerald-400">
                                {attempt.correct_count} / {attempt.total_questions} câu
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="text-stone-400">Thời gian làm:</span>
                              <span className="font-semibold text-stone-200">
                                {formatSeconds(attempt.time_taken_seconds)}
                              </span>
                            </div>

                            <div className="flex items-center justify-between pt-1 border-t border-stone-800 text-[10px] text-stone-400">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-[#FFD23F]" />
                                {attempt.full_timestamp}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer Info */}
          <div className="mt-4 pt-3 border-t-2 border-stone-100 dark:border-stone-800/80 flex items-center justify-between text-xs font-semibold text-stone-500 dark:text-stone-400 flex-wrap gap-2">
            <span>
              Tự động lưu và cập nhật sau mỗi lần nộp bài thi
            </span>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#7CB342] border border-[#121212]" />
                <span>&ge; 80% (Xuất sắc)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#FFD23F] border border-[#121212]" />
                <span>&ge; 50% (Đạt)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#A7D170] border border-[#121212]" />
                <span>&lt; 50%</span>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
