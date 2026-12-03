import { NextRequest, NextResponse } from 'next/server';
import { queryOneBuilder, insert, update } from '@/lib/db';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';

/**
 * POST /api/flashcards/progress
 * 
 * Ghi nhận tiến độ học flashcard cho người dùng hiện tại
 * Body:
 * - count?: number (số thẻ đã học, mặc định 1)
 * - topicId?: string
 * - cardId?: string
 * - rating?: string ('remembered' | 'not_yet' | 'difficult')
 * - userId?: string (tùy chọn)
 */
export async function POST(request: NextRequest) {
  try {
    const cookieToken = request.cookies.get('auth_token')?.value;
    const headerToken = extractTokenFromHeader(request.headers.get('Authorization'));
    const token = cookieToken || headerToken;

    let userId: string | null = null;
    if (token) {
      const payload = verifyToken(token);
      if (payload?.userId) {
        userId = payload.userId;
      }
    }

    const body = await request.json().catch(() => ({}));
    if (!userId && body.userId) {
      userId = body.userId;
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng đăng nhập để lưu tiến độ flashcard' },
        { status: 401 }
      );
    }

    const count = typeof body.count === 'number' && body.count > 0 ? body.count : 1;

    // Get today's date in Vietnam timezone YYYY-MM-DD
    const today = new Date();
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const todayStr = formatter.format(today);

    // Look up existing flashcard activities for this user
    const existingMeta = await queryOneBuilder<{ id: string; meta_value: string }>(
      'user_metadata',
      {
        select: 'id, meta_value',
        filters: {
          user_id: userId,
          meta_key: 'flashcard_activities',
        },
      }
    );

    let activitiesData: {
      daily: Record<string, number>;
      total: number;
      last_studied?: string;
    } = {
      daily: {},
      total: 0,
    };

    if (existingMeta?.meta_value) {
      try {
        const parsed = JSON.parse(existingMeta.meta_value);
        activitiesData = {
          daily: parsed.daily || {},
          total: typeof parsed.total === 'number' ? parsed.total : 0,
        };
      } catch (e) {
        console.warn('Failed to parse existing flashcard_activities:', e);
      }
    }

    // Increment today's count
    activitiesData.daily[todayStr] = (activitiesData.daily[todayStr] || 0) + count;
    activitiesData.total = (activitiesData.total || 0) + count;
    activitiesData.last_studied = new Date().toISOString();

    const serialized = JSON.stringify(activitiesData);
    const nowIso = new Date().toISOString();

    if (existingMeta?.id) {
      await update(
        'user_metadata',
        { id: existingMeta.id },
        {
          meta_value: serialized,
          updated_at: nowIso,
        }
      );
    } else {
      await insert('user_metadata', [{
        user_id: userId,
        meta_key: 'flashcard_activities',
        meta_value: serialized,
        created_at: nowIso,
        updated_at: nowIso,
      }]);
    }

    // Update user's learning_streak if they studied today
    try {
      const user = await queryOneBuilder<{ id: string; learning_streak: number }>(
        'users',
        { select: 'id, learning_streak', filters: { id: userId } }
      );
      if (user) {
        const streak = Math.max(1, (user.learning_streak || 0));
        await update('users', { id: userId }, { learning_streak: streak, updated_at: nowIso });
      }
    } catch {}

    return NextResponse.json({
      success: true,
      message: 'Ghi nhận lượt học flashcard thành công',
      data: {
        date: todayStr,
        todayCount: activitiesData.daily[todayStr],
        totalCount: activitiesData.total,
      },
    });
  } catch (error: any) {
    console.error('Error logging flashcard progress:', error);
    return NextResponse.json(
      { success: false, message: 'Lỗi ghi nhận tiến độ flashcard' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/flashcards/progress
 * 
 * Lấy lịch sử học flashcard của người dùng hiện tại
 */
export async function GET(request: NextRequest) {
  try {
    const cookieToken = request.cookies.get('auth_token')?.value;
    const headerToken = extractTokenFromHeader(request.headers.get('Authorization'));
    const token = cookieToken || headerToken;

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Không tìm thấy token' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload?.userId) {
      return NextResponse.json(
        { success: false, message: 'Token không hợp lệ' },
        { status: 401 }
      );
    }

    const meta = await queryOneBuilder<{ meta_value: string }>(
      'user_metadata',
      {
        select: 'meta_value',
        filters: {
          user_id: payload.userId,
          meta_key: 'flashcard_activities',
        },
      }
    );

    let activitiesData = {
      daily: {} as Record<string, number>,
      total: 0,
      last_studied: null as string | null,
    };

    if (meta?.meta_value) {
      try {
        const parsed = JSON.parse(meta.meta_value);
        activitiesData = {
          daily: parsed.daily || {},
          total: parsed.total || 0,
          last_studied: parsed.last_studied || null,
        };
      } catch {}
    }

    return NextResponse.json({
      success: true,
      data: activitiesData,
    });
  } catch (error: any) {
    console.error('Get flashcard progress error:', error);
    return NextResponse.json(
      { success: false, message: 'Lỗi lấy tiến độ flashcard' },
      { status: 500 }
    );
  }
}
