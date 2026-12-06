import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';
import { queryOneBuilder } from '@/lib/db';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params;

    if (!attemptId || !UUID_REGEX.test(attemptId)) {
      return NextResponse.json(
        { success: false, message: 'Mã lượt làm bài (attempt_id) không hợp lệ' },
        { status: 400 }
      );
    }

    // 1. Xác thực phiên đăng nhập qua JWT cookie hoặc Authorization header
    const cookieToken = req.cookies.get('auth_token')?.value;
    const headerToken = extractTokenFromHeader(req.headers.get('Authorization'));
    const token = cookieToken || headerToken;

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized - Vui lòng đăng nhập để xem kết quả bài thi' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload?.userId) {
      return NextResponse.json(
        { success: false, message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn' },
        { status: 401 }
      );
    }

    // 2. Truy vấn bản ghi test_attempts
    let attempt: any = null;
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('test_attempts')
        .select('*')
        .eq('id', attemptId)
        .single();
      if (!error && data) {
        attempt = data;
      }
    }

    if (!attempt) {
      attempt = await queryOneBuilder<any>('test_attempts', {
        select: '*',
        filters: { id: attemptId },
      }).catch(() => null);
    }

    if (!attempt) {
      return NextResponse.json(
        { success: false, message: 'Không tìm thấy kết quả bài thi' },
        { status: 404 }
      );
    }

    // 3. Rào quyền chính chủ (hoặc Teacher/Admin xem bài sinh viên đã chia sẻ)
    let userRole = String((payload as any).role || '').trim().toLowerCase();
    if (!userRole) {
      const currentUser = await queryOneBuilder<{ role: string | null }>('users', {
        select: 'role',
        filters: { id: payload.userId },
      }).catch(() => null);
      userRole = String(currentUser?.role || '').trim().toLowerCase();
    }
    const isOwner = attempt.user_id === payload.userId;
    const isStaffAllowed =
      (userRole === 'teacher' || userRole === 'admin') &&
      attempt.is_shared_with_teacher !== false;

    if (!isOwner && !isStaffAllowed) {
      return NextResponse.json(
        {
          success: false,
          message: 'Bạn không có quyền xem kết quả bài thi của tài khoản khác',
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        attempt,
      },
    });
  } catch (err: any) {
    console.error('[Exam Attempt Detail API Error]:', err);
    return NextResponse.json(
      { success: false, message: 'Không thể tải dữ liệu kết quả bài thi' },
      { status: 500 }
    );
  }
}
