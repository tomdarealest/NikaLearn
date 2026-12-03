import { NextRequest, NextResponse } from 'next/server';
import { handleAiTutorChat } from '@/lib/ai-tutor-service';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const cookieToken = request.cookies.get('auth_token')?.value;
    const headerToken = extractTokenFromHeader(request.headers.get('Authorization'));
    const token = cookieToken || headerToken;
    const payload = token ? verifyToken(token) : null;

    return await handleAiTutorChat({
      ...body,
      userId: payload?.userId || undefined,
    });
  } catch (error) {
    console.error('TOEIC Chat Error:', error);
    return NextResponse.json(
      {
        error: 'Failed to generate response',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
