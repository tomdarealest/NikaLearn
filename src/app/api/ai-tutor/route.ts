import { NextRequest, NextResponse } from 'next/server';
import { handleAiTutorChat } from '@/lib/ai-tutor-service';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const cookieToken = req.cookies.get('auth_token')?.value;
    const headerToken = extractTokenFromHeader(req.headers.get('Authorization'));
    const token = cookieToken || headerToken;
    const payload = token ? verifyToken(token) : null;

    return await handleAiTutorChat({
      ...body,
      userId: payload?.userId || undefined,
    });
  } catch (error) {
    console.error('AI Tutor API Error:', error);
    return NextResponse.json(
      {
        error: 'Failed to process AI tutor request',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
