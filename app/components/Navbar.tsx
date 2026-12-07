'use client';
import { useState, useEffect } from 'react';

interface NavbarProps {
  activePage: 'booking' | 'check';
  onNavigate: (page: 'booking' | 'check') => void;
}

export default function Navbar({ activePage, onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  const navItems: { label: string; page: 'booking' | 'check' }[] = [
    { label: 'Pesan Tiket', page: 'booking' },
    { label: 'Cek Booking', page: 'check' },
  ];

  return (
    <nav
      className='customer-nav'
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: scrolled ? 'rgba(255,255,255,0.98)' : 'rgba(255,255,255,0.88)',
        borderBottom: '1px solid var(--border)',
        backdropFilter: 'blur(20px)',
        padding: '0 2rem',
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        transition: 'background 0.3s',
      }}
    >
      {/* Logo */}
      <button
        onClick={() => {
          onNavigate('booking');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontWeight: 800,
          fontSize: '1.2rem',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--text)',
          padding: 0,
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            background: 'var(--orange)',
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.1rem',
          }}
        >
          🚌
        </div>
        War<span style={{ color: 'var(--orange)' }}>Bus</span>
      </button>

      {/* Nav links */}
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        {navItems.map(({ label, page }) => {
          const isActive = activePage === page;
          return (
            <button
              key={page}
              onClick={() => {
                onNavigate(page);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              style={{
                background: isActive ? 'var(--orange-soft)' : 'none',
                border: isActive ? '1px solid rgba(37,99,235,0.3)' : '1px solid transparent',
                borderRadius: 10,
                color: isActive ? 'var(--orange)' : 'var(--muted-foreground)',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: isActive ? 700 : 500,
                fontFamily: 'inherit',
                padding: '0.45rem 1rem',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.color = 'var(--text)';
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.color = 'var(--muted-foreground)';
              }}
            >
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
