'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  Trash2,
  ExternalLink,
  ShieldCheck,
  BookOpen,
  CornerDownRight,
  Loader,
  RotateCcw,
  User,
  Filter,
  FileText,
} from 'lucide-react';
import { useAdminAccess } from '@/lib/hooks/useAdminAccess';
import { useAuth } from '@/contexts/AuthContext';
import type { ExamComment } from '@/lib/exam-comments-service';

export default function AdminCommentsPage() {
  const { loading: authLoading, hasAccess } = useAdminAccess();
  const { user: currentUser } = useAuth();

  const [threads, setThreads] = useState<ExamComment[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unreplied' | 'replied'>('all');
  const [examFilter, setExamFilter] = useState<string>('all');

  // Bản đồ tên đề thi (UUID -> Tiêu đề thân thiện)
  const [examTitleMap, setExamTitleMap] = useState<Record<string, string>>({
    'toeic-test-1': 'TOEIC Test 1',
    'toeic-test-2': 'TOEIC Test 2',
    '9c9d5c03-4a2a-48cd-9c51-debe6d76522a': 'TOEIC Test 1',
  });

  // Tải danh sách đề thi để ánh xạ tên đề bài cho toàn bộ hệ thống
  useEffect(() => {
    const fetchExams = async () => {
      try {
        const res = await fetch('/api/exams');
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          const map: Record<string, string> = {};
          data.data.forEach((e: any) => {
            if (e.id && e.title) map[e.id] = e.title;
          });
          setExamTitleMap((prev) => ({ ...prev, ...map }));
        }
      } catch {}
    };
    fetchExams();
  }, []);

  const getExamDisplayTitle = useCallback(
    (examId: string, threadTitle?: string): string => {
      if (examTitleMap[examId]) return examTitleMap[examId];
      if (threadTitle && threadTitle !== examId) return threadTitle;
      if (examId.toLowerCase().includes('test-1') || examId === 'toeic-test-1') return 'TOEIC Test 1';
      if (examId.toLowerCase().includes('test-2') || examId === 'toeic-test-2') return 'TOEIC Test 2';
      return examId;
    },
    [examTitleMap]
  );

  // Quick reply state per comment
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});
  const [submittingReplyId, setSubmittingReplyId] = useState<string | null>(null);

  // Fetch comments
  const fetchComments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/exam-comments');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Lỗi khi tải bình luận');
      }

      setThreads(data.data.threads || []);
      setTotalCount(data.data.totalCount || 0);
    } catch (err: any) {
      setError(err.message || 'Không thể tải danh sách bình luận');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && hasAccess) {
      fetchComments();
    }
  }, [authLoading, hasAccess, fetchComments]);

  // Gửi phản hồi trực tiếp từ Admin / Teacher (chuẩn hóa user_role chữ thường)
  const handleAdminReply = async (commentId: string, examId: string) => {
    const text = (replyTextMap[commentId] || '').trim();
    if (!text) return;
    if (!currentUser) return;

    try {
      setSubmittingReplyId(commentId);
      const res = await fetch('/api/exam-comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exam_id: examId,
          parent_id: commentId,
          user_id: currentUser.id,
          user_name: currentUser.full_name || currentUser.username || 'Quản trị viên',
          user_role: (currentUser.role || 'admin').toLowerCase(),
          content: text,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Lỗi khi gửi phản hồi');
      }

      setReplyTextMap((prev) => ({ ...prev, [commentId]: '' }));
      await fetchComments();
    } catch (err: any) {
      alert(err.message || 'Gửi phản hồi thất bại');
    } finally {
      setSubmittingReplyId(null);
    }
  };

  // Xóa bình luận
  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa bình luận này cùng các câu trả lời liên quan?')) return;

    try {
      const res = await fetch(`/api/exam-comments?id=${encodeURIComponent(commentId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Xóa bình luận thất bại');
      }

      await fetchComments();
    } catch (err: any) {
      alert(err.message || 'Lỗi khi xóa bình luận');
    }
  };

  // Danh sách các đề thi duy nhất có trong thảo luận (hiển thị tên đề bài thay vì UUID)
  const uniqueExams = useMemo(() => {
    const map = new Map<string, string>();
    threads.forEach((t) => {
      const id = t.exam_id;
      const label = getExamDisplayTitle(id, t.exam_title);
      map.set(id, label);
    });
    return Array.from(map.entries());
  }, [threads, getExamDisplayTitle]);

  // Tính toán thống kê
  const stats = useMemo(() => {
    let unrepliedCount = 0;
    let repliedCount = 0;
    let studentCommentsCount = 0;

    threads.forEach((t) => {
      const hasTeacherOrAdminReply = (t.replies || []).some(
        (r) => r.user_role === 'admin' || r.user_role === 'teacher'
      );
      if (hasTeacherOrAdminReply) {
        repliedCount++;
      } else {
        unrepliedCount++;
      }
      if (t.user_role === 'student') {
        studentCommentsCount++;
      }
    });

    return {
      total: threads.length,
      allReplies: totalCount - threads.length,
      unreplied: unrepliedCount,
      replied: repliedCount,
      studentComments: studentCommentsCount,
    };
  }, [threads, totalCount]);

  // Lọc danh sách bình luận
  const filteredThreads = useMemo(() => {
    return threads.filter((t) => {
      // Filter by exam
      if (examFilter !== 'all' && t.exam_id !== examFilter) {
        return false;
      }

      // Filter by reply status
      const hasStaffReply = (t.replies || []).some(
        (r) => r.user_role === 'admin' || r.user_role === 'teacher'
      );
      if (statusFilter === 'unreplied' && hasStaffReply) return false;
      if (statusFilter === 'replied' && !hasStaffReply) return false;

      // Filter by search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesContent = t.content.toLowerCase().includes(q);
        const matchesAuthor = t.user_name.toLowerCase().includes(q);
        const matchesUserId = t.user_id.toLowerCase().includes(q);
        const matchesReply = (t.replies || []).some(
          (r) => r.content.toLowerCase().includes(q) || r.user_name.toLowerCase().includes(q)
        );
        return matchesContent || matchesAuthor || matchesUserId || matchesReply;
      }

      return true;
    });
  }, [threads, examFilter, statusFilter, searchQuery]);

  const formatCommentDate = (isoStr: string) => {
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

  const getRoleBadge = (role?: string) => {
    const r = (role || '').toLowerCase();
    if (r === 'admin') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-violet-100 text-violet-700 border border-violet-200">
          <ShieldCheck className="w-3 h-3" /> Quản trị viên
        </span>
      );
    }
    if (r === 'teacher') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-[#FFD23F]/25 text-[#121212] border border-[#121212]/20 font-bold">
          <BookOpen className="w-3 h-3" /> Giáo viên
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
        Học viên
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#121212] tracking-tight">
            Quản lý Bình luận &amp; Góp ý
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm font-medium mt-1">
            Theo dõi thảo luận, giải đáp thắc mắc và tương tác 2 chiều với học viên theo từng bài thi.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchComments}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-[#121212] font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[2px_2px_0_#121212] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer self-start sm:self-auto"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Làm mới</span>
        </button>
      </div>

      {/* 2. Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Tổng thảo luận */}
        <div className="bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[3px_3px_0_#121212] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-black text-slate-500 uppercase tracking-wider">
              Chủ đề thảo luận
            </p>
            <p className="text-2xl font-black text-[#121212] mt-1">{stats.total}</p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              +{stats.allReplies} câu trả lời
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 border-2 border-[#121212] flex items-center justify-center text-blue-600 shadow-[2px_2px_0_#121212]">
            <MessageSquare className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Chưa phản hồi */}
        <div className="bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[3px_3px_0_#121212] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-black text-amber-700 uppercase tracking-wider">
              Chưa trả lời
            </p>
            <p className="text-2xl font-black text-amber-700 mt-1">{stats.unreplied}</p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Cần Giáo viên/Admin hỗ trợ
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 border-2 border-[#121212] flex items-center justify-center text-amber-600 shadow-[2px_2px_0_#121212]">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Đã phản hồi */}
        <div className="bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[3px_3px_0_#121212] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-black text-emerald-700 uppercase tracking-wider">
              Đã phản hồi
            </p>
            <p className="text-2xl font-black text-emerald-700 mt-1">{stats.replied}</p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Đã có lời giải đáp chính thức
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border-2 border-[#121212] flex items-center justify-center text-emerald-600 shadow-[2px_2px_0_#121212]">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4: Từ học viên */}
        <div className="bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[3px_3px_0_#121212] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-black text-slate-500 uppercase tracking-wider">
              Từ học viên
            </p>
            <p className="text-2xl font-black text-[#121212] mt-1">{stats.studentComments}</p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Thắc mắc câu hỏi bài làm
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#FFD23F] border-2 border-[#121212] flex items-center justify-center text-[#121212] shadow-[2px_2px_0_#121212]">
            <User className="w-5 h-5" />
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
            placeholder="Tìm theo nội dung, tên học viên, user_id..."
            className="w-full pl-10 pr-4 py-2 bg-white border-2 border-[#121212]/15 focus:border-[#6B8045] rounded-xl text-xs sm:text-sm font-semibold text-[#121212] outline-none transition"
          />
        </div>

        {/* Status Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <Filter className="w-4 h-4 text-slate-400 ml-1 hidden sm:inline" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="w-full sm:w-auto px-3 py-2 bg-white border-2 border-[#121212]/15 focus:border-[#6B8045] rounded-xl text-xs font-bold text-[#121212] outline-none cursor-pointer"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="unreplied">Chưa trả lời</option>
            <option value="replied">Đã phản hồi</option>
          </select>

          {/* Exam Filter */}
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
        </div>
      </div>

      {/* 4. Threads List */}
      <div className="space-y-4">
        {loading && threads.length === 0 ? (
          <div className="py-20 text-center space-y-3 bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[3px_3px_0_#121212]">
            <Loader className="w-8 h-8 text-[#6B8045] animate-spin mx-auto" />
            <p className="text-xs sm:text-sm font-bold text-slate-600">Đang tải danh sách thảo luận...</p>
          </div>
        ) : error && threads.length === 0 ? (
          <div className="p-6 bg-red-50 border-2 border-red-500 rounded-2xl text-xs font-bold text-red-700 flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
          </div>
        ) : filteredThreads.length === 0 ? (
          <div className="py-16 text-center space-y-2 bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[3px_3px_0_#121212]">
            <MessageSquare className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-black text-[#121212]">Không tìm thấy bình luận nào</p>
            <p className="text-xs text-slate-500 font-medium">
              Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.
            </p>
          </div>
        ) : (
          filteredThreads.map((thread) => {
            const hasStaffReply = (thread.replies || []).some(
              (r) => r.user_role === 'admin' || r.user_role === 'teacher'
            );
            const repliesCount = (thread.replies || []).length;
            const replyInputVal = replyTextMap[thread.id] || '';
            const isSubmittingThis = submittingReplyId === thread.id;
            const displayExamTitle = getExamDisplayTitle(thread.exam_id, thread.exam_title);

            return (
              <div
                key={thread.id}
                className="bg-[#FFFDF9] border-2 border-[#121212] rounded-2xl shadow-[4px_4px_0_#121212] p-4 sm:p-6 space-y-4 transition"
              >
                {/* Thread Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-3 border-b-2 border-[#121212]/10">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#FFD23F] border-2 border-[#121212] text-[#121212] font-black text-xs flex items-center justify-center shrink-0 shadow-[1.5px_1.5px_0_#121212]">
                      {thread.user_name.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-[#121212]">
                          {thread.user_name}
                        </span>
                        {getRoleBadge(thread.user_role)}
                        <span className="font-mono text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                          id: {thread.user_id.slice(0, 8)}...
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                        {formatCommentDate(thread.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    {/* Status Badge */}
                    {hasStaffReply ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border-2 border-emerald-400 shadow-2xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Đã phản hồi
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800 border-2 border-amber-400 shadow-2xs">
                        <Clock className="w-3.5 h-3.5 text-amber-600" /> Chưa trả lời
                      </span>
                    )}

                    {/* Link to Exam Page */}
                    <Link
                      href={`/exam/${thread.exam_id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black bg-white hover:bg-slate-100 text-[#121212] border-2 border-[#121212] shadow-[1.5px_1.5px_0_#121212] transition"
                      title={`Mở đề thi: ${displayExamTitle}`}
                    >
                      <FileText className="w-3.5 h-3.5 text-[#6B8045]" />
                      <span>{displayExamTitle}</span>
                      <ExternalLink className="w-3 h-3 text-slate-400" />
                    </Link>

                    {/* Delete Thread */}
                    <button
                      type="button"
                      onClick={() => handleDeleteComment(thread.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                      title="Xóa luồng thảo luận này"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Comment Content */}
                <div className="p-3.5 bg-white border-2 border-[#121212]/15 rounded-xl shadow-2xs">
                  <p className="text-xs sm:text-sm font-semibold text-[#121212] whitespace-pre-wrap leading-relaxed">
                    {thread.content}
                  </p>
                </div>

                {/* Existing Replies */}
                {thread.replies && thread.replies.length > 0 && (
                  <div className="ml-4 sm:ml-8 pl-3 sm:pl-4 border-l-2 border-[#121212]/20 space-y-2.5">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Các câu trả lời ({thread.replies.length}):
                    </p>
                    {thread.replies.map((reply) => {
                      const isStaff =
                        reply.user_role === 'admin' || reply.user_role === 'teacher';

                      return (
                        <div
                          key={reply.id}
                          className={`p-3 rounded-xl border-2 transition ${
                            isStaff
                              ? 'bg-blue-50/70 border-blue-300 shadow-2xs'
                              : 'bg-white border-[#121212]/15'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-black text-[#121212]">
                                {reply.user_name}
                              </span>
                              {getRoleBadge(reply.user_role)}
                              <span className="text-[10px] text-slate-400 font-medium">
                                · {formatCommentDate(reply.created_at)}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleDeleteComment(reply.id)}
                              className="text-slate-400 hover:text-red-600 p-1 transition cursor-pointer"
                              title="Xóa câu trả lời này"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <p className="text-xs font-semibold text-[#121212] whitespace-pre-wrap leading-relaxed mt-1">
                            {reply.content}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Quick Reply Form inside Admin Card */}
                <div className="pt-2">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="relative flex-1">
                      <CornerDownRight className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B8045]" />
                      <input
                        type="text"
                        value={replyInputVal}
                        onChange={(e) =>
                          setReplyTextMap((prev) => ({
                            ...prev,
                            [thread.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleAdminReply(thread.id, thread.exam_id);
                          }
                        }}
                        placeholder={`Trả lời học viên với tư cách ${currentUser?.role === 'teacher' ? 'Giáo viên' : 'Quản trị viên'}...`}
                        className="w-full pl-9 pr-4 py-2 bg-white border-2 border-[#121212]/15 focus:border-[#6B8045] rounded-xl text-xs font-semibold text-[#121212] outline-none transition"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={isSubmittingThis || !replyInputVal.trim()}
                      onClick={() => handleAdminReply(thread.id, thread.exam_id)}
                      className="px-4 py-2 bg-[#FFD23F] hover:bg-[#FFE066] text-[#121212] font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[2px_2px_0_#121212] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {isSubmittingThis ? (
                        <>
                          <Loader className="w-3.5 h-3.5 animate-spin" />
                          <span>Đang gửi...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Gửi phản hồi</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
