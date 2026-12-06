'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Search,
  CheckCircle2,
  Clock,
  Send,
  ExternalLink,
  RotateCcw,
  User,
  Filter,
  FileText,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
  ShieldAlert,
  Edit3,
  Loader,
  BarChart2,
  Target,
  Award,
} from 'lucide-react';
import { useAdminAccess } from '@/lib/hooks/useAdminAccess';
import { useAuth } from '@/contexts/AuthContext';
import type { StudentAttemptItem } from '@/lib/student-results-service';

export default function AdminStudentResultsPage() {
  const { loading: authLoading, hasAccess } = useAdminAccess();
  const { user: currentUser } = useAuth();

  const [attempts, setAttempts] = useState<StudentAttemptItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [examFilter, setExamFilter] = useState<string>('all');
  const [feedbackFilter, setFeedbackFilter] = useState<'all' | 'unreviewed' | 'reviewed'>('all');

  // Inline feedback editing state
  const [editingAttemptId, setEditingAttemptId] = useState<string | null>(null);
  const [feedbackInput, setFeedbackInput] = useState<string>('');
  const [submittingFeedback, setSubmittingFeedback] = useState<boolean>(false);

  // Fetch attempts
  const fetchAttempts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (examFilter !== 'all') params.set('test_id', examFilter);
      if (feedbackFilter === 'reviewed') params.set('has_feedback', 'true');
      if (feedbackFilter === 'unreviewed') params.set('has_feedback', 'false');
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await fetch(`/api/admin/student-results?${params.toString()}`);
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Lỗi khi tải danh sách bài làm sinh viên');
      }

      setAttempts(data.data || []);
    } catch (err: any) {
      setError(err.message || 'Không thể tải danh sách kết quả bài làm');
    } finally {
      setLoading(false);
    }
  }, [examFilter, feedbackFilter, searchQuery]);

  useEffect(() => {
    if (!authLoading && hasAccess) {
      fetchAttempts();
    }
  }, [authLoading, hasAccess, fetchAttempts]);

  // Handle saving feedback
  const handleSaveFeedback = async (attemptId: string) => {
    if (!feedbackInput.trim()) {
      alert('Vui lòng nhập nội dung nhận xét trước khi lưu.');
      return;
    }

    try {
      setSubmittingFeedback(true);
      const res = await fetch('/api/admin/student-results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attempt_id: attemptId,
          feedback: feedbackInput.trim(),
          teacher_id: currentUser?.id,
          teacher_name: currentUser?.full_name || currentUser?.username || 'Giáo viên',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Lỗi khi lưu nhận xét');
      }

      setEditingAttemptId(null);
      setFeedbackInput('');
      await fetchAttempts();
    } catch (err: any) {
      alert(err.message || 'Lưu nhận xét thất bại');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  // Unique exams for filter dropdown
  const uniqueExams = useMemo(() => {
    const map = new Map<string, string>();
    attempts.forEach((a) => {
      map.set(a.test_id, a.test_title);
    });
    return Array.from(map.entries());
  }, [attempts]);

  // Summary statistics
  const stats = useMemo(() => {
    const total = attempts.length;
    const reviewed = attempts.filter((a) => a.teacher_feedback && a.teacher_feedback.trim()).length;
    const unreviewed = total - reviewed;
    const avgScore =
      total > 0
        ? Math.round(
            (attempts.reduce((sum, a) => sum + (a.correct_count / (a.total_questions || 200)) * 100, 0) /
              total) *
              10
          ) / 10
        : 0;

    return {
      total,
      reviewed,
      unreviewed,
      avgScore,
    };
  }, [attempts]);

  const formatSeconds = (totalSecs: number) => {
    const m = Math.floor(totalSecs / 60);
    const s = totalSecs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const formatDate = (isoStr: string) => {
    try {
      const date = new Date(isoStr);
      return date.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-[#121212] tracking-tight">
              Kết quả bài làm SV
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-[#6B8045] text-white border border-[#121212]">
              Dành cho Giảng viên
            </span>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm font-medium mt-1">
            Theo dõi danh sách bài thi được sinh viên chia sẻ, đánh giá năng lực làm bài và gửi nhận xét chuyên môn trực tiếp.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchAttempts}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-[#121212] font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[2px_2px_0_#121212] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer self-start sm:self-auto"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Làm mới</span>
        </button>
      </div>

      {/* 2. Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Tổng bài làm */}
        <div className="bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[3px_3px_0_#121212] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-black text-slate-500 uppercase tracking-wider">
              Bài làm chia sẻ
            </p>
            <p className="text-2xl font-black text-[#121212] mt-1">{stats.total}</p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Sinh viên cho phép GV xem
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 border-2 border-[#121212] flex items-center justify-center text-blue-600 shadow-[2px_2px_0_#121212]">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Điểm trung bình */}
        <div className="bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[3px_3px_0_#121212] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-black text-slate-500 uppercase tracking-wider">
              Tỉ lệ đúng TB
            </p>
            <p className="text-2xl font-black text-[#6B8045] mt-1">{stats.avgScore}%</p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Năng lực làm bài chung
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#6B8045]/15 border-2 border-[#121212] flex items-center justify-center text-[#6B8045] shadow-[2px_2px_0_#121212]">
            <Target className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Đã có nhận xét */}
        <div className="bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[3px_3px_0_#121212] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-black text-emerald-700 uppercase tracking-wider">
              Đã nhận xét
            </p>
            <p className="text-2xl font-black text-emerald-700 mt-1">{stats.reviewed}</p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Đã gửi phản hồi đến SV
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border-2 border-[#121212] flex items-center justify-center text-emerald-600 shadow-[2px_2px_0_#121212]">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4: Cần nhận xét */}
        <div className="bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[3px_3px_0_#121212] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-black text-amber-700 uppercase tracking-wider">
              Cần góp ý
            </p>
            <p className="text-2xl font-black text-amber-700 mt-1">{stats.unreviewed}</p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Chờ giáo viên nhận xét
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 border-2 border-[#121212] flex items-center justify-center text-amber-600 shadow-[2px_2px_0_#121212]">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. Filter & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[3px_3px_0_#121212] p-3.5">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên học viên, email hoặc tên đề thi..."
            className="w-full pl-10 pr-4 py-2 bg-white border-2 border-[#121212]/15 focus:border-[#6B8045] rounded-xl text-xs sm:text-sm font-semibold text-[#121212] outline-none transition"
          />
        </div>

        {/* Filter by Exam */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <Filter className="w-4 h-4 text-slate-400 ml-1 hidden sm:inline" />
          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 bg-white border-2 border-[#121212]/15 focus:border-[#6B8045] rounded-xl text-xs font-bold text-[#121212] outline-none cursor-pointer"
          >
            <option value="all">Tất cả đề thi</option>
            {uniqueExams.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>

          {/* Filter by Feedback */}
          <select
            value={feedbackFilter}
            onChange={(e) => setFeedbackFilter(e.target.value as any)}
            className="w-full sm:w-auto px-3 py-2 bg-white border-2 border-[#121212]/15 focus:border-[#6B8045] rounded-xl text-xs font-bold text-[#121212] outline-none cursor-pointer"
          >
            <option value="all">Tất cả nhận xét</option>
            <option value="unreviewed">Chưa nhận xét</option>
            <option value="reviewed">Đã có nhận xét</option>
          </select>
        </div>
      </div>

      {/* 4. Attempts List */}
      <div className="space-y-4">
        {loading && attempts.length === 0 ? (
          <div className="py-20 text-center space-y-3 bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[3px_3px_0_#121212]">
            <Loader className="w-8 h-8 text-[#6B8045] animate-spin mx-auto" />
            <p className="text-xs sm:text-sm font-bold text-slate-600">Đang tải danh sách bài làm sinh viên...</p>
          </div>
        ) : error && attempts.length === 0 ? (
          <div className="p-6 bg-red-50 border-2 border-red-500 rounded-2xl text-xs font-bold text-red-700 flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
          </div>
        ) : attempts.length === 0 ? (
          <div className="py-16 text-center space-y-2 bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[3px_3px_0_#121212]">
            <GraduationCap className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-black text-[#121212]">Không tìm thấy bài làm nào</p>
            <p className="text-xs text-slate-500 font-medium">
              Chưa có sinh viên nào chia sẻ bài làm hoặc không có kết quả phù hợp bộ lọc.
            </p>
          </div>
        ) : (
          attempts.map((attempt) => {
            const accuracyPct = Math.round(
              (attempt.correct_count / (attempt.total_questions || 200)) * 100
            );
            const isEditing = editingAttemptId === attempt.id;
            const hasFeedback = Boolean(attempt.teacher_feedback && attempt.teacher_feedback.trim());

            return (
              <div
                key={attempt.id}
                className="bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[4px_4px_0_#121212] p-4 sm:p-6 space-y-4 transition"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b-2 border-[#121212]/10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#6B8045] border-2 border-[#121212] text-white font-black text-sm flex items-center justify-center shrink-0 shadow-[1.5px_1.5px_0_#121212]">
                      {attempt.student_name.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-[#121212]">
                          {attempt.student_name}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-teal-100 text-teal-800 border border-teal-300">
                          Chia sẻ với GV
                        </span>
                        {attempt.tab_switch_count === 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                            <ShieldCheck className="w-3 h-3 text-emerald-600" /> Nghiêm túc (0 rời tab)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-300">
                            <ShieldAlert className="w-3 h-3 text-rose-600" /> {attempt.tab_switch_count} lần rời tab
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                        {attempt.student_email ? `${attempt.student_email} · ` : ''}
                        Nộp bài: {formatDate(attempt.created_at)}
                      </p>
                    </div>
                  </div>

                  {/* Actions & Exam Link */}
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    <Link
                      href={`/exam/${attempt.test_id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-white hover:bg-slate-50 text-[#121212] border-2 border-[#121212] shadow-[1.5px_1.5px_0_#121212] transition"
                      title="Mở đề thi gốc"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#6B8045]" />
                      <span>{attempt.test_title}</span>
                      <ExternalLink className="w-3 h-3 text-slate-400" />
                    </Link>

                    <Link
                      href={`/exam/${attempt.test_id}/result?attempt_id=${attempt.id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-[#FFD23F] hover:bg-[#ffe066] text-[#121212] border-2 border-[#121212] shadow-[1.5px_1.5px_0_#121212] transition"
                      title="Xem chi tiết từng câu hỏi đúng/sai của sinh viên"
                    >
                      <BarChart2 className="w-3.5 h-3.5" />
                      <span>Xem chi tiết bài làm</span>
                    </Link>
                  </div>
                </div>

                {/* Performance Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border-2 border-[#121212]/15 rounded-xl p-3.5 shadow-2xs">
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400">Kết quả</span>
                    <p className="text-base font-black text-[#121212] mt-0.5">
                      {attempt.correct_count} / {attempt.total_questions}
                      <span className="text-xs font-bold text-slate-500 ml-1">({accuracyPct}%)</span>
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400">Thời gian làm bài</span>
                    <p className="text-base font-black text-[#121212] mt-0.5">
                      {formatSeconds(attempt.time_taken_seconds)}
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400">Chế độ thi</span>
                    <p className="text-xs font-black text-slate-700 mt-1 capitalize">
                      {attempt.mode === 'full_test' ? 'Full Test 200 câu' : 'Luyện tập theo Part'}
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400">Phạm vi các Part</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {attempt.selected_parts.map((p) => (
                        <span
                          key={p}
                          className="px-1.5 py-0.2 bg-slate-100 border border-slate-300 text-[10px] font-black rounded text-slate-700"
                        >
                          P{p}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Teacher Feedback Section */}
                <div className="pt-1">
                  {hasFeedback && !isEditing ? (
                    <div className="p-4 bg-emerald-50/70 border-2 border-emerald-300 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span className="text-xs font-black text-emerald-900">
                            Nhận xét từ {attempt.teacher_name || 'Giáo viên'}
                          </span>
                          {attempt.feedback_at && (
                            <span className="text-[10px] text-emerald-700 font-medium">
                              · {formatDate(attempt.feedback_at)}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAttemptId(attempt.id);
                            setFeedbackInput(attempt.teacher_feedback || '');
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-800 hover:underline cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Chỉnh sửa</span>
                        </button>
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-emerald-950 leading-relaxed whitespace-pre-wrap">
                        {attempt.teacher_feedback}
                      </p>
                    </div>
                  ) : isEditing ? (
                    <div className="p-4 bg-amber-50/70 border-2 border-amber-300 rounded-xl space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-amber-900 flex items-center gap-1.5">
                          <Edit3 className="w-4 h-4 text-amber-600" />
                          <span>Nhập nhận xét & Lời khuyên ôn tập cho sinh viên:</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingAttemptId(null)}
                          className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                      <textarea
                        rows={3}
                        value={feedbackInput}
                        onChange={(e) => setFeedbackInput(e.target.value)}
                        placeholder="Ví dụ: Em làm rất tốt các câu hỏi Part 5. Cần chú ý thêm từ vựng suy luận trong Part 7 và quản lý thời gian tốt hơn nhé..."
                        className="w-full p-3 bg-white border-2 border-[#121212]/15 focus:border-[#6B8045] rounded-xl text-xs sm:text-sm font-semibold text-[#121212] outline-none transition resize-y"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingAttemptId(null)}
                          className="px-3.5 py-1.5 bg-white border-2 border-[#121212] rounded-xl text-xs font-black text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          disabled={submittingFeedback || !feedbackInput.trim()}
                          onClick={() => handleSaveFeedback(attempt.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#6B8045] hover:bg-[#5a6c3a] text-white border-2 border-[#121212] rounded-xl text-xs font-black shadow-[2px_2px_0_#121212] active:translate-y-0.5 active:shadow-none transition cursor-pointer disabled:opacity-50"
                        >
                          {submittingFeedback ? (
                            <>
                              <Loader className="w-3.5 h-3.5 animate-spin" />
                              <span>Đang lưu...</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-3.5 h-3.5" />
                              <span>Lưu nhận xét cho SV</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl text-xs">
                      <span className="text-slate-500 font-medium">
                        Chưa có nhận xét của giáo viên cho bài làm này.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAttemptId(attempt.id);
                          setFeedbackInput('');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-[#121212] border-2 border-[#121212] rounded-xl text-xs font-black shadow-[1.5px_1.5px_0_#121212] transition cursor-pointer self-start sm:self-auto"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-[#6B8045]" />
                        <span>Thêm nhận xét / Góp ý</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
