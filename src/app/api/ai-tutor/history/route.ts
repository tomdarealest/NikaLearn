import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';
import { getAttemptChatHistory } from '@/lib/ai-tutor-service';

export async function GET(req: NextRequest) {
  try {
    const attemptId = req.nextUrl.searchParams.get('attempt_id')?.trim() || '';
    if (!attemptId) {
      return NextResponse.json(
        { success: false, message: 'Thiếu tham số attempt_id' },
        { status: 400 }
      );
    }

    const cookieToken = req.cookies.get('auth_token')?.value;
    const headerToken = extractTokenFromHeader(req.headers.get('Authorization'));
    const token = cookieToken || headerToken;

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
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

    const { authorized, messages } = await getAttemptChatHistory(attemptId, payload.userId);
    if (!authorized) {
      return NextResponse.json(
        { success: false, message: 'Forbidden - Không có quyền truy cập lịch sử hội thoại bài làm này' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      messages,
    });
  } catch (error) {
    console.error('AI Tutor History API Error:', error);
    return NextResponse.json(
      { success: false, message: 'Không thể tải lịch sử trò chuyện' },
      { status: 500 }
    );
  }
}
