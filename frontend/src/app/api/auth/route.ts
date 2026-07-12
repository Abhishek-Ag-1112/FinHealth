import { NextRequest, NextResponse } from 'next/server';

/**
 * API route to handle auth cookie operations.
 * POST: Set httpOnly JWT cookie
 * DELETE: Clear the cookie
 */

export async function POST(request: NextRequest) {
  try {
    const { token, expires_in } = await request.json();

    const response = NextResponse.json({ success: true });

    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: expires_in,
      path: '/',
    });

    return response;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });

  response.cookies.set('auth_token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 0,
    path: '/',
  });

  return response;
}
