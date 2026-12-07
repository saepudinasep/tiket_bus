'use client';
import { useRef, useState } from 'react';
import { useNotifications } from './ui/Notifications';
import { printTicket } from './ui/printTicket';

interface Passenger {
  full_name: string;
  gender: string;
  nik: string;
  seat_number: number;
}

interface BookingDetail {
  booking_code: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  total_price: number;
  discount_amount: number;
  payment_status: string;
  expires_at: string;
  promo_code: string | null;
  booked_at: string;
  operator_name: string;
  operator_icon: string;
  bus_class: string;
  from_city: string;
  to_city: string;
  departure_time: string;
  arrival_time: string;
  duration_text: string;
  depart_date: string;
  passengers: Passenger[];
}

function fmt(n: number) {
  return 'Rp ' + Number(n).toLocaleString('id-ID');
}

const STATUS_MAP: Record<string, { label: string; color: string; bg: string; border: string }> = {
  paid: {
    label: '✓ Aktif & Dibayar',
    color: '#15803d',
    bg: 'rgba(34,197,94,0.12)',
    border: 'rgba(34,197,94,0.3)',
  },
  pending: {
    label: '⏳ Menunggu',
    color: '#a16207',
    bg: 'rgba(245,158,11,0.12)',
    border: 'rgba(245,158,11,0.3)',
  },
  cancelled: {
    label: '✕ Dibatalkan',
    color: '#b91c1c',
    bg: 'rgba(239,68,68,0.12)',
    border: 'rgba(239,68,68,0.3)',
  },
  refunded: {
    label: '↩ Direfund',
    color: '#475569',
    bg: 'rgba(148,163,184,0.12)',
    border: 'rgba(148,163,184,0.3)',
  },
  expired: {
    label: '⌛ Kedaluwarsa',
    color: '#475569',
    bg: 'rgba(100,116,139,0.12)',
    border: 'rgba(100,116,139,0.3)',
  },
};

