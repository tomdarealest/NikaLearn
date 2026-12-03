import { NextRequest, NextResponse } from 'next/server';
import {
  getSharedStudentAttempts,
  saveTeacherFeedback,
} from '@/lib/student-results-service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const testId = searchParams.get('test_id') || undefined;
    const search = searchParams.get('search') || undefined;
    const feedbackParam = searchParams.get('has_feedback');

    let hasFeedback: boolean | undefined = undefined;
    if (feedbackParam === 'true') hasFeedback = true;
    if (feedbackParam === 'false') hasFeedback = false;

    const data = await getSharedStudentAttempts({
      test_id: testId,
      has_feedback: hasFeedback,
      search: search,
    });

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error: any) {
    console.error('Error fetching student attempts for teacher:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Không thể tải danh sách bài làm sinh viên',
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { attempt_id, feedback, teacher_id, teacher_name } = body;

    if (!attempt_id || !feedback?.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: 'Vui lòng nhập nội dung nhận xét góp ý',
        },
        { status: 400 }
      );
    }

    await saveTeacherFeedback({
      attempt_id: String(attempt_id),
      feedback: String(feedback),
      teacher_id: String(teacher_id || ''),
      teacher_name: String(teacher_name || 'Giáo viên'),
    });

    return NextResponse.json({
      success: true,
      message: 'Lưu nhận xét thành công',
    });
  } catch (error: any) {
    console.error('Error saving teacher feedback:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Không thể lưu nhận xét',
        error: error.message,
      },
      { status: 500 }
    );
  }
}
