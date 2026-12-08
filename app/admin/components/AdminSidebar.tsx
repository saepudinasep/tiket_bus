'use client';
import { usePathname, useRouter } from 'next/navigation';
import type { AdminAccess } from '@/lib/admin-access';
import type { Permission } from '@/lib/permissions';
import { useNotifications } from '@/app/components/ui/Notifications';
import { useState } from 'react';

interface Props {
  user: AdminAccess;
}

const MENU: { icon: string; label: string; href: string; permission: Permission }[] = [
  { icon: '📊', label: 'Dashboard', href: '/admin', permission: 'dashboard.view' },
  { icon: '🗓️', label: 'Jadwal Bus', href: '/admin/schedules', permission: 'schedules.view' },
  { icon: '🎫', label: 'Data Booking', href: '/admin/bookings', permission: 'bookings.view' },
  { icon: '🚌', label: 'Armada Bus', href: '/admin/buses', permission: 'buses.manage' },
  { icon: '🗺️', label: 'Rute', href: '/admin/routes-manage', permission: 'routes.manage' },
  { icon: '🏷️', label: 'Kode Promo', href: '/admin/promos', permission: 'promos.manage' },
  { icon: '👥', label: 'Kelola User', href: '/admin/users', permission: 'users.manage' },
  { icon: '🔐', label: 'Hak Akses', href: '/admin/permissions', permission: 'permissions.manage' },
];

const ROLE_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  superadmin: { label: 'Super Admin', color: '#2563eb', bg: 'rgba(37,99,235,0.15)' },
  admin: { label: 'Admin', color: '#0369a1', bg: 'rgba(56,189,248,0.15)' },
  petugas: { label: 'Petugas', color: '#15803d', bg: 'rgba(34,197,94,0.15)' },
};

export default function AdminSidebar({ user }: Props) {
  const { confirm, notify } = useNotifications();
  const [loggingOut, setLoggingOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const logout = async () => {
    if (
      loggingOut ||
      !(await confirm('Anda yakin ingin keluar dari panel admin?', {
        title: 'Logout',
        confirmLabel: 'Ya, logout',
      }))
    )
      return;
    setLoggingOut(true);
    try {
      const response = await fetch('/api/admin/logout', { method: 'POST' });
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.message || 'Gagal logout. Coba lagi.');
      notify('Anda berhasil logout.', 'success');
      router.replace('/admin/login');
      router.refresh();
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Gagal logout. Coba lagi.', 'error');
    } finally {
      setLoggingOut(false);
    }
  };

  const roleInfo = user ? (ROLE_LABELS[user.role] ?? ROLE_LABELS.petugas) : null;

  return (
    <aside
      className='admin-sidebar'
      style={{
        width: 240,
        background: 'var(--sidebar)',
        borderRight: '1px solid var(--sidebar-border)',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'sticky',
        top: 0,
        flexShrink: 0,
      }}
    >
      {/* Logo */}
      <div style={{ padding: '1.5rem 1.2rem', borderBottom: '1px solid rgba(15,23,42,0.07)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
          <div
            style={{
              width: 36,
              height: 36,
              background: '#2563eb',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.1rem',
              flexShrink: 0,
            }}
          >
            🚌
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1rem', color: '#14223b' }}>WarBus</div>
            <div
              style={{
                fontSize: '0.65rem',
                color: '#475569',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
              }}
            >
              Admin Panel
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '1rem 0.7rem', overflow: 'auto' }}>
        {MENU.filter((m) => user.permissions.includes(m.permission)).map((item) => {
          const isActive =
            pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
          return (
            <a
              key={item.href}
              href={item.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.7rem',
                padding: '0.65rem 0.9rem',
                borderRadius: 10,
                marginBottom: '0.2rem',
                textDecoration: 'none',
                transition: 'all 0.15s',
                background: isActive ? 'rgba(37,99,235,0.15)' : 'transparent',
                border: `1px solid ${isActive ? 'rgba(37,99,235,0.25)' : 'transparent'}`,
                color: isActive ? '#2563eb' : '#475569',
                fontSize: '0.875rem',
                fontWeight: isActive ? 700 : 500,
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'rgba(15,23,42,0.05)';
                  e.currentTarget.style.color = '#14223b';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = '#475569';
                }
              }}
            >
              <span style={{ fontSize: '1rem', flexShrink: 0 }}>{item.icon}</span>
              {item.label}
            </a>
          );
        })}
      </nav>

      {/* User info + logout */}
      <div style={{ padding: '1rem 0.7rem', borderTop: '1px solid rgba(15,23,42,0.07)' }}>
        {user && (
          <div
            style={{
              background: 'rgba(15,23,42,0.04)',
              border: '1px solid rgba(15,23,42,0.07)',
              borderRadius: 12,
              padding: '0.8rem 0.9rem',
              marginBottom: '0.7rem',
            }}
          >
            <div
              style={{
                fontWeight: 700,
                fontSize: '0.875rem',
                color: '#14223b',
                marginBottom: '0.25rem',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {user.name}
            </div>
            <div
              style={{
                fontSize: '0.72rem',
                color: '#475569',
                marginBottom: '0.4rem',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {user.email}
            </div>
            {roleInfo && (
              <span
                style={{
                  background: roleInfo.bg,
                  color: roleInfo.color,
                  border: `1px solid ${roleInfo.color}40`,
                  borderRadius: 100,
                  padding: '0.15rem 0.6rem',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                }}
              >
                {roleInfo.label}
              </span>
            )}
          </div>
        )}
        <button
          onClick={logout}
          disabled={loggingOut}
          style={{
            width: '100%',
            padding: '0.6rem',
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: 10,
            color: '#b91c1c',
            fontFamily: 'inherit',
            fontSize: '0.82rem',
            fontWeight: 600,
            cursor: loggingOut ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.4rem',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(239,68,68,0.2)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(239,68,68,0.1)')}
        >
          {loggingOut ? 'Memproses...' : '🚪 Logout'}
        </button>
      </div>
    </aside>
  );
}
