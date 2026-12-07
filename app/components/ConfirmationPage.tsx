'use client';
import { useRef } from 'react';
import { useNotifications } from './ui/Notifications';
import { printTicket } from './ui/printTicket';
import { Schedule } from '@/types';

type ScheduleInfo = Schedule;

interface Passenger {
  full_name: string;
  gender: string;
  nik: string;
  seat_number: number;
}

interface Props {
  bookingCode: string;
  data: {
    schedule: ScheduleInfo;
    passengers: Passenger[];
    total_price: number;
    discount_amount: number;
    expires_at: string;
  };
  onReset: () => void;
}

function fmt(n: number) {
  return 'Rp ' + n.toLocaleString('id-ID');
}

export default function ConfirmationPage({ bookingCode, data, onReset }: Props) {
  const ticketRef = useRef<HTMLDivElement>(null);
  const { notify } = useNotifications();
  const s = data.schedule;
  const ps = data.passengers;
  const total = Number(data.total_price);
  const discount = Number(data.discount_amount);
  const deadline = new Date(data.expires_at).toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  return (
    <div ref={ticketRef} className='ticket-print' style={{ animation: 'fadeUp 0.4s ease' }}>
      {/* Header sukses */}
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <div
          style={{
            width: 72,
            height: 72,
            background: 'rgba(34,197,94,0.15)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2rem',
            margin: '0 auto 1rem',
          }}
        >
          ✅
        </div>
        <h2
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: '1.8rem',
            fontWeight: 700,
            color: 'var(--text)',
            marginBottom: '0.3rem',
          }}
        >
          Pemesanan Berhasil!
        </h2>
        <p style={{ color: 'var(--muted-foreground)', fontSize: '0.9rem' }}>
          Dipesan:{' '}
          {new Date(new Date(data.expires_at).getTime() - 24 * 60 * 60 * 1000).toLocaleString(
            'id-ID',
            { dateStyle: 'long', timeStyle: 'short' },
          )}
        </p>
        <div
          style={{
            marginTop: '0.8rem',
            display: 'inline-block',
            background: 'rgba(245,158,11,0.12)',
            border: '1px solid rgba(245,158,11,0.25)',
            borderRadius: 8,
            padding: '0.35rem 0.9rem',
            fontSize: '0.8rem',
            color: '#a16207',
            fontWeight: 600,
          }}
        >
          ⏳ Menunggu pembayaran kepada petugas
        </div>
      </div>

      {/* Tiket dan batas pembayaran */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 260px',
          gap: '1.5rem',
          alignItems: 'start',
          marginBottom: '1.5rem',
        }}
      >
        {/* Tiket utama */}
        <div
          className='ticket-print-card'
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 20,
            padding: '1.5rem',
          }}
        >
          {/* Kode booking */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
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
                  letterSpacing: '0.1em',
                  marginBottom: '0.3rem',
                }}
              >
                Kode Pemesanan
              </div>
              <div
                style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: '1.6rem',
                  fontWeight: 700,
                  color: 'var(--orange)',
                  letterSpacing: '0.1em',
                }}
              >
                {bookingCode}
              </div>
            </div>
            <div
              style={{
                background: 'rgba(245,158,11,0.12)',
                border: '1px solid rgba(245,158,11,0.25)',
                borderRadius: 8,
                padding: '0.35rem 0.8rem',
                fontSize: '0.8rem',
                color: '#a16207',
                fontWeight: 700,
              }}
            >
              ⏳ Menunggu
            </div>
          </div>

          {/* Info bus */}
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', marginBottom: '1.2rem' }}
          >
            <div style={{ fontSize: '1.5rem' }}>{s.operator_icon || '🚌'}</div>
            <div>
              <div style={{ fontWeight: 700 }}>{s.operator_name}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--muted-foreground)' }}>
                {s.bus_class}
              </div>
            </div>
            <div
              style={{
                marginLeft: 'auto',
                fontSize: '0.82rem',
                color: 'var(--muted-foreground)',
                fontWeight: 600,
              }}
            >
              {s.depart_date}
            </div>
          </div>

          {/* Rute & waktu */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              marginBottom: '1.2rem',
              padding: '1rem',
              background: 'var(--navy2)',
              borderRadius: 14,
            }}
          >
            <div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                {s.departure_time}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
                {s.from_city}
              </div>
            </div>
            <div style={{ flex: 1, textAlign: 'center' }}>
              <div
                style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)', marginBottom: 4 }}
              >
                {s.duration_text}
              </div>
              <div style={{ fontSize: '1.1rem' }}>——🚌——</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                {s.arrival_time}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
                {s.to_city}
              </div>
            </div>
          </div>

          {/* Detail grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '1rem',
              paddingTop: '1rem',
              borderTop: '1px dashed var(--border)',
            }}
          >
            {(
              [
                ['Kursi', ps.map((p) => p.seat_number).join(', ')],
                ['Penumpang', `${ps.length} orang`],
                ['Total Bayar', fmt(total)],
              ] as [string, string][]
            ).map(([lbl, val]) => (
              <div key={lbl}>
                <div
                  style={{
                    fontSize: '0.65rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: 'var(--muted-foreground)',
                    marginBottom: 4,
                    fontWeight: 700,
                  }}
                >
                  {lbl}
                </div>
                <div
                  style={{
                    fontSize: '0.92rem',
                    fontWeight: 700,
                    color: lbl === 'Total Bayar' ? 'var(--orange)' : 'var(--text)',
                  }}
                >
                  {val}
                </div>
              </div>
            ))}
          </div>

          {discount > 0 && (
            <div
              style={{
                marginTop: '0.8rem',
                paddingTop: '0.8rem',
                borderTop: '1px dashed var(--border)',
                fontSize: '0.8rem',
                color: 'var(--green)',
              }}
            >
              🎉 Hemat {fmt(discount)} dari kode promo!
            </div>
          )}
        </div>

        <div
          className='ticket-print-card'
          style={{
            background: 'var(--navy2)',
            border: '1px solid var(--border)',
            borderRadius: 20,
            padding: '1.5rem',
            color: 'var(--muted-foreground)',
            fontSize: '0.85rem',
            lineHeight: 1.6,
          }}
        >
          <strong style={{ color: 'var(--text)' }}>Batas pembayaran</strong>
          <div style={{ color: 'var(--orange)', fontWeight: 700, margin: '0.5rem 0' }}>
            {deadline}
          </div>
          Bayar kepada petugas atau admin sebelum batas waktu. Jika belum dibayar setelah 24 jam,
          booking hangus dan kursi tersedia kembali. Simpan kode booking dan tunjukkan kepada
          petugas saat keberangkatan.
        </div>
      </div>

      {/* Daftar Penumpang */}
      <div
        className='ticket-print-card'
        style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 20,
          padding: '1.5rem',
          marginBottom: '1.5rem',
        }}
      >
        <div
          style={{
            fontWeight: 700,
            fontSize: '0.9rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          👤 Data Penumpang
          <span
            style={{
              background: 'var(--orange-soft)',
              color: 'var(--orange)',
              border: '1px solid rgba(37,99,235,0.25)',
              borderRadius: 100,
              padding: '0.15rem 0.6rem',
              fontSize: '0.72rem',
              fontWeight: 700,
            }}
          >
            {ps.length} orang
          </span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {ps.map((p, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.8rem',
                background: 'var(--navy2)',
                borderRadius: 12,
                padding: '0.8rem 1rem',
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  background: 'var(--orange-soft)',
                  border: '1px solid rgba(37,99,235,0.3)',
                  borderRadius: 9,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  color: 'var(--orange)',
                  flexShrink: 0,
                }}
              >
                {p.seat_number}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{p.full_name}</div>
                <div
                  style={{ fontSize: '0.74rem', color: 'var(--muted-foreground)', marginTop: 2 }}
                >
                  {p.gender} · NIK: {p.nik}
                </div>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#a16207', fontWeight: 700 }}>
                ⏳ Menunggu
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Aksi */}
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        <button
          onClick={() => {
            if (!printTicket(ticketRef.current))
              notify('Tiket belum siap dicetak. Coba lagi.', 'error');
          }}
          style={{
            padding: '0.75rem 2rem',
            background: 'var(--orange)',
            border: 'none',
            borderRadius: 12,
            color: '#fff',
            fontFamily: 'inherit',
            fontSize: '0.9rem',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--orange2)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--orange)')}
        >
          🖨️ Cetak / Simpan PDF
        </button>
        <button
          onClick={onReset}
          style={{
            padding: '0.75rem 2rem',
            background: 'rgba(15,23,42,0.07)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            color: 'var(--text)',
            fontFamily: 'inherit',
            fontSize: '0.9rem',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(15,23,42,0.12)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(15,23,42,0.07)')}
        >
          ← Pesan Tiket Lagi
        </button>
      </div>
      {/* <p className="ticket-print-help" style={{ color: "var(--muted-foreground)", fontSize: "0.8rem", textAlign: "center", marginTop: "0.8rem" }}>Untuk menyimpan PDF, pilih &quot;Save as PDF&quot; atau &quot;Simpan sebagai PDF&quot; pada tujuan cetak.</p> */}

      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
        @media(max-width:680px) {
          div[style*="grid-template-columns: 1fr 260px"] { grid-template-columns: 1fr !important; }
          div[style*="grid-template-columns: repeat(3"] { grid-template-columns: 1fr 1fr !important; }
        }
      `}</style>
    </div>
  );
}
