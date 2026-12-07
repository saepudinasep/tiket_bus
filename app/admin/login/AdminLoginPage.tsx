'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (json.success) {
        router.push('/admin');
      } else {
        setError(json.message);
      }
    } catch {
      setError('Terjadi kesalahan. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const inp: React.CSSProperties = {
    width: '100%',
    background: 'rgba(15,23,42,0.07)',
    border: '1px solid rgba(15,23,42,0.1)',
    borderRadius: 12,
    padding: '0.8rem 1rem',
    color: '#14223b',
    fontFamily: 'inherit',
    fontSize: '0.95rem',
    outline: 'none',
    transition: 'border-color 0.2s',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#f5f8ff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        fontFamily: "'Plus Jakarta Sans', sans-serif",
      }}
    >
      <div style={{ width: '100%', maxWidth: 420 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div
            style={{
              width: 56,
              height: 56,
              background: '#2563eb',
              borderRadius: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.8rem',
              margin: '0 auto 1rem',
            }}
          >
            🚌
          </div>
          <h1
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: '1.8rem',
              fontWeight: 700,
              color: '#14223b',
              marginBottom: '0.3rem',
            }}
          >
            WarBus Admin
          </h1>
          <p style={{ color: '#475569', fontSize: '0.875rem' }}>
            Login untuk akses panel administrasi
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          style={{
            background: 'var(--card)',
            border: '1px solid rgba(15,23,42,0.08)',
            borderRadius: 20,
            padding: '2rem',
            boxShadow: '0 18px 55px rgba(30,64,175,0.10)',
          }}
        >
          {error && (
            <div
              style={{
                background: 'rgba(239,68,68,0.12)',
                border: '1px solid rgba(239,68,68,0.3)',
                borderRadius: 12,
                padding: '0.8rem 1rem',
                marginBottom: '1.2rem',
                color: '#b91c1c',
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              ❌ {error}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: '#475569',
                  display: 'block',
                  marginBottom: '0.4rem',
                }}
              >
                Email
              </label>
              <input
                type='email'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder='admin@busgo.id'
                required
                style={inp}
                onFocus={(e) => (e.target.style.borderColor = 'rgba(37,99,235,0.5)')}
                onBlur={(e) => (e.target.style.borderColor = 'rgba(15,23,42,0.1)')}
              />
            </div>
            <div>
              <label
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: '#475569',
                  display: 'block',
                  marginBottom: '0.4rem',
                }}
              >
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder='••••••••'
                  required
                  style={{ ...inp, paddingRight: '3rem' }}
                  onFocus={(e) => (e.target.style.borderColor = 'rgba(37,99,235,0.5)')}
                  onBlur={(e) => (e.target.style.borderColor = 'rgba(15,23,42,0.1)')}
                />
                <button
                  type='button'
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  onClick={() => setShowPassword((visible) => !visible)}
                  style={{
                    position: 'absolute',
                    right: '0.5rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '2.5rem',
                    height: '2.5rem',
                    border: 0,
                    borderRadius: 8,
                    background: 'transparent',
                    color: '#475569',
                    cursor: 'pointer',
                  }}
                >
                  <svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                    <path d='M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z' />
                    <circle cx='12' cy='12' r='3' />
                    {showPassword && <path d='M3 3l18 18' />}
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <button
            type='submit'
            disabled={loading}
            style={{
              width: '100%',
              marginTop: '1.5rem',
              padding: '0.9rem',
              background: '#2563eb',
              border: 'none',
              borderRadius: 12,
              color: '#fff',
              fontFamily: 'inherit',
              fontSize: '1rem',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              transition: 'all 0.2s',
            }}
          >
            {loading ? '⏳ Masuk...' : 'Login'}
          </button>

          <div
            style={{
              marginTop: '1.2rem',
              textAlign: 'center',
              color: '#475569',
              fontSize: '0.78rem',
            }}
          >
            Demo: admin@busgo.id / Admin@123
          </div>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          <Link href='/' style={{ color: '#475569', textDecoration: 'none', fontSize: '0.82rem' }}>
            ← Kembali ke Halaman Utama
          </Link>
        </div>
      </div>
    </div>
  );
}
