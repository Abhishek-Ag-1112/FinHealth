import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value;
  const userDataCookie = request.cookies.get('user_data')?.value;

  const url = request.nextUrl.clone();
  const path = url.pathname;

  // Define public paths that do not require authentication
  const isPublicPath =
    path === '/' ||
    path === '/login' ||
    path === '/register' ||
    path === '/verify-passport';

  // 1. If not logged in and requesting a private route, redirect to login
  if (!token && !isPublicPath) {
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  // 2. If logged in:
  if (token) {
    // Prevent access to login/register
    if (path === '/login' || path === '/register') {
      url.pathname = '/dashboard';
      return NextResponse.redirect(url);
    }

    let role = 'MSME_OWNER';
    if (userDataCookie) {
      try {
        // Decode URI encoded cookie if needed
        const decoded = decodeURIComponent(userDataCookie);
        const parsed = JSON.parse(decoded);
        role = parsed.role || 'MSME_OWNER';
      } catch (e) {
        console.error('Error parsing user_data cookie in middleware:', e);
      }
    }

    // Role Enforcement: Prevent MSME owners from viewing the Lender Underwriting Console
    if (path.startsWith('/lender-dashboard') && role !== 'LOAN_OFFICER' && role !== 'ADMIN') {
      url.pathname = '/dashboard';
      return NextResponse.redirect(url);
    }

    // Role Enforcement: Prevent Lenders from accessing the standard MSME Dashboard
    if (path.startsWith('/dashboard') && role === 'LOAN_OFFICER') {
      url.pathname = '/lender-dashboard';
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

// Specify matching paths for middleware execution
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
