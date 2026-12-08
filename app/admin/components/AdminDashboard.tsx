'use client';
import { useEffect, useState } from 'react';
import { useAdminAccess } from './AdminAccessContext';

interface Stats {
  totalBookings: number;
  totalRevenue?: number;
  todayBookings: number;
  totalPassengers: number;
  topRoutes: { from_city: string; to_city: string; total: number }[];
  latestBookings: {
    booking_code: string;
    contact_name: string;
    total_price?: number;
    payment_status: string;
    booked_at: string;
    from_city: string;
    to_city: string;
    depart_date: string;
    departure_time: string;
  }[];
}

function fmt(n: number) {
  return 'Rp ' + Number(n).toLocaleString('id-ID');
}
function fmtDate(s: string) {
  return new Date(s).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const STATUS_STYLE: Record<string, { label: string; color: string; bg: string }> = {
  paid: { label: 'Lunas', color: '#15803d', bg: 'rgba(34,197,94,0.15)' },
  pending: { label: 'Pending', color: '#a16207', bg: 'rgba(245,158,11,0.15)' },
  cancelled: { label: 'Batal', color: '#b91c1c', bg: 'rgba(239,68,68,0.15)' },
  refunded: { label: 'Refund', color: '#475569', bg: 'rgba(148,163,184,0.15)' },
  expired: { label: 'Expired', color: '#475569', bg: 'rgba(100,116,139,0.15)' },
};

export default function AdminDashboard() {
  const access = useAdminAccess();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/stats', { signal: controller.signal })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok || !j.success) throw new Error(j.message || 'Gagal memuat statistik');
        setStats(j.data);
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(err instanceof Error ? err.message : 'Gagal memuat statistik');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const statCards = stats
    ? [
        {
          icon: '🎫',
          label: 'Total Booking',
          value: stats.totalBookings.toLocaleString(),
          color: '#2563eb',
          bg: 'rgba(37,99,235,0.12)',
        },
        ...(stats.totalRevenue !== undefined
          ? [
              {
                icon: '💰',
                label: 'Total Pendapatan',
                value: fmt(stats.totalRevenue),
                color: '#15803d',
                bg: 'rgba(34,197,94,0.12)',
              },
            ]
          : []),
        {
          icon: '📅',
          label: 'Booking Hari Ini',
          value: stats.todayBookings.toLocaleString(),
          color: '#0369a1',
          bg: 'rgba(56,189,248,0.12)',
        },
        {
          icon: '👤',
          label: 'Total Penumpang',
          value: stats.totalPassengers.toLocaleString(),
          color: '#6d28d9',
          bg: 'rgba(167,139,250,0.12)',
        },
      ]
    : [];

  return (
    <div style={{ padding: '2rem' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1
          style={{
            fontFamily: "'Playfair Display',serif",
            fontSize: '1.8rem',
            fontWeight: 700,
            color: '#14223b',
            marginBottom: '0.3rem',
          }}
        >
          Dashboard
        </h1>
        <p style={{ color: '#475569', fontSize: '0.875rem' }}>
          Selamat datang di panel administrasi WarBus
        </p>
      </div>

      {/* Stat Cards */}
      {loading ? (
        <div style={{ color: '#475569', textAlign: 'center', padding: '3rem' }}>
          ⏳ Memuat statistik...
        </div>
      ) : error ? (
        <div role='alert' style={{ color: '#b91c1c' }}>
          {error}
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4,1fr)',
              gap: '1rem',
              marginBottom: '2rem',
            }}
          >
            {statCards.map((c) => (
              <div
                key={c.label}
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  boxShadow: '0 4px 16px rgba(30,64,175,0.04)',
                  borderRadius: 16,
                  padding: '1.2rem 1.4rem',
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    background: c.bg,
                    borderRadius: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.3rem',
                    marginBottom: '0.8rem',
                  }}
                >
                  {c.icon}
                </div>
                <div
                  style={{
                    fontSize: '1.6rem',
                    fontWeight: 800,
                    color: c.color,
                    letterSpacing: '-0.02em',
                    marginBottom: '0.2rem',
                  }}
                >
                  {c.value}
                </div>
                <div
                  style={{
                    fontSize: '0.78rem',
                    color: '#475569',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                  }}
                >
                  {c.label}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '1.5rem' }}>
            {/* Booking terbaru */}
            <div
              style={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: 16,
                padding: '1.5rem',
              }}
            >
              <div
                style={{
                  fontWeight: 700,
                  fontSize: '1rem',
                  marginBottom: '1.2rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                🎫 Booking Terbaru
                <a
                  href='/admin/bookings'
                  style={{ color: '#2563eb', fontSize: '0.8rem', textDecoration: 'none' }}
                >
                  Lihat semua →
                </a>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {stats?.latestBookings.map((b, i) => {
                  const st = STATUS_STYLE[b.payment_status] ?? STATUS_STYLE.pending;
                  return (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.8rem',
                        background: 'rgba(15,23,42,0.03)',
                        borderRadius: 10,
                        padding: '0.7rem 0.9rem',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#2563eb' }}>
                          {b.booking_code}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>
                          {b.contact_name} · {b.from_city} → {b.to_city}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: 1 }}>
                          {fmtDate(b.booked_at)}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        {b.total_price !== undefined && (
                          <div style={{ fontWeight: 700, color: '#15803d', fontSize: '0.875rem' }}>
                            {fmt(b.total_price)}
                          </div>
                        )}
                        <span
                          style={{
                            background: st.bg,
                            color: st.color,
                            borderRadius: 100,
                            padding: '0.15rem 0.55rem',
                            fontSize: '0.65rem',
                            fontWeight: 700,
                          }}
                        >
                          {st.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Rute populer */}
            <div
              style={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: 16,
                padding: '1.5rem',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '1.2rem' }}>
                🗺️ Rute Terpopuler
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                {stats?.topRoutes.map((r, i) => {
                  const maxTotal = stats.topRoutes[0]?.total ?? 1;
                  const pct = Math.round((r.total / maxTotal) * 100);
                  return (
                    <div key={i}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.82rem',
                          marginBottom: '0.3rem',
                        }}
                      >
                        <span style={{ fontWeight: 600 }}>
                          {r.from_city} → {r.to_city}
                        </span>
                        <span style={{ color: '#2563eb', fontWeight: 700 }}>{r.total}×</span>
                      </div>
                      <div
                        style={{
                          height: 6,
                          background: 'rgba(15,23,42,0.08)',
                          borderRadius: 10,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${pct}%`,
                            background: 'linear-gradient(90deg,#2563eb,#1d4ed8)',
                            borderRadius: 10,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
                {!stats?.topRoutes.length && (
                  <div style={{ color: '#475569', fontSize: '0.85rem' }}>Belum ada data</div>
                )}
              </div>

              {/* Quick actions */}
              <div
                style={{
                  marginTop: '1.5rem',
                  paddingTop: '1.2rem',
                  borderTop: '1px solid rgba(15,23,42,0.07)',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.85rem', marginBottom: '0.8rem' }}>
                  ⚡ Aksi Cepat
                </div>
                {[
                  {
                    label: '➕ Tambah Jadwal',
                    href: '/admin/schedules?add=1',
                    permission: 'schedules.manage' as const,
                  },
                  {
                    label: '🎫 Cek Booking',
                    href: '/admin/bookings',
                    permission: 'bookings.view' as const,
                  },
                  {
                    label: '👥 Kelola User',
                    href: '/admin/users',
                    permission: 'users.manage' as const,
                  },
                ]
                  .filter((a) => access?.permissions.includes(a.permission))
                  .map((a) => (
                    <a
                      key={a.href}
                      href={a.href}
                      style={{
                        display: 'block',
                        padding: '0.5rem 0.7rem',
                        background: 'rgba(15,23,42,0.04)',
                        border: '1px solid rgba(15,23,42,0.07)',
                        borderRadius: 8,
                        marginBottom: '0.4rem',
                        textDecoration: 'none',
                        color: '#475569',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        transition: 'all 0.15s',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = '#14223b';
                        e.currentTarget.style.background = 'rgba(15,23,42,0.08)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = '#475569';
                        e.currentTarget.style.background = 'rgba(15,23,42,0.04)';
                      }}
                    >
                      {a.label}
                    </a>
                  ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
