import { NextRequest, NextResponse } from 'next/server';
import {
  getExamComments,
  createExamComment,
  deleteExamComment,
} from '@/lib/exam-comments-service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const examId = searchParams.get('exam_id') || undefined;

    const data = await getExamComments(examId);

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error: any) {
    console.error('Error fetching exam comments:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Không thể tải danh sách bình luận',
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { exam_id, parent_id, user_id, user_name, user_role, content } = body;

    if (!exam_id || !content?.trim() || !user_id || !user_name) {
      return NextResponse.json(
        {
          success: false,
          message: 'Thiếu thông tin bắt buộc (đề thi, nội dung bình luận, người gửi)',
        },
        { status: 400 }
      );
    }

    const comment = await createExamComment({
      exam_id: String(exam_id).trim(),
      parent_id: parent_id ? String(parent_id).trim() : null,
      user_id: String(user_id).trim(),
      user_name: String(user_name).trim(),
      user_role: user_role ? String(user_role).trim().toLowerCase() : undefined,
      content: String(content).trim(),
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Gửi bình luận thành công',
        data: comment,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error creating exam comment:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Không thể gửi bình luận',
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const commentId = searchParams.get('id');

    if (!commentId) {
      return NextResponse.json(
        {
          success: false,
          message: 'Thiếu mã bình luận cần xóa',
        },
        { status: 400 }
      );
    }

    await deleteExamComment(commentId);

    return NextResponse.json({
      success: true,
      message: 'Xóa bình luận thành công',
    });
  } catch (error: any) {
    console.error('Error deleting exam comment:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Không thể xóa bình luận',
        error: error.message,
      },
      { status: 500 }
    );
  }
}
