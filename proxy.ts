import { NextRequest, NextResponse } from 'next/server';

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Proteksi semua /admin/* kecuali /admin/login
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    const token = req.cookies.get('busgo_admin_token')?.value;

    if (!token) {
      const loginUrl = new URL('/admin/login', req.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Verifikasi JWT (decode tanpa library, aman di edge runtime)
    try {
      const parts = token.split('.');
      if (parts.length !== 3) throw new Error('invalid');
      const payload = JSON.parse(atob(parts[1]));
      if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
        const loginUrl = new URL('/admin/login', req.url);
        loginUrl.searchParams.set('redirect', pathname);
        const res = NextResponse.redirect(loginUrl);
        res.cookies.set('busgo_admin_token', '', { maxAge: 0, path: '/' });
        return res;
      }
    } catch {
      return NextResponse.redirect(new URL('/admin/login', req.url));
    }
  }

  // Proteksi API admin (kecuali login)
  if (pathname.startsWith('/api/admin') && pathname !== '/api/admin/login') {
    const token =
      req.cookies.get('busgo_admin_token')?.value ||
      req.headers.get('authorization')?.replace('Bearer ', '');

    if (!token) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
