import { supabaseAdmin } from '@/lib/supabase';
import { queryBuilder } from '@/lib/db';
import { geminiGenerateText, geminiKeyErrorResponse, getGeminiApiKey } from '@/lib/ai-gemini';
import {
  DICTIONARY_SYSTEM_PROMPT,
  EXAM_REVIEW_SYSTEM_PROMPT,
  buildPersonalizedExamReviewSystemPrompt,
  StudentProficiencyProfile,
  StudentPartProficiency,
} from '@/lib/prompts';
import { NextResponse } from 'next/server';

export interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export interface ExamQuestionDetail {
  questionNumber: number;
  partNumber: number;
  questionText: string;
  userAnswer?: string;
  correctAnswer: string;
  options?: any;
  explanation?: string;
  transcript?: string;
  isCorrect?: boolean;
}

export interface ExamAiContext {
  attemptId?: string;
  testTitle?: string;
  selectedParts?: number[];
  weakParts?: Array<{
    part: number;
    wrongCount: number;
    totalCount: number;
    wrongQuestions: number[];
    accuracy?: number;
  }>;
  goodParts?: Array<{
    part: number;
    correctCount: number;
    totalCount: number;
    accuracy?: number;
  }>;
  skippedPartsInScope?: number[];
  questionDetails?: ExamQuestionDetail[];
}

export interface DictionaryEntry {
  id: number | string;
  word: string;
  pos: string | null;
  uk_pron: string | null;
  us_pron: string | null;
  definitions: any;
  audio_url?: string | null;
}

/**
 * STEP 1: ZERO-COST BOUNCER
 * Fast regex check to intercept casual/off-topic questions at 0 cost (0 token, 0 DB call).
 */
