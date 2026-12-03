import { NextRequest, NextResponse } from 'next/server';
import { queryOneBuilder } from '@/lib/db';
import { ActivityData, ActivityDay } from '@/types/profile';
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
        { success: false, message: 'Unauthorized - Vui lòng đăng nhập để xem tiến độ học tập' },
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
    let user = await queryOneBuilder<{ id: string; username: string }>(
      'users',
      {
        select: 'id, username',
        filters: { username }
      }
    );

    if (!user) {
      user = await queryOneBuilder<{ id: string; username: string }>(
        'users',
        {
          select: 'id, username',
          filters: { id: username }
        }
      );
    }

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: 'Không tìm thấy người dùng',
        },
        { status: 404 }
      );
    }

    // 3. Rào quyền bảo mật nghiêm ngặt: Chỉ chính chủ mới được xem tiến độ học tập của mình
    if (user.id !== payload.userId) {
      return NextResponse.json(
        {
          success: false,
          message: 'Forbidden - Bạn chỉ có quyền truy xuất tiến độ học tập của chính mình',
        },
        { status: 403 }
      );
    }

    const userId = payload.userId;

    // Get activities from the last 12 months
    const oneYearAgo = new Date();
    oneYearAgo.setMonth(oneYearAgo.getMonth() - 12);
    const oneYearAgoStr = oneYearAgo.toISOString().split('T')[0];

    // Helper function to parse date to YYYY-MM-DD
    const parseDateToDateString = (dateValue: any): string | null => {
      if (!dateValue) return null;
      try {
        let date: Date;
        if (typeof dateValue === 'string') {
          if (dateValue.match(/^\d{4}-\d{2}-\d{2}$/)) {
            return dateValue;
          }
          date = new Date(dateValue);
        } else {
          date = new Date(dateValue);
        }
        if (isNaN(date.getTime())) return null;
        return date.toISOString().split('T')[0];
      } catch {
        return null;
      }
    };

    // Collect flashcard study activities
    const dateActivityMap = new Map<string, number>();

    try {
      const flashcardMeta = await queryOneBuilder<{ meta_value: string }>(
        'user_metadata',
        {
          select: 'meta_value',
          filters: {
            user_id: userId,
            meta_key: 'flashcard_activities',
          },
        }
      );

      if (flashcardMeta?.meta_value) {
        const parsed = JSON.parse(flashcardMeta.meta_value);
        const daily = parsed.daily || parsed;
        if (typeof daily === 'object' && daily !== null) {
          for (const [dateKey, count] of Object.entries(daily)) {
            if (typeof count === 'number' && count > 0) {
              const dateStr = parseDateToDateString(dateKey) || dateKey;
              if (new Date(dateStr) >= new Date(oneYearAgoStr)) {
                dateActivityMap.set(dateStr, (dateActivityMap.get(dateStr) || 0) + count);
              }
            }
          }
        }
      }
    } catch (error: any) {
      console.warn('Error fetching flashcard activities:', error?.message);
    }

    // Create a map of all days in the last 12 months (365 days)
    const activityMap = new Map<string, ActivityDay>();
    const today = new Date();
    const oneYearAgoCopy = new Date(oneYearAgo);

    // Initialize all days with 0 activity
    for (let d = new Date(oneYearAgoCopy); d <= today; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      activityMap.set(dateStr, {
        date: dateStr,
        count: 0,
        level: 0,
      });
    }

    // Fill in actual flashcard activity data
    let totalCount = 0;
    dateActivityMap.forEach((count, dateStr) => {
      totalCount += count;

      // Determine intensity level (0-4) based on flashcards studied
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (count >= 10) level = 4;
      else if (count >= 6) level = 3;
      else if (count >= 3) level = 2;
      else if (count >= 1) level = 1;

      if (activityMap.has(dateStr)) {
        activityMap.set(dateStr, {
          date: dateStr,
          count,
          level,
        });
      }
    });

    // Calculate streaks based on flashcard learning
    const sortedDates = Array.from(activityMap.keys()).sort();
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;

    const todayStr = today.toISOString().split('T')[0];
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const todayCount = activityMap.get(todayStr)?.count || 0;
    const yesterdayCount = activityMap.get(yesterdayStr)?.count || 0;

    const startIdx = todayCount > 0 
      ? sortedDates.indexOf(todayStr) 
      : yesterdayCount > 0 
        ? sortedDates.indexOf(yesterdayStr) 
        : -1;

    if (startIdx >= 0) {
      for (let i = startIdx; i >= 0; i--) {
        const activity = activityMap.get(sortedDates[i]);
        if (activity && activity.count > 0) {
          currentStreak++;
        } else {
          break;
        }
      }
    }

    // Longest streak
    tempStreak = 0;
    for (let i = 0; i < sortedDates.length; i++) {
      const activity = activityMap.get(sortedDates[i]);
      if (activity && activity.count > 0) {
        tempStreak++;
        longestStreak = Math.max(longestStreak, tempStreak);
      } else {
        tempStreak = 0;
      }
    }

    const activityData: ActivityData = {
      activities: Array.from(activityMap.values()),
      total_count: totalCount,
      current_streak: currentStreak,
      longest_streak: longestStreak,
    };

    return NextResponse.json(
      {
        success: true,
        data: activityData,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Get user flashcard activities error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Đã xảy ra lỗi khi lấy thông tin hoạt động flashcard',
      },
      { status: 500 }
    );
  }
}
