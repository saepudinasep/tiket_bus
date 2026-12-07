import { NextRequest, NextResponse } from 'next/server';
import { loginAdmin } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Email dan password wajib diisi' },
        { status: 400 },
      );
    }

    const result = await loginAdmin(email, password);
    if (!result) {
      return NextResponse.json(
        { success: false, message: 'Email atau password salah' },
        { status: 401 },
      );
    }

    const res = NextResponse.json({
      success: true,
      data: { user: result.user },
      message: 'Login berhasil',
    });

    // Set httpOnly cookie
    res.cookies.set('busgo_admin_token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24,
      path: '/',
    });

    return res;
  } catch (err) {
    console.error('[POST /api/admin/login]', err);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan server' },
      { status: 500 },
    );
  }
}
