import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { query, queryOne } from './db';

const DURATION = 60 * 60 * 24; // 24 jam

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET harus dikonfigurasi untuk autentikasi admin');
  }
  return secret;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: 'superadmin' | 'admin' | 'petugas';
  is_active: number;
}

export interface JWTPayload {
  id: number;
  name: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

// Hash password
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

// Verifikasi password
export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

// Buat JWT token
export function signToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: DURATION });
}

// Verifikasi JWT token
export function verifyToken(token: string): JWTPayload | null {
  const secret = getJwtSecret();
  try {
    return jwt.verify(token, secret) as JWTPayload;
  } catch {
    return null;
  }
}

// Login: cari user + verifikasi password
export async function loginAdmin(
  email: string,
  password: string,
): Promise<{ token: string; user: AdminUser } | null> {
  const user = await queryOne<AdminUser & { password: string }>(
    `SELECT id, name, email, password, role, is_active FROM admin_users WHERE email = ? LIMIT 1`,
    [email],
  );
  if (!user || !user.is_active) return null;
  const ok = await verifyPassword(password, user.password);
  if (!ok) return null;

  // Update last_login
  await query(`UPDATE admin_users SET last_login = NOW() WHERE id = ?`, [user.id]);

  const token = signToken({ id: user.id, name: user.name, email: user.email, role: user.role });
  const { password: _, ...safeUser } = user;
  return { token, user: safeUser };
}

// Middleware helper: ambil user dari request cookie/header
import { NextRequest } from 'next/server';
export function getAdminFromRequest(req: NextRequest): JWTPayload | null {
  // Coba dari cookie
  const cookieToken = req.cookies.get('busgo_admin_token')?.value;
  if (cookieToken) return verifyToken(cookieToken);
  // Coba dari Authorization header
  const authHeader = req.headers.get('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return verifyToken(authHeader.slice(7));
  }
  return null;
}

// Cek role
export function hasRole(user: JWTPayload | null, ...roles: string[]): boolean {
  if (!user) return false;
  return roles.includes(user.role);
}
