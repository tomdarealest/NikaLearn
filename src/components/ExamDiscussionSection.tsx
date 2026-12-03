'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Send,
  CornerDownRight,
  Trash2,
  ShieldCheck,
  BookOpen,
  Loader,
  LogIn,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { ExamComment } from '@/lib/exam-comments-service';

interface ExamDiscussionSectionProps {
  examId: string;
  onCommentCountChange?: (count: number) => void;
}

export default function ExamDiscussionSection({
  examId,
  onCommentCountChange,
}: ExamDiscussionSectionProps) {
  const { user, isAuthenticated } = useAuth();

  const [threads, setThreads] = useState<ExamComment[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Form bình luận gốc
  const [newContent, setNewContent] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Form trả lời inline
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState<string>('');
  const [submittingReply, setSubmittingReply] = useState<boolean>(false);

  // Fetch comments
  const fetchComments = useCallback(async () => {
    if (!examId) return;
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/exam-comments?exam_id=${encodeURIComponent(examId)}`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Lỗi khi tải bình luận');
      }

      const fetchedThreads = data.data.threads || [];
      const count = data.data.totalCount || 0;
      setThreads(fetchedThreads);
      setTotalCount(count);
      if (onCommentCountChange) {
        onCommentCountChange(count);
      }
    } catch (err: any) {
      setError(err.message || 'Không thể tải bình luận');
    } finally {
      setLoading(false);
    }
  }, [examId, onCommentCountChange]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  // Gửi bình luận gốc mới
  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;
    if (!isAuthenticated || !user) {
      alert('Vui lòng đăng nhập để gửi bình luận.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/exam-comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exam_id: examId,
          parent_id: null,
          user_id: user.id,
          user_name: user.full_name || user.username || 'Học viên',
          user_role: (user.role || 'student').toLowerCase(),
          content: newContent.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gửi bình luận thất bại');
      }

      setNewContent('');
      await fetchComments();
    } catch (err: any) {
      alert(err.message || 'Lỗi khi gửi bình luận');
    } finally {
      setSubmitting(false);
    }
  };

  // Gửi câu trả lời (Reply)
  const handlePostReply = async (parentId: string) => {
    if (!replyContent.trim()) return;
    if (!isAuthenticated || !user) {
      alert('Vui lòng đăng nhập để trả lời bình luận.');
      return;
    }

    try {
      setSubmittingReply(true);
      const res = await fetch('/api/exam-comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exam_id: examId,
          parent_id: parentId,
          user_id: user.id,
          user_name: user.full_name || user.username || 'Học viên',
          user_role: (user.role || 'student').toLowerCase(),
          content: replyContent.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gửi câu trả lời thất bại');
      }

      setReplyContent('');
      setReplyingToId(null);
      await fetchComments();
    } catch (err: any) {
      alert(err.message || 'Lỗi khi gửi câu trả lời');
    } finally {
      setSubmittingReply(false);
    }
  };

  // Xóa bình luận
  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa bình luận này?')) return;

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

  const formatCommentDate = (isoStr: string) => {
    try {
      const date = new Date(isoStr);
      const now = new Date();
      const diffSecs = Math.floor((now.getTime() - date.getTime()) / 1000);

      if (diffSecs < 60) return 'Vừa xong';
      if (diffSecs < 3600) return `${Math.floor(diffSecs / 60)} phút trước`;
      if (diffSecs < 86400) return `${Math.floor(diffSecs / 3600)} giờ trước`;
      if (diffSecs < 604800) return `${Math.floor(diffSecs / 86400)} ngày trước`;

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
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800">
          <ShieldCheck className="w-3 h-3" /> Quản trị viên
        </span>
      );
    }
    if (r === 'teacher') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-[#FFD23F]/20 text-[#121212] dark:text-[#FFD23F] border border-[#121212]/20 dark:border-[#FFD23F]/30">
          <BookOpen className="w-3 h-3" /> Giáo viên
        </span>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* 1. Form tạo bình luận mới */}
      <div className="bg-white dark:bg-[#1A2417] border border-border/80 dark:border-white/10 rounded-2xl p-5 shadow-2xs">
        <div className="flex items-center gap-2 mb-3">
          <MessageSquare className="w-4 h-4 text-[#2b4c7e] dark:text-blue-400" />
          <h3 className="text-sm font-bold text-foreground">
            Bình luận & Thảo luận đề thi
          </h3>
        </div>

        {isAuthenticated && user ? (
          <form onSubmit={handlePostComment} className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground pb-1">
              <span>Đăng bình luận với tư cách:</span>
              <strong className="text-foreground font-semibold">
                {user.full_name || user.username}
              </strong>
              {getRoleBadge(user.role)}
            </div>

            <textarea
              rows={3}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Chia sẻ thắc mắc, kinh nghiệm làm bài hoặc câu hỏi về đề thi này..."
              className="w-full p-3.5 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#2b4c7e] dark:focus:ring-blue-500 transition resize-y"
              required
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-muted-foreground">
                Mọi thắc mắc sẽ được Giáo viên & Quản trị viên phản hồi trực tiếp.
              </span>
              <button
                type="submit"
                disabled={submitting || !newContent.trim()}
                className="px-5 py-2 bg-[#2b4c7e] hover:bg-[#1e3a63] text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang gửi...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Gửi bình luận</span>
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="p-4 bg-slate-50 dark:bg-white/5 border border-dashed border-slate-300 dark:border-white/10 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm">
            <p className="text-muted-foreground text-center sm:text-left">
              Bạn cần đăng nhập để tham gia thảo luận và nhận phản hồi từ giáo viên.
            </p>
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2b4c7e] hover:bg-[#1e3a63] text-white font-bold rounded-lg text-xs shadow-xs transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Đăng nhập ngay</span>
            </Link>
          </div>
        )}
      </div>

      {/* 2. Danh sách bình luận & Trả lời */}
      <div className="bg-white dark:bg-[#1A2417] border border-border/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 shadow-2xs">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-border/60">
          <h4 className="text-sm sm:text-base font-extrabold text-foreground flex items-center gap-2">
            <span>Danh sách thảo luận</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-xs text-muted-foreground font-bold">
              {totalCount}
            </span>
          </h4>
          <button
            type="button"
            onClick={fetchComments}
            className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg transition text-xs flex items-center gap-1 cursor-pointer"
            title="Làm mới thảo luận"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Làm mới</span>
          </button>
        </div>

        {loading && threads.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground text-xs sm:text-sm space-y-2">
            <div className="w-6 h-6 border-2 border-[#2b4c7e] border-t-transparent rounded-full animate-spin mx-auto" />
            <p>Đang tải thảo luận...</p>
          </div>
        ) : error && threads.length === 0 ? (
          <div className="py-8 text-center text-red-500 text-xs sm:text-sm">
            <p>{error}</p>
          </div>
        ) : threads.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground text-xs sm:text-sm space-y-1">
            <p className="font-semibold text-foreground">Chưa có bình luận nào</p>
            <p>Hãy là người đầu tiên đặt câu hỏi hoặc chia sẻ cảm nghĩ về đề thi này!</p>
          </div>
        ) : (
          <div className="divide-y divide-border/60 space-y-5">
            {threads.map((comment) => {
              const currentUserRole = user?.role?.toLowerCase();
              const isCurrentUserAuthor = user?.id === comment.user_id;
              const canDelete =
                isCurrentUserAuthor || currentUserRole === 'admin' || currentUserRole === 'teacher';

              return (
                <div key={comment.id} className="pt-5 first:pt-0">
                  {/* Bình luận gốc */}
                  <div className="flex items-start gap-3">
                    {/* User Avatar Circle */}
                    <div className="w-8 h-8 rounded-full bg-[#2b4c7e] dark:bg-blue-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                      {comment.user_name.slice(0, 1).toUpperCase()}
                    </div>

                    <div className="flex-1 min-w-0">
                      {/* Name & Role Header */}
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs sm:text-sm font-bold text-foreground">
                          {comment.user_name}
                        </span>
                        {getRoleBadge(comment.user_role)}
                        <span className="text-[11px] text-muted-foreground">
                          · {formatCommentDate(comment.created_at)}
                        </span>
                      </div>

                      {/* Content */}
                      <p className="text-xs sm:text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
                        {comment.content}
                      </p>

                      {/* Action buttons (Trả lời / Xóa) */}
                      <div className="flex items-center gap-4 mt-2 text-xs">
                        {isAuthenticated && (
                          <button
                            type="button"
                            onClick={() => {
                              if (replyingToId === comment.id) {
                                setReplyingToId(null);
                                setReplyContent('');
                              } else {
                                setReplyingToId(comment.id);
                                setReplyContent('');
                              }
                            }}
                            className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            <CornerDownRight className="w-3.5 h-3.5" />
                            <span>{replyingToId === comment.id ? 'Hủy trả lời' : 'Trả lời'}</span>
                          </button>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment.id)}
                            className="inline-flex items-center gap-1 text-slate-400 hover:text-red-600 transition cursor-pointer"
                            title="Xóa bình luận"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Xóa</span>
                          </button>
                        )}
                      </div>

                      {/* Khung nhập Trả lời Inline */}
                      {replyingToId === comment.id && (
                        <div className="mt-3 p-3 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl space-y-2">
                          <div className="text-[11px] text-muted-foreground">
                            Trả lời bình luận của <strong className="text-foreground">{comment.user_name}</strong>:
                          </div>
                          <textarea
                            rows={2}
                            value={replyContent}
                            onChange={(e) => setReplyContent(e.target.value)}
                            placeholder="Nhập câu trả lời của bạn..."
                            className="w-full p-2.5 bg-white dark:bg-[#121212] border border-slate-200 dark:border-white/10 rounded-lg text-xs sm:text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-[#2b4c7e] transition"
                            autoFocus
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingToId(null);
                                setReplyContent('');
                              }}
                              className="px-3 py-1.5 bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 rounded-lg text-xs font-semibold text-foreground hover:bg-slate-100 transition cursor-pointer"
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              disabled={submittingReply || !replyContent.trim()}
                              onClick={() => handlePostReply(comment.id)}
                              className="px-4 py-1.5 bg-[#2b4c7e] hover:bg-[#1e3a63] text-white rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              {submittingReply ? (
                                <>
                                  <Loader className="w-3 h-3 animate-spin" />
                                  <span>Đang gửi...</span>
                                </>
                              ) : (
                                <>
                                  <Send className="w-3 h-3" />
                                  <span>Gửi trả lời</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Danh sách các câu trả lời phụ thuộc (Replies list) */}
                      {comment.replies && comment.replies.length > 0 && (
                        <div className="ml-4 sm:ml-8 mt-3 pl-3 sm:pl-4 border-l-2 border-slate-200 dark:border-white/10 space-y-3">
                          {comment.replies.map((reply) => {
                            const isReplyAuthor = user?.id === reply.user_id;
                            const canDeleteReply =
                              isReplyAuthor || currentUserRole === 'admin' || currentUserRole === 'teacher';

                            return (
                              <div
                                key={reply.id}
                                className={`p-3 rounded-xl transition ${
                                  reply.user_role === 'teacher' || reply.user_role === 'admin'
                                    ? 'bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40'
                                    : 'bg-slate-50/70 dark:bg-white/5 border border-border/40'
                                }`}
                              >
                                <div className="flex items-start gap-2.5">
                                  <div className="w-6 h-6 rounded-full bg-slate-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                                    {reply.user_name.slice(0, 1).toUpperCase()}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                      <span className="text-xs font-bold text-foreground">
                                        {reply.user_name}
                                      </span>
                                      {getRoleBadge(reply.user_role)}
                                      <span className="text-[10px] text-muted-foreground">
                                        · {formatCommentDate(reply.created_at)}
                                      </span>
                                    </div>
                                    <p className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed">
                                      {reply.content}
                                    </p>

                                    {canDeleteReply && (
                                      <div className="flex justify-end mt-1">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteComment(reply.id)}
                                          className="text-[11px] text-slate-400 hover:text-red-600 transition flex items-center gap-1 cursor-pointer"
                                          title="Xóa câu trả lời"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                          <span>Xóa</span>
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
