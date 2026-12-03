"use client";

import { useMemo } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  Filter,
  ListOrdered,
  ChevronDown,
} from "lucide-react";

export interface QuestionAnswer {
  id?: string;
  content: string;
  is_correct: boolean;
  sort_order?: number;
}

export interface QuestionItem {
  id: string;
  content: string;
  explanation: string;
  points: number;
  sort_order: number;
  audio_url?: string | null;
  image_url?: string | null;
  transcript?: string | null;
  part_number?: number | null;
  question_number?: number | null;
  answers: QuestionAnswer[];
}

export interface QuestionQualityResult {
  qNum: number;
  partNum: number;
  isComplete: boolean;
  missingReasons: string[];
}

export const TOEIC_PARTS_CONFIG = [
  { part: 1, label: "Part 1", range: "1–6", start: 1, end: 6, total: 6 },
  { part: 2, label: "Part 2", range: "7–31", start: 7, end: 31, total: 25 },
  { part: 3, label: "Part 3", range: "32–70", start: 32, end: 70, total: 39 },
  { part: 4, label: "Part 4", range: "71–100", start: 71, end: 100, total: 30 },
  { part: 5, label: "Part 5", range: "101–130", start: 101, end: 130, total: 30 },
  { part: 6, label: "Part 6", range: "131–146", start: 131, end: 146, total: 16 },
  { part: 7, label: "Part 7", range: "147–200", start: 147, end: 200, total: 54 },
];

export function getPartFromQuestionNumber(num: number): number {
  if (num <= 6) return 1;
  if (num <= 31) return 2;
  if (num <= 70) return 3;
  if (num <= 100) return 4;
  if (num <= 130) return 5;
  if (num <= 146) return 6;
  return 7;
}

export function checkQuestionQuality(
  q: QuestionItem,
  index: number
): QuestionQualityResult {
  const qNum = q.question_number || index + 1;
  const partNum = q.part_number || getPartFromQuestionNumber(qNum);

  const hasCorrectAnswer = q.answers?.some((a) => a.is_correct) ?? false;
  const validAnswers = q.answers?.filter((a) => a.content?.trim()) || [];
  const hasValidAnswers = validAnswers.length >= 2;
  const hasExplanation = Boolean(q.explanation?.trim());

  let hasRequiredMedia = true;
  const missingReasons: string[] = [];

  if (!hasCorrectAnswer) missingReasons.push("Chưa chọn đáp án đúng");
  if (!hasValidAnswers) missingReasons.push("Thiếu đáp án lựa chọn");
  if (!hasExplanation) missingReasons.push("Chưa có lời giải chi tiết");

  if (partNum === 1) {
    if (!q.audio_url?.trim()) {
      hasRequiredMedia = false;
      missingReasons.push("Thiếu file Audio MP3");
    }
    if (!q.image_url?.trim()) {
      hasRequiredMedia = false;
      missingReasons.push("Thiếu ảnh mô tả");
    }
  } else if (partNum >= 2 && partNum <= 4) {
    if (!q.audio_url?.trim()) {
      hasRequiredMedia = false;
      missingReasons.push("Thiếu file Audio MP3");
    }
  }

  const isComplete =
    hasCorrectAnswer && hasValidAnswers && hasExplanation && hasRequiredMedia;

  return {
    qNum,
    partNum,
    isComplete,
    missingReasons,
  };
}

interface AdminQuestionNavigatorProps {
  questions: QuestionItem[];
  activeQuestionNum: number | null;
  onSelectQuestion: (qNum: number, qId: string) => void;
  filterOnlyMissing: boolean;
  onToggleFilterMissing: (value: boolean) => void;
  onScrollToTop: () => void;
  onScrollToBottom: () => void;
}

