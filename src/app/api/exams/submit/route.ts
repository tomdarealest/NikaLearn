import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';
import { queryOneBuilder } from '@/lib/db';
import {
  sendEmail,
  generateExamResultEmailHTML,
  generateExamResultEmailText,
} from '@/lib/email';

function formatDurationHMS(totalSeconds: number): string {
  const safeSecs = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSecs / 3600);
  const minutes = Math.floor((safeSecs % 3600) / 60);
  const seconds = safeSecs % 60;
  return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function estimateToeicSectionScore(correct: number, maxSectionQuestions = 100): number {
  const ratio = Math.max(0, Math.min(1, correct / Math.max(1, maxSectionQuestions)));
  const raw = Math.round((ratio * 490 + 5) / 5) * 5;
  return Math.max(5, Math.min(495, raw));
}

export async function POST(req: NextRequest) {
  try {
    const cookieToken = req.cookies.get('auth_token')?.value;
    const headerToken = extractTokenFromHeader(req.headers.get('Authorization'));
    const token = cookieToken || headerToken;

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized - Vui lòng đăng nhập để nộp bài' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload?.userId) {
      return NextResponse.json(
        { success: false, message: 'Token không hợp lệ hoặc đã hết hạn' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      testId,
      routeExamId,
      testTitle: clientTestTitle,
      userAnswers,
      selectedParts,
      totalQuestions,
      correctCount,
      wrongCount,
      skippedCount,
      timeTakenSeconds,
      mode,
      tabSwitchCount,
      listeningCorrect,
      readingCorrect,
    } = body;

    if (!testId || !userAnswers) {
      return NextResponse.json(
        { success: false, message: 'Thiếu dữ liệu bài làm (testId hoặc userAnswers)' },
        { status: 400 }
      );
    }

    const partsArray: number[] = Array.isArray(selectedParts)
      ? [...new Set(selectedParts.map(Number).filter((n) => !isNaN(n) && n >= 1 && n <= 7))].sort(
          (a, b) => a - b
        )
      : [1, 2, 3, 4, 5, 6, 7];

    const normalizedTotal = Math.max(1, Number(totalQuestions) || 200);
    const normalizedCorrect = Math.max(0, Number(correctCount) || 0);
    const normalizedWrong = Math.max(0, Number(wrongCount) || 0);
    const normalizedSkipped = Math.max(0, Number(skippedCount) || 0);
    const normalizedTime = Math.max(0, Number(timeTakenSeconds) || 0);
    const examMode = mode === 'full_test' || partsArray.length >= 7 ? 'full_test' : 'practice';
    const isFullTest = examMode === 'full_test';

    if (!supabaseAdmin) {
      return NextResponse.json(
        { success: false, message: 'Cấu hình cơ sở dữ liệu máy chủ chưa sẵn sàng' },
        { status: 500 }
      );
    }

    // 1. Lưu lượt làm bài vào bảng test_attempts với đúng user_id từ session JWT
    const { data: insertedRow, error: insertError } = await supabaseAdmin
      .from('test_attempts')
      .insert({
        user_id: payload.userId,
        test_id: testId,
        user_answers: userAnswers,
        selected_parts: partsArray,
        total_questions: normalizedTotal,
        correct_count: normalizedCorrect,
        wrong_count: normalizedWrong,
        skipped_count: normalizedSkipped,
        score: normalizedCorrect,
        time_taken_seconds: normalizedTime,
      })
      .select('id')
      .single();

    if (insertError || !insertedRow?.id) {
      console.error('[Exam Submit] Failed to insert test_attempts:', insertError);
      return NextResponse.json(
        { success: false, message: 'Không thể lưu kết quả bài thi vào cơ sở dữ liệu' },
        { status: 500 }
      );
    }

    const attemptId = String(insertedRow.id);

    // 2. Gửi Email thông báo kết quả bất đồng bộ (non-blocking) để không làm chậm chuyển trang
    const originHeader = req.headers.get('origin');
    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.APP_URL ||
      originHeader ||
      req.nextUrl.origin ||
      'http://localhost:3000'
    ).replace(/\/$/, '');

    void (async () => {
      try {
        const userRow = await queryOneBuilder<{
          email: string | null;
          full_name: string | null;
          username: string | null;
        }>('users', {
          select: 'email, full_name, username',
          filters: { id: payload.userId },
        });

        const recipientEmail = (userRow?.email || '').trim().toLowerCase();
        const isSyntheticEmail =
          !recipientEmail ||
          recipientEmail.endsWith('@phone.nikalearn.edu.vn') ||
          recipientEmail.endsWith('@facebook.nikalearn.edu.vn');

        if (isSyntheticEmail || !recipientEmail.includes('@')) {
          return;
        }

        // Lấy tên đề thi chính xác từ DB nếu có
        let resolvedTitle = typeof clientTestTitle === 'string' && clientTestTitle.trim()
          ? clientTestTitle.trim()
          : 'Đề thi TOEIC';

        if (supabaseAdmin) {
          const { data: testData } = await supabaseAdmin
            .from('tests')
            .select('title')
            .eq('id', testId)
            .single();
          if (testData?.title) {
            resolvedTitle = String(testData.title).trim();
          } else {
            const { data: examData } = await supabaseAdmin
              .from('exams')
              .select('title')
              .eq('id', testId)
              .single();
            if (examData?.title) {
              resolvedTitle = String(examData.title).trim();
            }
          }
        }

        const partsText = partsArray.map((p) => `Part ${p}`).join(', ');
        const scopeLabel = isFullTest
          ? 'Full Test (Part 1 – Part 7)'
          : `Luyện tập: ${partsText}`;
        const subjectScope = isFullTest ? 'Full Test' : partsText;

        const accuracyPercent = ((normalizedCorrect / normalizedTotal) * 100).toFixed(1);
        const timeFormatted = formatDurationHMS(normalizedTime);

        let etsScore: number | undefined;
        if (isFullTest) {
          if (typeof listeningCorrect === 'number' && typeof readingCorrect === 'number') {
            etsScore =
              estimateToeicSectionScore(listeningCorrect, 100) +
              estimateToeicSectionScore(readingCorrect, 100);
          } else {
            etsScore = Math.max(
              10,
              Math.min(990, Math.round((normalizedCorrect / normalizedTotal) * 198) * 5)
            );
          }
        }

        const targetExamSegment = encodeURIComponent(String(routeExamId || testId));
        const partsParam = encodeURIComponent(partsArray.join(','));
        const switchesQuery = isFullTest ? `&tab_switches=${Number(tabSwitchCount) || 0}` : '';
        const resultUrl = `${appUrl}/exam/${targetExamSegment}/result?attempt_id=${encodeURIComponent(attemptId)}&parts=${partsParam}&mode=${examMode}${switchesQuery}`;

        const studentName = userRow?.full_name || userRow?.username || 'bạn';
        const subject = `[NikaLearn] Kết quả luyện thi: ${resolvedTitle} (${subjectScope})`;

        const emailParams = {
          studentName,
          testTitle: resolvedTitle,
          scopeLabel,
          correctCount: normalizedCorrect,
          totalQuestions: normalizedTotal,
          accuracyPercent,
          timeFormatted,
          isFullTest,
          etsScore,
          resultUrl,
        };

        await sendEmail({
          to: recipientEmail,
          subject,
          html: generateExamResultEmailHTML(emailParams),
          text: generateExamResultEmailText(emailParams),
        });
      } catch (emailErr) {
        console.warn('[Exam Submit Email Warning]:', emailErr);
      }
    })();

    return NextResponse.json(
      {
        success: true,
        data: {
          attemptId,
        },
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error('[Exam Submit Error]:', err);
    return NextResponse.json(
      { success: false, message: err?.message || 'Lỗi máy chủ khi nộp bài' },
      { status: 500 }
    );
  }
}
