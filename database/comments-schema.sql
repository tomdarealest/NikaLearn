-- NikaLearn: Hệ thống Bình luận & Thảo luận 2 chiều (Exam Comments & Replies)
-- Chạy đoạn script này trong Supabase -> SQL Editor

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.exam_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id TEXT NOT NULL,
  parent_id UUID REFERENCES public.exam_comments(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL DEFAULT 'student' CHECK (user_role IN ('admin', 'teacher', 'student')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_exam_comments_exam_id ON public.exam_comments(exam_id);
CREATE INDEX IF NOT EXISTS idx_exam_comments_parent_id ON public.exam_comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_exam_comments_created_at ON public.exam_comments(created_at DESC);

-- Enable RLS
ALTER TABLE public.exam_comments ENABLE ROW LEVEL SECURITY;

-- Cho phép đọc bình luận công khai
DROP POLICY IF EXISTS exam_comments_read_all ON public.exam_comments;
CREATE POLICY exam_comments_read_all ON public.exam_comments
  FOR SELECT USING (true);

-- Cho phép thêm bình luận
DROP POLICY IF EXISTS exam_comments_insert ON public.exam_comments;
CREATE POLICY exam_comments_insert ON public.exam_comments
  FOR INSERT WITH CHECK (true);

-- Cho phép xóa bình luận
DROP POLICY IF EXISTS exam_comments_delete ON public.exam_comments;
CREATE POLICY exam_comments_delete ON public.exam_comments
  FOR DELETE USING (true);