export default function CheckBooking({ initialCode = '' }: { initialCode?: string }) {
  const { confirm, notify } = useNotifications();
  const ticketRef = useRef<HTMLDivElement>(null);
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BookingDetail | null>(null);
  const [error, setError] = useState('');

  const handleSearch = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      setError('Masukkan kode booking terlebih dahulu');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch(`/api/bookings/${trimmed}`);
      const json = await res.json();
      if (json.success) {
        setResult(json.data);
      } else {
        setError(json.message || 'Kode booking tidak ditemukan');
      }
    } catch {
      setError('Status booking belum dapat diperiksa sepenuhnya. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!result) return;
    if (
      !(await confirm(
        'Yakin ingin membatalkan pemesanan ini? Tindakan ini tidak bisa dibatalkan.',
        { title: 'Batalkan pemesanan', confirmLabel: 'Ya, batalkan' },
      ))
    )
      return;
    try {
      const res = await fetch(`/api/bookings/${result.booking_code}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      const json = await res.json();
      if (!res.ok || !json.success)
        throw new Error(json.message || 'Gagal membatalkan. Coba lagi.');
      setResult({ ...result, payment_status: 'cancelled' });
      notify('Pemesanan berhasil dibatalkan.', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Gagal membatalkan. Coba lagi.', 'error');
    }
  };

  const copyCode = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.booking_code);
      notify('Kode booking berhasil disalin.', 'success');
    } catch {
      notify('Gagal menyalin kode booking. Silakan salin secara manual.', 'error');
    }
  };

  const inputStyle: React.CSSProperties = {
    background: 'rgba(15,23,42,0.07)',
    border: '1px solid var(--border)',
    borderRadius: 14,
    padding: '0.85rem 1.2rem',
    color: 'var(--text)',
    fontFamily: 'inherit',
    fontSize: '1rem',
    fontWeight: 600,
    outline: 'none',
    width: '100%',
    letterSpacing: '0.05em',
    transition: 'border-color 0.2s',
  };

  const status = result ? (STATUS_MAP[result.payment_status] ?? STATUS_MAP.pending) : null;
  const isActive = result?.payment_status === 'paid';

  return (
    <div style={{ maxWidth: 780, margin: '0 auto' }}>
      {/* Hero */}
      <div style={{ textAlign: 'center', padding: '2.5rem 0 2rem' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '0.8rem' }}>🔍</div>
        <h1
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 'clamp(1.8rem,4vw,2.4rem)',
            fontWeight: 700,
            background: 'linear-gradient(135deg,#14223b,var(--orange2))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            marginBottom: '0.5rem',
          }}
        >
          Cek Status Booking
        </h1>
        <p style={{ color: 'var(--muted-foreground)', fontSize: '0.9rem' }}>
          Masukkan kode booking untuk melihat detail dan status tiket
        </p>
      </div>

      {/* Search */}
      <div
        style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 20,
          padding: '1.8rem',
          marginBottom: '1.5rem',
        }}
      >
        <label
          style={{
            fontSize: '0.72rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            color: 'var(--muted-foreground)',
            display: 'block',
            marginBottom: '0.6rem',
          }}
        >
          Kode Booking
        </label>
        <div style={{ display: 'flex', gap: '0.8rem' }}>
          <input
            type='text'
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder='Contoh: BG-XXXXXXXX'
            style={inputStyle}
            onFocus={(e) => (e.target.style.borderColor = 'rgba(37,99,235,0.5)')}
            onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
          />
          <button
            onClick={handleSearch}
            disabled={loading}
            style={{
              background: 'var(--orange)',
              border: 'none',
              borderRadius: 14,
              padding: '0 1.8rem',
              color: '#fff',
              fontFamily: 'inherit',
              fontSize: '0.95rem',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              whiteSpace: 'nowrap',
              transition: 'all 0.2s',
              flexShrink: 0,
            }}
            onMouseEnter={(e) => {
              if (!loading) e.currentTarget.style.background = 'var(--orange2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'var(--orange)';
            }}
          >
            {loading ? '⏳ Mencari...' : 'Cek Status'}
          </button>
        </div>

        {error && (
          <div
            style={{
              marginTop: '1rem',
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 12,
              padding: '0.8rem 1rem',
              fontSize: '0.85rem',
              color: '#b91c1c',
            }}
          >
            ❌ {error}
          </div>
        )}

        <div
          style={{
            marginTop: '1.2rem',
            padding: '0.8rem 1rem',
            background: 'rgba(37,99,235,0.07)',
            border: '1px solid rgba(37,99,235,0.15)',
            borderRadius: 12,
            fontSize: '0.8rem',
            color: 'var(--muted-foreground)',
          }}
        >
          💡 Gunakan kode booking yang ditampilkan saat pemesanan. Format:{' '}
          <b style={{ color: 'var(--orange2)' }}>BG-XXXXXXXX</b>
        </div>
      </div>

      {/* Result */}
      {result && status && (
        <div ref={ticketRef} className='ticket-print' style={{ animation: 'fadeUp 0.4s ease' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            {/* Info utama */}
            <div
              className='ticket-print-card'
              style={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: 20,
                padding: '1.5rem',
              }}
            >
              {/* Header kode + status */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: '1.2rem',
                  paddingBottom: '1rem',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: '0.68rem',
                      color: 'var(--muted-foreground)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      marginBottom: '0.3rem',
                    }}
                  >
                    Kode Booking
                  </div>
                  <div
                    style={{
                      fontFamily: "'Playfair Display', serif",
                      fontSize: '1.6rem',
                      fontWeight: 700,
                      color: 'var(--orange)',
                      letterSpacing: '0.08em',
                    }}
                  >
                    {result.booking_code}
                  </div>
                  {isActive && (
                    <button
                      type='button'
                      onClick={copyCode}
                      style={{
                        marginTop: '0.4rem',
                        background: 'none',
                        border: 0,
                        color: 'var(--orange2)',
                        font: 'inherit',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Salin Kode
                    </button>
                  )}
                  <div
                    style={{
                      fontSize: '0.76rem',
                      color: 'var(--muted-foreground)',
                      marginTop: '0.3rem',
                    }}
                  >
                    {new Date(result.booked_at).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
                <div
                  style={{
                    background: status.bg,
                    border: `1px solid ${status.border}`,
                    borderRadius: 10,
                    padding: '0.4rem 0.9rem',
                    fontSize: '0.82rem',
                    color: status.color,
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {status.label}
                </div>
              </div>

              {/* Operator */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.7rem',
                  marginBottom: '1rem',
                }}
              >
                <div style={{ fontSize: '1.4rem' }}>{result.operator_icon}</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{result.operator_name}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--muted-foreground)' }}>
                    {result.bus_class}
                  </div>
                </div>
                <div
                  style={{
                    marginLeft: 'auto',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    color: 'var(--muted-foreground)',
                  }}
                >
                  {result.depart_date}
                </div>
              </div>

              {/* Rute */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  padding: '1rem',
                  background: 'var(--navy2)',
                  borderRadius: 14,
                  marginBottom: '1.2rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                    {result.departure_time}
                  </div>
                  <div
                    style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', marginTop: 2 }}
                  >
                    {result.from_city}
                  </div>
                </div>
                <div style={{ flex: 1, textAlign: 'center' }}>
                  <div
                    style={{
                      fontSize: '0.7rem',
                      color: 'var(--muted-foreground)',
                      marginBottom: 4,
                    }}
                  >
                    {result.duration_text}
                  </div>
                  <div>——🚌——</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                    {result.arrival_time}
                  </div>
                  <div
                    style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', marginTop: 2 }}
                  >
                    {result.to_city}
                  </div>
                </div>
              </div>

              {/* Penumpang */}
              <div style={{ marginBottom: '1.2rem' }}>
                <div
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    color: 'var(--muted-foreground)',
                    marginBottom: '0.6rem',
                  }}
                >
                  Data Penumpang
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {result.passengers.map((p, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.7rem',
                        background: 'var(--navy2)',
                        borderRadius: 10,
                        padding: '0.65rem 0.9rem',
                      }}
                    >
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          background: isActive ? 'rgba(37,99,235,0.12)' : 'rgba(100,116,139,0.15)',
                          border: `1px solid ${isActive ? 'rgba(37,99,235,0.3)' : 'rgba(100,116,139,0.3)'}`,
                          borderRadius: 8,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          color: isActive ? 'var(--orange)' : 'var(--muted2)',
                          flexShrink: 0,
                        }}
                      >
                        {p.seat_number}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.87rem' }}>{p.full_name}</div>
                        <div
                          style={{
                            fontSize: '0.72rem',
                            color: 'var(--muted-foreground)',
                            marginTop: 1,
                          }}
                        >
                          {p.gender} · NIK: {p.nik}
                        </div>
                      </div>
                      <div
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          color:
                            result!.payment_status === 'paid'
                              ? 'var(--green)'
                              : result!.payment_status === 'pending'
                                ? '#a16207'
                                : result!.payment_status === 'expired'
                                  ? '#475569'
                                  : '#b91c1c',
                        }}
                      >
                        {result!.payment_status === 'paid'
                          ? '✓ Aktif'
                          : result!.payment_status === 'pending'
                            ? '⏳ Menunggu'
                            : result!.payment_status === 'expired'
                              ? '⌛ Exp'
                              : '✕ Batal'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Kontak */}
              <div style={{ marginBottom: '1.2rem' }}>
                <div
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    color: 'var(--muted-foreground)',
                    marginBottom: '0.6rem',
                  }}
                >
                  Kontak Pemesan
                </div>
                <div
                  style={{
                    background: 'var(--navy2)',
                    borderRadius: 12,
                    padding: '0.9rem 1rem',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '0.8rem',
                  }}
                >
                  {(
                    [
                      ['Nama', result.contact_name],
                      ['HP', result.contact_phone],
                      ['Email', result.contact_email],
                    ] as [string, string][]
                  ).map(([lbl, val]) => (
                    <div key={lbl}>
                      <div
                        style={{
                          fontSize: '0.65rem',
                          color: 'var(--muted-foreground)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.07em',
                          marginBottom: 3,
                          fontWeight: 700,
                        }}
                      >
                        {lbl}
                      </div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{val}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total + promo */}
              <div
                style={{
                  paddingTop: '1rem',
                  borderTop: '1px dashed var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.8rem',
                }}
              >
                <div>
                  {result.promo_code && (
                    <div
                      style={{ fontSize: '0.78rem', color: 'var(--green)', marginBottom: '0.3rem' }}
                    >
                      🎟️ Promo <b>{result.promo_code}</b> — Hemat {fmt(result.discount_amount)}
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)' }}>
                      Total Bayar:
                    </span>
                    <span style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--orange)' }}>
                      {fmt(result.total_price)}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.7rem' }}>
                  <button
                    onClick={() => {
                      if (!printTicket(ticketRef.current))
                        notify('Tiket belum siap dicetak. Coba lagi.', 'error');
                    }}
                    style={{
                      padding: '0.55rem 1.2rem',
                      background: 'var(--orange)',
                      border: 'none',
                      borderRadius: 10,
                      color: '#fff',
                      fontFamily: 'inherit',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    🖨️ Cetak / Simpan PDF
                  </button>
                  {result.payment_status === 'pending' && (
                    <button
                      onClick={handleCancel}
                      style={{
                        padding: '0.55rem 1.2rem',
                        background: 'rgba(239,68,68,0.1)',
                        border: '1px solid rgba(239,68,68,0.3)',
                        borderRadius: 10,
                        color: '#b91c1c',
                        fontFamily: 'inherit',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Batalkan
                    </button>
                  )}
                </div>
              </div>
            </div>

            {result.payment_status === 'pending' && (
              <div
                className='ticket-print-card'
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 20,
                  padding: '1rem 1.5rem',
                  marginTop: '1rem',
                  color: 'var(--muted-foreground)',
                  fontSize: '0.85rem',
                }}
              >
                Bayar kepada petugas sebelum{' '}
                {new Date(result.expires_at).toLocaleString('id-ID', {
                  dateStyle: 'long',
                  timeStyle: 'short',
                })}
                .
              </div>
            )}
          </div>

          {/* <p className="ticket-print-help" style={{ color: "var(--muted-foreground)", fontSize: "0.8rem", marginBottom: "1rem" }}>Untuk menyimpan PDF, pilih &quot;Save as PDF&quot; atau &quot;Simpan sebagai PDF&quot; pada tujuan cetak.</p> */}

          {/* Info boarding */}
          {isActive && (
            <div
              style={{
                background: 'rgba(37,99,235,0.07)',
                border: '1px solid rgba(37,99,235,0.2)',
                borderRadius: 16,
                padding: '1rem 1.2rem',
                display: 'flex',
                gap: '0.8rem',
                alignItems: 'flex-start',
              }}
            >
              <span style={{ fontSize: '1.3rem', flexShrink: 0 }}>ℹ️</span>
              <div
                style={{ fontSize: '0.82rem', color: 'var(--muted-foreground)', lineHeight: 1.6 }}
              >
                <b style={{ color: 'var(--orange2)' }}>Cara Penukaran Tiket:</b> Tunjukkan kode
                booking kepada petugas di terminal keberangkatan. Datang minimal{' '}
                <b style={{ color: 'var(--text)' }}>30 menit sebelum</b> jadwal keberangkatan pukul{' '}
                <b style={{ color: 'var(--text)' }}>{result.departure_time}</b>. Bawa identitas asli
                sesuai data yang didaftarkan.
              </div>
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        @media(max-width:680px) {
          div[style*="grid-template-columns: 1fr 1fr"] { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
