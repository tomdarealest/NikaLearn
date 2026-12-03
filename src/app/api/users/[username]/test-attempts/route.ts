import { NextRequest, NextResponse } from 'next/server';
import { queryOneBuilder, queryBuilder } from '@/lib/db';
import { supabaseAdmin } from '@/lib/supabase';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { username: rawUsername } = await params;
    const username = decodeURIComponent(rawUsername).replace(/^@/, '').trim();

    // 1. Xác thực phiên đăng nhập qua JWT cookie hoặc header
    const cookieToken = request.cookies.get('auth_token')?.value;
    const headerToken = extractTokenFromHeader(request.headers.get('Authorization'));
    const token = cookieToken || headerToken;

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized - Vui lòng đăng nhập để xem lịch sử thi' },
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

    // 2. Tìm người dùng theo username hoặc id
    let user = await queryOneBuilder<{ id: string; username: string }>('users', {
      select: 'id, username',
      filters: { username },
    });

    if (!user) {
      user = await queryOneBuilder<{ id: string; username: string }>('users', {
        select: 'id, username',
        filters: { id: username },
      });
    }

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Không tìm thấy người dùng' },
        { status: 404 }
      );
    }

    // 3. Rào quyền bảo mật nghiêm ngặt: Chỉ chính chủ mới được truy xuất lịch sử thi của mình
    if (user.id !== payload.userId) {
      return NextResponse.json(
        {
          success: false,
          message: 'Forbidden - Bạn chỉ có quyền truy xuất lịch sử bài thi của chính mình',
        },
        { status: 403 }
      );
    }

    const userId = payload.userId;

    // Fetch attempts from test_attempts table
    let attempts: any[] = [];
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('test_attempts')
        .select('*')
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
      });
    }

    // Get unique test IDs
    const testIds = [...new Set(attempts.map((a) => a.test_id).filter(Boolean))];
    const testMap = new Map<string, string>();

    if (testIds.length > 0) {
      if (supabaseAdmin) {
        // Query exams table first (danh sách đề thi hiển thị trên kho đề /exam)
        const { data: examsData } = await supabaseAdmin
          .from('exams')
          .select('id, title')
          .in('id', testIds);
        if (examsData) {
          examsData.forEach((t) => {
            if (t.id && t.title) testMap.set(t.id, t.title.trim());
          });
        }

        // Query tests table as fallback
        const { data: testsData } = await supabaseAdmin
          .from('tests')
          .select('id, title')
          .in('id', testIds);
        if (testsData) {
          testsData.forEach((t) => {
            if (t.id && t.title && !testMap.has(t.id)) testMap.set(t.id, t.title.trim());
          });
        }
      } else {
        const examsData = await queryBuilder('exams', {
          select: 'id, title',
        }).catch(() => []);
        if (examsData) {
          examsData.forEach((t: any) => {
            if (t?.id && t?.title) testMap.set(t.id, String(t.title).trim());
          });
        }

        const testsData = await queryBuilder('tests', {
          select: 'id, title',
        }).catch(() => []);
        if (testsData) {
          testsData.forEach((t: any) => {
            if (t?.id && t?.title && !testMap.has(t.id)) testMap.set(t.id, String(t.title).trim());
          });
        }
      }
    }

    // Format attempts
    const formattedAttempts = attempts.map((a, idx) => {
      const testTitle = testMap.get(a.test_id) || `Test ${idx + 1}`;

      const selectedParts: number[] = Array.isArray(a.selected_parts)
        ? [...a.selected_parts].map(Number).filter((n) => !isNaN(n)).sort((x, y) => x - y)
        : [];
      const totalQuestions = a.total_questions || 200;
      const correctCount = a.correct_count || 0;
      const accuracyRate = totalQuestions > 0 ? (correctCount / totalQuestions) * 100 : 0;

      // Determine label:
      // If all 7 parts: show real test name (e.g. "Test 1")
      // If single part: show "Part X" (e.g. "Part 1")
      // If multiple parts: show "Part X, Y..." (e.g. "Part 1, 2")
      const isFullTest = selectedParts.length >= 7 || selectedParts.length === 0;
      let displayLabel = testTitle;
      if (!isFullTest) {
        if (selectedParts.length === 1) {
          displayLabel = `Part ${selectedParts[0]}`;
        } else {
          displayLabel = `Part ${selectedParts.join(', ')}`;
        }
      }

      // Format date in Vietnam locale
      const createdAtDate = new Date(a.created_at);
      const day = String(createdAtDate.getDate()).padStart(2, '0');
      const month = String(createdAtDate.getMonth() + 1).padStart(2, '0');
      const year = createdAtDate.getFullYear();
      const formattedDate = `${day}/${month}/${year}`;

      const hours = String(createdAtDate.getHours()).padStart(2, '0');
      const minutes = String(createdAtDate.getMinutes()).padStart(2, '0');
      const formattedTime = `${hours}:${minutes}`;

      const roundedAccuracy = Math.round(accuracyRate * 10) / 10;
      const accuracyDisplay = roundedAccuracy.toString().replace('.', ',') + '%';

      return {
        id: a.id,
        test_id: a.test_id,
        test_title: testTitle,
        display_label: displayLabel,
        is_full_test: isFullTest,
        selected_parts: selectedParts,
        correct_count: correctCount,
        wrong_count: a.wrong_count || 0,
        skipped_count: a.skipped_count || 0,
        total_questions: totalQuestions,
        accuracy_rate: roundedAccuracy,
        accuracy_display: accuracyDisplay,
        time_taken_seconds: a.time_taken_seconds || 0,
        created_at: a.created_at,
        formatted_date: formattedDate,
        formatted_time: formattedTime,
        full_timestamp: `${formattedDate} ${formattedTime}`,
      };
    });

    return NextResponse.json({
      success: true,
      data: formattedAttempts,
    });
  } catch (error: any) {
    console.error('Error fetching test attempts:', error);
    return NextResponse.json(
      { success: false, message: 'Lỗi tải lịch sử bài thi' },
      { status: 500 }
    );
  }
}
