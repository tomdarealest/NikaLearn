-- Migration: Lưu trữ lịch sử trò chuyện cùng Gia sư AI theo từng lượt làm bài (attempt_id)
-- Thực thi file này trong Supabase -> SQL Editor

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.exam_ai_chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.test_attempts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_exam_ai_chats_attempt_created
  ON public.exam_ai_chats(attempt_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_exam_ai_chats_user_id
  ON public.exam_ai_chats(user_id);

ALTER TABLE public.exam_ai_chats ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS exam_ai_chats_service_all ON public.exam_ai_chats;
CREATE POLICY exam_ai_chats_service_all
  ON public.exam_ai_chats
  FOR ALL
  USING (true)
  WITH CHECK (true);
