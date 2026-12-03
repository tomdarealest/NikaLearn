-- Migration: Cập nhật hỗ trợ chia sẻ bài làm sinh viên & nhận xét của giáo viên
-- Thực thi file này trong Supabase -> SQL Editor

ALTER TABLE IF EXISTS public.test_attempts
  ADD COLUMN IF NOT EXISTS is_shared_with_teacher BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS teacher_feedback TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS teacher_id UUID DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS teacher_name TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS feedback_at TIMESTAMPTZ DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_test_attempts_shared ON public.test_attempts(is_shared_with_teacher);
CREATE INDEX IF NOT EXISTS idx_test_attempts_created_at ON public.test_attempts(created_at DESC);
