import { NextResponse } from 'next/server';

export async function POST() {
  const res = NextResponse.json({ success: true, message: 'Logout berhasil' });
  res.cookies.set('busgo_admin_token', '', { maxAge: 0, path: '/' });
  return res;
}
