'use client';
import { useState } from 'react';
import { Schedule } from '@/types';
import { useNotifications } from './ui/Notifications';

interface PaxData {
  full_name: string;
  gender: string;
  nik: string;
  seat_number: number;
}
interface Props {
  schedule: Schedule & { available_seats: number };
  seats: number[];
  pax: number;
  onSubmit: (
    contact: { name: string; phone: string; email: string },
    passengers: PaxData[],
    promo: string,
    expectedDiscount?: number,
  ) => void;
  loading: boolean;
}

function fmt(n: number) {
  return 'Rp ' + n.toLocaleString('id-ID');
}

export default function PassengerForm({ schedule, seats, pax, onSubmit, loading }: Props) {
  const { notify } = useNotifications();
  const [contact, setContact] = useState({ name: '', phone: '', email: '' });
  const [promoCode, setPromo] = useState('');
  const [promoInfo, setPromoInfo] = useState<{
    discount_amount: number;
    final_price: number;
    message: string;
  } | null>(null);
  const [promoError, setPromoErr] = useState('');
  const [promoLoad, setPromoLoad] = useState(false);
  const [passengers, setPassengers] = useState<Omit<PaxData, 'seat_number'>[]>(
    Array.from({ length: pax }, () => ({ full_name: '', gender: '', nik: '' })),
  );

  const inputStyle: React.CSSProperties = {
    background: 'rgba(15,23,42,0.07)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    padding: '0.7rem 1rem',
    color: 'var(--text)',
    fontFamily: 'inherit',
    fontSize: '0.9rem',
    outline: 'none',
    width: '100%',
    transition: 'border-color 0.2s',
  };
  const labelStyle: React.CSSProperties = {
    fontSize: '0.7rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    color: 'var(--muted-foreground)',
  };
  const optionStyle: React.CSSProperties = { background: 'var(--navy2)', color: 'var(--text)' };

  const updatePax = (i: number, field: string, val: string) =>
    setPassengers((prev) => prev.map((p, idx) => (idx === i ? { ...p, [field]: val } : p)));

  const applyPromo = async () => {
    if (!promoCode || promoInfo) return;
    setPromoLoad(true);
    setPromoErr('');
    setPromoInfo(null);
    const base = schedule.price * pax;
    const res = await fetch('/api/promo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: promoCode, total_price: base }),
    });
    const json = await res.json();
    setPromoLoad(false);
    if (json.success) setPromoInfo({ ...json.data, message: json.message });
    else setPromoErr(json.message);
  };

  const handleSubmit = () => {
    if (!contact.name || !contact.phone || !contact.email) {
      notify('Lengkapi semua data kontak!', 'error');
      return;
    }
    for (const p of passengers) {
      if (!p.full_name || !p.gender || !p.nik) {
        notify('Lengkapi semua data penumpang!', 'error');
        return;
      }
      if (p.nik.length < 16) {
        notify('NIK harus 16 digit!', 'error');
        return;
      }
    }
    onSubmit(
      contact,
      passengers.map((p, i) => ({ ...p, seat_number: seats[i] })),
      promoInfo ? promoCode : '',
      promoInfo?.discount_amount,
    );
  };

  const finalTotal = promoInfo ? promoInfo.final_price : schedule.price * pax;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 300px',
        gap: '1.5rem',
        alignItems: 'start',
      }}
    >
      <div>
        {/* Kontak */}
        <div
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 20,
            padding: '1.5rem',
            marginBottom: '1rem',
          }}
        >
          <div
            style={{
              fontWeight: 700,
              marginBottom: '1rem',
              paddingBottom: '0.8rem',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
            }}
          >
            📞 Data Kontak Pemesan
          </div>
          <div
            style={{
              background: 'rgba(37,99,235,0.08)',
              border: '1px solid rgba(37,99,235,0.2)',
              borderRadius: 12,
              padding: '0.8rem 1rem',
              fontSize: '0.78rem',
              color: 'var(--orange2)',
              marginBottom: '1.2rem',
            }}
          >
            ℹ️ Simpan kode booking yang ditampilkan setelah pemesanan untuk memeriksa status
            pembayaran dan tiket.
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
            {(
              [
                ['Nama Lengkap', 'name', 'text', 'Nama pemesan'],
                ['No. HP / WA', 'phone', 'tel', '08xx'],
                ['Email', 'email', 'email', 'email@contoh.com'],
              ] as [string, string, string, string][]
            ).map(([lbl, key, type, ph]) => (
              <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={labelStyle}>{lbl}</label>
                <input
                  type={type}
                  placeholder={ph}
                  value={contact[key as keyof typeof contact]}
                  onChange={(e) => setContact((c) => ({ ...c, [key]: e.target.value }))}
                  style={inputStyle}
                  onFocus={(e) => (e.target.style.borderColor = 'rgba(37,99,235,0.5)')}
                  onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Penumpang */}
        {passengers.map((p, i) => (
          <div
            key={i}
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 20,
              padding: '1.5rem',
              marginBottom: '1rem',
            }}
          >
            <div
              style={{
                fontWeight: 700,
                marginBottom: '1rem',
                paddingBottom: '0.8rem',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.7rem',
              }}
            >
              <div
                style={{
                  width: 26,
                  height: 26,
                  background: 'var(--orange)',
                  borderRadius: 7,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: '#fff',
                }}
              >
                {i + 1}
              </div>
              Penumpang {i + 1} — <span style={{ color: 'var(--orange)' }}>Kursi {seats[i]}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem' }}>
              {(
                [
                  ['Nama Lengkap', 'full_name', 'text', 'Sesuai KTP'],
                  ['Jenis Kelamin', 'gender', 'select', ''],
                  ['No. KTP / NIK', 'nik', 'text', '16 digit'],
                ] as [string, string, string, string][]
              ).map(([lbl, field, type]) => (
                <div
                  key={field}
                  style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}
                >
                  <label
                    htmlFor={type === 'select' ? `passenger-gender-${i}` : undefined}
                    style={labelStyle}
                  >
                    {lbl}
                  </label>
                  {type === 'select' ? (
                    <select
                      id={`passenger-gender-${i}`}
                      style={{ ...inputStyle, colorScheme: 'light' }}
                      value={p.gender}
                      onChange={(e) => updatePax(i, 'gender', e.target.value)}
                      onFocus={(ev) => (ev.target.style.borderColor = 'rgba(37,99,235,0.5)')}
                      onBlur={(ev) => (ev.target.style.borderColor = 'var(--border)')}
                    >
                      <option value='' style={optionStyle}>
                        Pilih
                      </option>
                      <option style={optionStyle}>Laki-laki</option>
                      <option style={optionStyle}>Perempuan</option>
                    </select>
                  ) : (
                    <input
                      type={type}
                      placeholder={field === 'nik' ? '16 digit NIK' : 'Sesuai KTP'}
                      maxLength={field === 'nik' ? 16 : undefined}
                      value={p[field as 'full_name' | 'nik']}
                      onChange={(e) => updatePax(i, field, e.target.value)}
                      style={inputStyle}
                      onFocus={(ev) => (ev.target.style.borderColor = 'rgba(37,99,235,0.5)')}
                      onBlur={(ev) => (ev.target.style.borderColor = 'var(--border)')}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Summary */}
      <div
        style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 20,
          padding: '1.5rem',
          position: 'sticky',
          top: 80,
        }}
      >
        <div style={{ fontWeight: 800, marginBottom: '1.2rem' }}>📋 Ringkasan</div>
        {(
          [
            ['Bus', `${schedule.operator_name} (${schedule.bus_class})`],
            ['Rute', `${schedule.from_city} → ${schedule.to_city}`],
            ['Tanggal', schedule.depart_date],
            ['Jam', `${schedule.departure_time} – ${schedule.arrival_time}`],
            ['Kursi', `Kursi ${seats.join(', ')}`],
            ['Penumpang', `${pax} orang`],
            ['Subtotal', fmt(schedule.price * pax)],
          ] as [string, string][]
        ).map(([k, v]) => (
          <div
            key={k}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '0.7rem',
              fontSize: '0.85rem',
            }}
          >
            <span style={{ color: 'var(--muted-foreground)' }}>{k}</span>
            <span style={{ fontWeight: 600, textAlign: 'right', maxWidth: '55%' }}>{v}</span>
          </div>
        ))}

        {/* Promo */}
        <div
          style={{
            borderTop: '1px dashed var(--border)',
            marginTop: '0.8rem',
            paddingTop: '0.8rem',
          }}
        >
          <label style={{ ...labelStyle, display: 'block', marginBottom: '0.4rem' }}>
            Kode Promo
          </label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              value={promoCode}
              onChange={(e) => setPromo(e.target.value)}
              placeholder='Masukkan kode'
              disabled={!!promoInfo}
              style={{ ...inputStyle, flex: 1, fontSize: '0.85rem', padding: '0.55rem 0.8rem' }}
              onFocus={(e) => (e.target.style.borderColor = 'rgba(37,99,235,0.5)')}
              onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
            />
            <button
              type='button'
              onClick={
                promoInfo
                  ? () => {
                      setPromoInfo(null);
                      setPromo('');
                      setPromoErr('');
                    }
                  : applyPromo
              }
              disabled={promoLoad || loading}
              style={{
                background: 'var(--orange-soft)',
                border: '1px solid rgba(37,99,235,0.3)',
                borderRadius: 10,
                padding: '0 0.8rem',
                color: 'var(--orange)',
                fontWeight: 700,
                cursor: 'pointer',
                fontSize: '0.8rem',
                whiteSpace: 'nowrap',
              }}
            >
              {promoLoad ? '...' : promoInfo ? 'Hapus' : 'Pakai'}
            </button>
          </div>
          {promoInfo && (
            <div style={{ marginTop: '0.4rem', fontSize: '0.75rem', color: 'var(--green)' }}>
              ✅ Hemat {fmt(promoInfo.discount_amount)}
            </div>
          )}
          {promoError && (
            <div style={{ marginTop: '0.4rem', fontSize: '0.75rem', color: '#b91c1c' }}>
              ❌ {promoError}
            </div>
          )}
        </div>

        <div style={{ borderTop: '1px dashed var(--border)', margin: '1rem 0' }} />
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontWeight: 800,
            fontSize: '1.05rem',
          }}
        >
          <span>Total Bayar</span>
          <span style={{ color: 'var(--orange)', fontSize: '1.3rem' }}>{fmt(finalTotal)}</span>
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          style={{
            width: '100%',
            marginTop: '1rem',
            padding: '0.9rem',
            background: 'linear-gradient(135deg,var(--orange),#1d4ed8)',
            border: 'none',
            borderRadius: 14,
            color: '#fff',
            fontFamily: 'inherit',
            fontSize: '0.95rem',
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
        >
          {loading ? '⏳ Memproses...' : '🎫 Buat Pemesanan →'}
        </button>

        <div
          style={{
            marginTop: '0.7rem',
            textAlign: 'center',
            fontSize: '0.72rem',
            color: 'var(--muted2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.4rem',
          }}
        >
          Pembayaran dilakukan kepada petugas dalam 24 jam setelah pemesanan.
        </div>
      </div>

      <style>{`@media(max-width:768px){
        div[style*="grid-template-columns: 1fr 300px"]{grid-template-columns:1fr!important}
        div[style*="grid-template-columns: 1fr 1fr 1fr"]{grid-template-columns:1fr!important}
        div[style*="grid-template-columns: 2fr 1fr 1fr"]{grid-template-columns:1fr!important}
      }`}</style>
    </div>
  );
}