export default function AdminQuestionNavigator({
  questions,
  activeQuestionNum,
  onSelectQuestion,
  filterOnlyMissing,
  onToggleFilterMissing,
  onScrollToTop,
  onScrollToBottom,
}: AdminQuestionNavigatorProps) {
  // Map index & check quality
  const qualityMap = useMemo(() => {
    const map = new Map<number, QuestionQualityResult & { id: string }>();
    questions.forEach((q, idx) => {
      const res = checkQuestionQuality(q, idx);
      map.set(res.qNum, { ...res, id: q.id });
    });
    return map;
  }, [questions]);

  // Summary counts
  const summary = useMemo(() => {
    let completeCount = 0;
    let missingCount = 0;

    qualityMap.forEach((val) => {
      if (val.isComplete) completeCount++;
      else missingCount++;
    });

    return {
      total: questions.length,
      completeCount,
      missingCount,
    };
  }, [questions, qualityMap]);

  // Questions grouped by TOEIC Part
  const partGroups = useMemo(() => {
    return TOEIC_PARTS_CONFIG.map((cfg) => {
      const partQuestions = questions
        .map((q, idx) => {
          const qNum = q.question_number || idx + 1;
          const info = qualityMap.get(qNum) || {
            qNum,
            partNum: cfg.part,
            isComplete: false,
            missingReasons: ["Chưa có dữ liệu"],
            id: q.id,
          };
          return { q, info };
        })
        .filter((item) => {
          const p = item.q.part_number || getPartFromQuestionNumber(item.info.qNum);
          return p === cfg.part;
        })
        .sort((a, b) => a.info.qNum - b.info.qNum);

      const partMissingCount = partQuestions.filter(
        (item) => !item.info.isComplete
      ).length;

      return {
        ...cfg,
        questions: partQuestions,
        missingCount: partMissingCount,
      };
    });
  }, [questions, qualityMap]);

  return (
    <div className="bg-white dark:bg-[#1A2417] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col max-h-[calc(100vh-6rem)]">
      {/* 1. Header: Thống kê tổng quan */}
      <div className="p-4 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-white/5 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListOrdered className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="font-bold text-sm text-slate-800 dark:text-white">
              Bảng điều hướng câu hỏi
            </h3>
          </div>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 font-mono bg-slate-200/70 dark:bg-white/10 px-2 py-0.5 rounded-full">
            {summary.total}/200 câu
          </span>
        </div>

        {/* Status badges */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-1.5 p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <span className="font-bold">{summary.completeCount}</span>
              <span className="text-[11px] block text-emerald-600/80 dark:text-emerald-400/80">
                Hoàn chỉnh
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 p-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <div className="min-w-0">
              <span className="font-bold">{summary.missingCount}</span>
              <span className="text-[11px] block text-amber-600/80 dark:text-amber-400/80">
                Thiếu dữ liệu
              </span>
            </div>
          </div>
        </div>

        {/* Quick Filter Button */}
        <button
          type="button"
          onClick={() => onToggleFilterMissing(!filterOnlyMissing)}
          className={`w-full py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            filterOnlyMissing
              ? "bg-amber-600 text-white shadow-xs hover:bg-amber-700"
              : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60"
          }`}
        >
          <Filter className="w-3.5 h-3.5" />
          <span>
            {filterOnlyMissing
              ? "Đang lọc: Câu thiếu dữ liệu"
              : `Chỉ hiện câu thiếu dữ liệu (${summary.missingCount})`}
          </span>
        </button>
      </div>

      {/* 2. Danh sách câu hỏi chia theo Part (Scrollable) */}
      <div className="p-4 space-y-4 flex-1 overflow-y-auto scrollbar-thin">
        {partGroups.map((group) => {
          if (group.questions.length === 0) return null;

          return (
            <div key={group.part} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 pb-1 border-b border-slate-100 dark:border-slate-800/80">
                <span>
                  Part {group.part}{" "}
                  <span className="text-[11px] font-normal text-slate-400">
                    ({group.range})
                  </span>
                </span>
                {group.missingCount > 0 ? (
                  <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/50 px-1.5 py-0.2 rounded-md">
                    {group.missingCount} thiếu
                  </span>
                ) : (
                  <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                    Đầy đủ
                  </span>
                )}
              </div>

              {/* Grid ô câu hỏi */}
              <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 xl:grid-cols-6 gap-1.5 pt-0.5">
                {group.questions.map(({ q, info }) => {
                  const isActive = activeQuestionNum === info.qNum;
                  const isComp = info.isComplete;

                  let cellStyle =
                    "bg-emerald-50 text-emerald-700 border border-emerald-200/80 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800/50";
                  if (!isComp) {
                    cellStyle =
                      "bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800/60 font-bold";
                  }

                  if (isActive) {
                    cellStyle +=
                      " ring-2 ring-blue-600 dark:ring-blue-400 scale-105 shadow-xs font-black z-10";
                  }

                  const tooltip = isComp
                    ? `Câu ${info.qNum}: Đầy đủ dữ liệu`
                    : `Câu ${info.qNum}: ${info.missingReasons.join(" · ")}`;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      title={tooltip}
                      onClick={() => onSelectQuestion(info.qNum, q.id)}
                      className={`h-7 rounded-lg text-xs font-medium flex items-center justify-center transition active:scale-95 cursor-pointer relative ${cellStyle}`}
                    >
                      {info.qNum}
                      {!isComp && (
                        <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-amber-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Footer: Phím tắt cuộn nhanh */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-white/5 flex items-center justify-between gap-2 text-xs font-semibold shrink-0">
        <button
          type="button"
          onClick={onScrollToTop}
          className="flex-1 py-1.5 px-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1 transition cursor-pointer"
        >
          <ArrowUp className="w-3.5 h-3.5 text-blue-600" />
          <span>Lên đầu</span>
        </button>

        <button
          type="button"
          onClick={onScrollToBottom}
          className="flex-1 py-1.5 px-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1 transition cursor-pointer"
        >
          <ArrowDown className="w-3.5 h-3.5 text-blue-600" />
          <span>Cuối đề</span>
        </button>
      </div>
    </div>
  );
}