export function checkZeroCostBouncer(userMessage: string): string | null {
  const trimmed = userMessage.trim();

  // If question explicitly mentions TOEIC or English study terms, don't bounce
  const hasLearningIntent =
    /(?:toeic|part\s*[1-7]|grammar|ngữ\s*pháp|từ\s*vựng|nghĩa\s*là\s*gì|nghĩa\s*gì|dùng\s*sao|dùng\s*thế\s*nào|cách\s*dùng|ví\s*dụ|phát\s*âm|phiên\s*âm|dịch|listening|reading|collocation|synonym|antonym|paraphrase|test\s*\d*|đề\s*thi|câu\s*hỏi|đáp\s*án)/i.test(
      trimmed
    );

  // If message has pure English vocabulary query (e.g. single English word), let it pass to dictionary lookup
  if (/^[a-zA-Z\s\-']{1,35}$/.test(trimmed)) {
    return null;
  }

  // 1. Eating / meals / casual chitchat
  const eatPattern =
    /^(?:anh|em|bạn|ad|bot|ai|mình)?\s*(?:đã\s+)?(?:ăn\s+(?:cơm|trưa|tối|sáng|gì)?\s*chưa|đang\s+ăn\s+gì|uống\s+(?:nước|cà\s*phê|trà\s*sữa)\s*chưa|đói\s*chưa|no\s*chưa)[?!. ]*$/i;
  if (eatPattern.test(trimmed) && !hasLearningIntent) {
    return 'Mình nạp năng lượng bằng dữ liệu từ vựng TOEIC nên lúc nào cũng no căng! Nhân tiện, "ăn trưa nhanh" ở công sở hay dùng cụm **grab a bite** đấy; giờ bạn cần tra từ hay giải câu TOEIC nào thì gửi mình nhé!';
  }

  // 2. Appearance / flattery / compliments
  const appearancePattern =
    /^(?:anh|em|bạn|tôi|mình)?\s*(?:có\s+)?(?:đẹp\s+trai|xinh\s+gái|dễ\s+thương|cute|xấu|thông\s+minh|body\s+chuẩn)(?:\s+không|\s+k|\s+chứ|\s+nhỉ|\?|\s+quá)*$/i;
  if (appearancePattern.test(trimmed) && !hasLearningIntent) {
    return 'Tinh thần chăm chỉ cày đề của bạn chắc chắn là **outstanding** (nổi bật) và **attractive** (cuốn hút) rồi! Quay lại bài học nào, bạn đang thắc mắc từ vựng hay câu hỏi số mấy thế?';
  }

  // 3. Name / Age / Location
  const identityPattern =
    /^(?:anh|em|bạn|bot|ad)?\s*(?:tên\s+(?:là\s+)?gì|mấy\s+tuổi|bao\s+nhiêu\s+tuổi|sinh\s+năm\s+bao\s+nhiêu|quê\s+ở\s+đâu|ở\s+đâu|sống\s+ở\s+đâu|đến\s+từ\s+đâu|nhà\s+ở\s+đâu)(?:\s+vậy|\s+thế|\?)*$/i;
  if (identityPattern.test(trimmed) && !hasLearningIntent) {
    return "Mình là Gia sư AI TOEIC của NikaLearn, luôn túc trực 24/7 trên 'đám mây' để hỗ trợ bạn luyện thi! Bạn đang muốn luyện Part mấy hay tra từ vựng nào thế?";
  }

  // 4. Dating / Relationship
  const lovePattern =
    /^(?:anh|em|bạn|bot)?\s*(?:có\s+(?:người\s+yêu|bạn\s+gái|bạn\s+trai|crush|chồng|vợ)|yêu\s+(?:ai|tôi|em|anh|mình)|làm\s+người\s+yêu\s+(?:anh|em|mình)\s+nhé)(?:\s+chưa|\s+không|\s+nhé|\?)*$/i;
  if (lovePattern.test(trimmed) && !hasLearningIntent) {
    return 'Trái tim mình chỉ rung động trước các chủ điểm ngữ pháp TOEIC và niềm vui khi học viên tiến bộ thôi! Hãy để mình hỗ trợ bạn nâng band điểm tiếng Anh nhé, bạn đang cần hỗ trợ từ vựng hay dạng bài nào?';
  }

  // 5. Weather
  const weatherPattern =
    /^(?:thời\s+tiết\s+(?:hôm\s+nay|thế\s+nào)|trời\s+(?:mưa|nắng|lạnh|nóng))(?:\s+không|\s+vậy|\?)*$/i;
  if (weatherPattern.test(trimmed) && !hasLearningIntent) {
    return "Thời tiết hôm nay dù thế nào thì tinh thần luyện thi TOEIC vẫn luôn rực rỡ! Trong công sở, khi 'bận rộn ngập đầu' người ta hay dùng cụm **snowed under with work**. Bạn có từ vựng hay câu hỏi nào cần giải đáp không?";
  }

  // 6. Generic greetings without question
  const greetingPattern =
    /^(?:chào|xin\s+chào|hello|hi|hé\s+lô|hế\s+lô|alo|chào\s+ad|chào\s+bot|chào\s+bạn)[!?. ]*$/i;
  if (greetingPattern.test(trimmed) && !hasLearningIntent) {
    return 'Xin chào! Mình là Gia sư AI TOEIC của NikaLearn. Bạn có thể tra cứu từ vựng, hỏi ngữ pháp, mẹo giải đề Part 1 - 7 hoặc gửi câu hỏi bạn đang làm để cùng giải nhé!';
  }

  // 7. Coding / Math / Off-topic
  const offTopicPattern =
    /(?:viết\s+code|giải\s+toán|chứng\s+minh\s+bất\s+đẳng\s+thức|lập\s+trình\s+(?:python|javascript|java|c\+\+|c#|php)|tạo\s+website|tư\s+vấn\s+y\s+tế)/i;
  if (offTopicPattern.test(trimmed) && !hasLearningIntent) {
    return 'Chủ đề này nằm ngoài chuyên môn của mình rồi, mình chỉ chuyên trị **Tiếng Anh và luyện thi TOEIC** thôi! Bạn có từ vựng hay câu ngữ pháp nào đang làm khó bạn không?';
  }

  return null;
}

/**
 * Extract target English word/phrase from user message
 */
export function extractTargetWord(message: string, explicitWord?: string): string | null {
  if (explicitWord && explicitWord.trim().length > 0) {
    return explicitWord.trim();
  }

  const trimmed = message.trim();

  // Case 1: Entire message is a single English word/short phrase (1 - 35 chars)
  if (/^[a-zA-Z\s\-']{1,35}$/.test(trimmed)) {
    return trimmed;
  }

  // Case 2: Quoted word e.g. "accommodate", 'contract'
  const quoteMatch = trimmed.match(/["'‘“]([a-zA-Z\s\-']{2,30})["'’”]/);
  if (quoteMatch) {
    return quoteMatch[1].trim();
  }

  // Case 3: Split by whitespace & punctuation to avoid unicode regex boundaries issue
  const tokens = trimmed.replace(/[.,?!:;()\[\]{}]/g, ' ').split(/\s+/).filter(Boolean);

  // Look for token immediately after 'từ', 'chữ', 'cụm từ', 'tra từ'
  for (let i = 0; i < tokens.length - 1; i++) {
    const t = tokens[i].toLowerCase();
    if (t === 'từ' || t === 'tu' || t === 'chữ' || t === 'chu' || t === 'cụm') {
      const next = tokens[i + 1].replace(/["'‘“”]/g, '');
      if (/^[a-zA-Z\-']{2,30}$/.test(next)) {
        return next;
      }
    }
  }

  // Look for token immediately before 'dùng', 'nghĩa', 'là gì'
  for (let i = 0; i < tokens.length - 1; i++) {
    const cur = tokens[i].replace(/["'‘“”]/g, '');
    const next = tokens[i + 1].toLowerCase();
    if (
      /^[a-zA-Z\-']{2,30}$/.test(cur) &&
      (next.startsWith('dùng') || next.startsWith('dung') || next.startsWith('nghĩa') || next === 'là')
    ) {
      return cur;
    }
  }

  // Case 4: Isolate single distinct English word
  const viStopwords = new Set([
    'tu', 'dung', 'nhu', 'the', 'nao', 'la', 'gi', 'sao', 'co', 'khong',
    'cua', 'trong', 'va', 'cho', 'voi', 'mot', 'cac', 'nhung', 've', 'khi',
    'de', 'ai', 'em', 'anh', 'ban', 'minh', 'toi', 'toeic', 'part', 'test', 'exam'
  ]);
  const pureEnglish = tokens.filter(
    (t) => /^[a-zA-Z\-']{3,25}$/.test(t) && !viStopwords.has(t.toLowerCase())
  );
  if (pureEnglish.length === 1) {
    return pureEnglish[0];
  }

  return null;
}

/**
 * STEP 2 & 3: Smart Supabase Query & Compact Packaging
 */
export async function queryDictionaryContext(targetWord: string | null): Promise<{
  contextXml: string;
  matchedWordData: DictionaryEntry | null;
}> {
  if (!targetWord || !supabaseAdmin) {
    return {
      contextXml: '<dictionary_context>EMPTY</dictionary_context>',
      matchedWordData: null,
    };
  }

  try {
    const cleanWord = targetWord.trim().toLowerCase();

    // Query exact or close matches, limited to 3 rows
    let { data: entries } = await supabaseAdmin
      .from('dictionary')
      .select('id, word, pos, uk_pron, us_pron, definitions')
      .ilike('word', cleanWord)
      .limit(3);

    // If no exact match and word ends with s/ed/ing, try stem
    if ((!entries || entries.length === 0) && cleanWord.length > 4) {
      const stem = cleanWord.replace(/(?:ing|ed|es|s)$/i, '');
      if (stem.length >= 3) {
        const { data: stemEntries } = await supabaseAdmin
          .from('dictionary')
          .select('id, word, pos, uk_pron, us_pron, definitions')
          .ilike('word', stem)
          .limit(2);
        if (stemEntries && stemEntries.length > 0) {
          entries = stemEntries;
        }
      }
    }

    if (!entries || entries.length === 0) {
      return {
        contextXml: '<dictionary_context>EMPTY</dictionary_context>',
        matchedWordData: null,
      };
    }

    const first = entries[0];
    const matchedWordData: DictionaryEntry = {
      id: first.id,
      word: first.word,
      pos: first.pos,
      uk_pron: first.uk_pron,
      us_pron: first.us_pron,
      definitions: first.definitions,
      // Public high-quality dictionary pronunciation audio URL
      audio_url: `https://api.dictionaryapi.dev/media/pronunciations/en/${encodeURIComponent(
        first.word.toLowerCase()
      )}-us.mp3`,
    };

    // Compact JSON packaging for token savings
    const compactList = entries.map((e) => ({
      word: e.word,
      pos: e.pos,
      uk_pron: e.uk_pron,
      us_pron: e.us_pron,
      definitions: Array.isArray(e.definitions)
        ? e.definitions.slice(0, 3).map((d: any) => ({
          en: d.def_en || '',
          vi: d.def_vi || '',
          example: d.examples?.[0]?.en || '',
        }))
        : e.definitions,
    }));

    return {
      contextXml: `<dictionary_context>${JSON.stringify(compactList)}</dictionary_context>`,
      matchedWordData,
    };
  } catch (err) {
    console.warn('[Dictionary Query Warning]:', err);
    return {
      contextXml: '<dictionary_context>EMPTY</dictionary_context>',
      matchedWordData: null,
    };
  }
}

function isValidUUID(value?: string | null): value is string {
  if (!value || typeof value !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim());
}

/**
 * Truy vấn lịch sử các lượt làm bài từ test_attempts để xây dựng hồ sơ năng lực thực tế
 */
export async function getStudentProficiencyProfile(
  userId: string
): Promise<StudentProficiencyProfile | null> {
  if (!userId) return null;

  try {
    let attempts: any[] = [];
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('test_attempts')
        .select('id, test_id, user_answers, selected_parts, total_questions, correct_count, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });
      if (!error && data) {
        attempts = data;
      }
    }

    if (attempts.length === 0) {
      attempts = await queryBuilder('test_attempts', {
        filters: { user_id: userId },
        orderBy: { column: 'created_at', ascending: true },
      }).catch(() => []);
    }

    if (!attempts || attempts.length === 0) {
      return null;
    }

    const accuracies: number[] = [];
    for (const a of attempts) {
      const totalQ = Number(a.total_questions) || 200;
      const correct = Number(a.correct_count) || 0;
      const acc = totalQ > 0 ? Math.min(100, Math.max(0, (correct / totalQ) * 100)) : 0;
      accuracies.push(acc);
    }

    const totalAttempts = attempts.length;
    const averageAccuracy = Math.round(
      accuracies.reduce((sum, val) => sum + val, 0) / totalAttempts
    );
    const highestAccuracy = Math.round(Math.max(...accuracies));

    let level: 'weak' | 'average' | 'good' = 'average';
    let levelLabel = 'Trung bình (40% - 69%)';
    if (averageAccuracy < 40) {
      level = 'weak';
      levelLabel = 'Yếu / Cần củng cố nền tảng (< 40%)';
    } else if (averageAccuracy >= 70) {
      level = 'good';
      levelLabel = 'Khá / Giỏi (>= 70%)';
    }

    // Tính điểm mạnh / yếu theo từng Part (Part 1 - 7) từ questions + user_answers
    const partAgg: Record<number, { correct: number; total: number }> = {
      1: { correct: 0, total: 0 },
      2: { correct: 0, total: 0 },
      3: { correct: 0, total: 0 },
      4: { correct: 0, total: 0 },
      5: { correct: 0, total: 0 },
      6: { correct: 0, total: 0 },
      7: { correct: 0, total: 0 },
    };

    const uniqueTestIds = [...new Set(attempts.map((a) => a.test_id).filter(Boolean))];
    if (supabaseAdmin && uniqueTestIds.length > 0) {
      const { data: qRows } = await supabaseAdmin
        .from('questions')
        .select('test_id, question_number, part_number, correct_option')
        .in('test_id', uniqueTestIds);

      if (qRows && qRows.length > 0) {
        const questionsByTest = new Map<string, Array<{ question_number: number; part_number: number; correct_option: string }>>();
        for (const q of qRows) {
          if (!q.test_id || !q.part_number) continue;
          const list = questionsByTest.get(q.test_id) || [];
          list.push({
            question_number: Number(q.question_number),
            part_number: Number(q.part_number),
            correct_option: String(q.correct_option || '').trim().toUpperCase(),
          });
          questionsByTest.set(q.test_id, list);
        }

        for (const a of attempts) {
          const testQs = questionsByTest.get(a.test_id);
          if (!testQs || testQs.length === 0) continue;

          const userAnswers = (a.user_answers && typeof a.user_answers === 'object') ? a.user_answers : {};
          const selectedParts: number[] = Array.isArray(a.selected_parts)
            ? a.selected_parts.map(Number).filter((n: number) => !isNaN(n) && n >= 1 && n <= 7)
            : [];

          for (const q of testQs) {
            if (q.part_number < 1 || q.part_number > 7) continue;
            const rawAns = userAnswers[q.question_number] ?? userAnswers[String(q.question_number)];
            const hasAnswered = typeof rawAns === 'string' && rawAns.trim().length > 0;
            const inSelectedScope = selectedParts.length > 0 ? selectedParts.includes(q.part_number) : hasAnswered;

            if (!inSelectedScope) continue;

            partAgg[q.part_number].total += 1;
            if (hasAnswered && rawAns.trim().toUpperCase() === q.correct_option) {
              partAgg[q.part_number].correct += 1;
            }
          }
        }
      }
    }

    const allParts: StudentPartProficiency[] = [];
    for (let p = 1; p <= 7; p++) {
      const item = partAgg[p];
      if (item.total > 0) {
        allParts.push({
          part: p,
          correct: item.correct,
          total: item.total,
          accuracy: Math.round((item.correct / item.total) * 100),
        });
      }
    }

    const strongParts = allParts.filter((p) => p.accuracy >= 70);
    const weakParts = allParts.filter((p) => p.accuracy < 70);

    return {
      totalAttempts,
      averageAccuracy,
      highestAccuracy,
      level,
      levelLabel,
      strongParts,
      weakParts,
      allParts,
    };
  } catch (err) {
    console.warn('[Student Proficiency Query Warning]:', err);
    return null;
  }
}

export interface StoredExamChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

/**
 * Tải lại lịch sử hội thoại theo attempt_id (có kiểm tra quyền sở hữu user_id)
 */
export async function getAttemptChatHistory(
  attemptId: string,
  userId: string
): Promise<{ authorized: boolean; messages: StoredExamChatMessage[] }> {
  if (!supabaseAdmin || !isValidUUID(attemptId) || !userId) {
    return { authorized: false, messages: [] };
  }

  try {
    const { data: attemptRow, error: attErr } = await supabaseAdmin
      .from('test_attempts')
      .select('id, user_id')
      .eq('id', attemptId)
      .single();

    if (attErr || !attemptRow || attemptRow.user_id !== userId) {
      return { authorized: false, messages: [] };
    }

    const { data: chatRows, error: chatErr } = await supabaseAdmin
      .from('exam_ai_chats')
      .select('id, role, content, created_at')
      .eq('attempt_id', attemptId)
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (chatErr) {
      console.warn('[Exam AI Chat History Read Warning]:', chatErr.message);
      return { authorized: true, messages: [] };
    }

    const messages: StoredExamChatMessage[] = (chatRows || []).map((row: any) => ({
      id: String(row.id),
      role: row.role === 'user' ? 'user' : 'assistant',
      content: String(row.content || ''),
      created_at: String(row.created_at || new Date().toISOString()),
    }));

    return { authorized: true, messages };
  } catch (err) {
    console.warn('[Exam AI Chat History Error]:', err);
    return { authorized: false, messages: [] };
  }
}

/**
 * Lưu cặp tin nhắn user & assistant vào bảng exam_ai_chats
 */
export async function saveAttemptChatMessages(
  attemptId: string | undefined,
  userId: string | undefined,
  userContent: string,
  assistantContent: string
): Promise<void> {
  if (!supabaseAdmin || !isValidUUID(attemptId) || !userId) return;
  if (!userContent.trim() || !assistantContent.trim()) return;

  try {
    // Đảm bảo attempt thuộc về đúng user đang đăng nhập
    const { data: attemptRow } = await supabaseAdmin
      .from('test_attempts')
      .select('id, user_id')
      .eq('id', attemptId)
      .single();

    if (!attemptRow || attemptRow.user_id !== userId) {
      return;
    }

    const userTime = new Date();
    const assistantTime = new Date(userTime.getTime() + 10);

    const { error } = await supabaseAdmin.from('exam_ai_chats').insert([
      {
        attempt_id: attemptId,
        user_id: userId,
        role: 'user',
        content: userContent,
        created_at: userTime.toISOString(),
      },
      {
        attempt_id: attemptId,
        user_id: userId,
        role: 'assistant',
        content: assistantContent,
        created_at: assistantTime.toISOString(),
      },
    ]);

    if (error) {
      console.warn('[Exam AI Chat Save Warning]:', error.message);
    }
  } catch (err) {
    console.warn('[Exam AI Chat Save Error]:', err);
  }
}

/**
 * Handle AI Tutor & Dictionary chat request with 3-step Cost-Saving Pipeline
 */
export async function handleAiTutorChat(body: {
  message?: string;
  targetWord?: string;
  history?: ChatHistoryItem[];
  examContext?: ExamAiContext;
  userId?: string;
}) {
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const history: ChatHistoryItem[] = Array.isArray(body.history) ? body.history : [];
  const explicitWord = typeof body.targetWord === 'string' ? body.targetWord.trim() : undefined;
  const examContext = body.examContext;
  const hasExamContext = Boolean(examContext && typeof examContext === 'object');
  const userId = typeof body.userId === 'string' ? body.userId.trim() : undefined;

  if (!message && !explicitWord) {
    return NextResponse.json({ error: 'Message or targetWord is required' }, { status: 400 });
  }

  const effectiveMessage = message || `Giải thích từ "${explicitWord}"`;

  // SPECIAL PIPELINE: Exam Context Mode (Khi được gọi từ ExamAiTutorCard tại trang kết quả thi)
  if (hasExamContext && examContext) {
    // Check if question has exam intent (câu hỏi, số thứ tự, part, lỗi sai, ngữ pháp, mẹo, etc.)
    const hasExamIntent =
      /(?:câu\s*\d+|\b\d+\b|part\s*\d+|đáp\s*án|tại\s*sao|giải\s*thích|lỗi|sai|đúng|ngữ\s*pháp|từ\s*vựng|mẹo|review|bài|chữa|tổng\s*kết|lộ\s*trình)/i.test(
        effectiveMessage
      );

    // Bỏ qua bouncer đối với các câu hỏi về bài thi hoặc câu ngắn/số thứ tự
    if (!hasExamIntent) {
      const bouncerReply = checkZeroCostBouncer(effectiveMessage);
      if (bouncerReply) {
        await saveAttemptChatMessages(examContext.attemptId, userId, effectiveMessage, bouncerReply);
        return NextResponse.json({
          success: true,
          reply: bouncerReply,
          model: 'zero-cost-bouncer',
          ragUsed: false,
          bouncerHit: true,
          matchedWordData: null,
        });
      }
    }

    if (!getGeminiApiKey()) {
      return geminiKeyErrorResponse();
    }

    // Lấy song song hồ sơ năng lực học viên và lịch sử chat cũ (nếu client chưa gửi đủ)
    const [proficiencyProfile, storedChat] = await Promise.all([
      userId ? getStudentProficiencyProfile(userId) : Promise.resolve(null),
      history.length === 0 && userId && isValidUUID(examContext.attemptId)
        ? getAttemptChatHistory(examContext.attemptId, userId)
        : Promise.resolve({ authorized: false, messages: [] }),
    ]);

    const effectiveHistory: ChatHistoryItem[] =
      history.length > 0
        ? history
        : storedChat.messages.map((m) => ({ role: m.role, content: m.content }));

    const personalizedSystemPrompt = buildPersonalizedExamReviewSystemPrompt(proficiencyProfile);

    // Trích xuất số câu hỏi học viên nhắc tới trong tin nhắn
    const qMatches: number[] = [];
    const qRegex = /(?:câu\s*|question\s*|#\s*)?(\b\d+\b)/gi;
    let match: RegExpExecArray | null;
    while ((match = qRegex.exec(effectiveMessage)) !== null) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num >= 1 && num <= 200) {
        qMatches.push(num);
      }
    }

    const uniqueQNums = [...new Set(qMatches)];
    const allQuestions = Array.isArray(examContext.questionDetails) ? examContext.questionDetails : [];

    let relevantQuestions: ExamQuestionDetail[] = [];
    if (uniqueQNums.length > 0) {
      // Ưu tiên câu hỏi cụ thể được người dùng hỏi
      relevantQuestions = allQuestions
        .filter((q) => uniqueQNums.includes(q.questionNumber))
        .slice(0, 5);
    }

    // Nếu không nhắc số câu cụ thể, chọn tối đa 5 câu làm sai tiêu biểu trong phạm vi selectedParts
    if (relevantQuestions.length === 0) {
      const wrongList = allQuestions.filter((q) => q.isCorrect === false);
      relevantQuestions = (wrongList.length > 0 ? wrongList : allQuestions).slice(0, 5);
    }

    // Nén dữ liệu câu hỏi thành object tối giản để tiết kiệm token
    const compactQuestions = relevantQuestions.map((q) => ({
      cau: q.questionNumber,
      part: q.partNumber,
      de_bai: q.questionText || '',
      cac_lua_chon: q.options || {},
      hoc_vien_chon: q.userAnswer || 'Chưa trả lời',
      dap_an_dung: q.correctAnswer,
      giai_thich_goc: q.explanation || '',
      transcript: q.transcript || '',
    }));

    const historyText = effectiveHistory
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Học viên' : 'Gia sư AI'}: ${m.content}`)
      .join('\n');

    const prompt = `<exam_context>
Thong_tin_de_thi:
- Tên đề: ${examContext.testTitle || 'TOEIC Test'}
- Phạm vi Part học viên chọn ôn: ${(examContext.selectedParts || []).join(', ') || 'Tất cả 7 Part'}
- Các Part làm chưa tốt: ${JSON.stringify(examContext.weakParts || [])}
- Các Part làm tốt: ${JSON.stringify(examContext.goodParts || [])}
- Các Part chưa làm trong phạm vi: ${JSON.stringify(examContext.skippedPartsInScope || [])}

Chi_tiet_cau_hoi_lien_quan:
${JSON.stringify(compactQuestions, null, 2)}
</exam_context>

LỊCH SỬ HỘI THOẠI TRONG PHIÊN:
${historyText || '(Chưa có hội thoại trước đó)'}

CÂU HỎI CỦA HỌC VIÊN:
${effectiveMessage}`;

    const { text, model } = await geminiGenerateText({
      prompt,
      systemInstruction: personalizedSystemPrompt,
      maxOutputTokens: 2500,
      temperature: 0.3,
      allowContinuation: true,
    });

    // Lưu lịch sử hội thoại theo attempt_id vào Supabase
    await saveAttemptChatMessages(examContext.attemptId, userId, effectiveMessage, text);

    return NextResponse.json({
      success: true,
      reply: text,
      model,
      ragUsed: false,
      examContextUsed: true,
      personalizedLevel: proficiencyProfile?.level || null,
      matchedWordData: null,
    });
  }

  // STEP 1: Zero-Cost Bouncer (Dành cho trang tra từ vựng / ai-tutor thông thường)
  const bouncerReply = checkZeroCostBouncer(effectiveMessage);
  if (bouncerReply) {
    return NextResponse.json({
      success: true,
      reply: bouncerReply,
      model: 'zero-cost-bouncer',
      ragUsed: false,
      bouncerHit: true,
      matchedWordData: null,
    });
  }

  // STEP 2: Conditional DB Lookup
  const detectedTargetWord = extractTargetWord(effectiveMessage, explicitWord);
  const { contextXml, matchedWordData } = await queryDictionaryContext(detectedTargetWord);

  // STEP 3: Check API Key & Call LLM with DICTIONARY_SYSTEM_PROMPT
  if (!getGeminiApiKey()) {
    return geminiKeyErrorResponse();
  }

  const historyText = history
    .slice(-4)
    .map((m) => `${m.role === 'user' ? 'Học viên' : 'Gia sư AI'}: ${m.content}`)
    .join('\n');

  const userPrompt = `NGỮ CẢNH TỪ ĐIỂN:
${contextXml}

LỊCH SỬ HỘI THOẠI GẦN ĐÂY:
${historyText || '(Không có)'}

CÂU HỎI CỦA HỌC VIÊN:
${effectiveMessage}`;

  const { text, model } = await geminiGenerateText({
    prompt: userPrompt,
    systemInstruction: DICTIONARY_SYSTEM_PROMPT,
    maxOutputTokens: 2500,
    temperature: 0.4,
    allowContinuation: true,
  });

  return NextResponse.json({
    success: true,
    reply: text,
    model,
    ragUsed: Boolean(matchedWordData),
    matchedWordData,
  });
}
