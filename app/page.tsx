'use client';
import { useState, useCallback } from 'react';
import Navbar from './components/Navbar';
import StepIndicator from './components/StepIndicator';
import SearchForm from './components/SearchForm';
import BusList from './components/BusList';
import SeatPicker from './components/SeatPicker';
import PassengerForm from './components/PassengerForm';
import ConfirmationPage from './components/ConfirmationPage';
import CheckBooking from './components/CheckBooking';
import Toast from './components/ui/Toast';
import { Schedule } from '@/types';

type ConfirmData = {
  schedule: Record<string, string>;
  passengers: { full_name: string; gender: string; nik: string; seat_number: number }[];
  total_price: number;
  discount_amount: number;
};

type BusWithSeats = Schedule & { available_seats: number };
type SearchMeta = { from: string; to: string; date: string; pax: number };
type ToastData = { message: string; type: 'success' | 'error' | 'info' } | null;
type ActivePage = 'booking' | 'check';

export default function Home() {
  const [activePage, setActivePage] = useState<ActivePage>('booking');
  const [step, setStep] = useState(1);
  const [buses, setBuses] = useState<BusWithSeats[]>([]);
  const [searchMeta, setMeta] = useState<SearchMeta>({ from: '', to: '', date: '', pax: 1 });
  const [selectedBus, setBus] = useState<BusWithSeats | null>(null);
  const [selectedSeats, setSeats] = useState<number[]>([]);
  const [bookingResult, setResult] = useState<ConfirmData | null>(null);
  const [bookingCode, setCode] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [toast, setToast] = useState<ToastData>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') =>
    setToast({ message, type });

  const handleNavigate = (page: ActivePage) => {
    setActivePage(page);
    if (page === 'booking') {
      // reset ke step 1 jika sudah di step > 1
      if (step > 1) {
        setStep(1);
        setBuses([]);
        setBus(null);
        setSeats([]);
        setResult(null);
        setCode('');
      }
    }
  };

  const handleResults = useCallback((data: BusWithSeats[], meta: SearchMeta) => {
    setBuses(data);
    setMeta(meta);
    setStep(1);
    if (data.length === 0) showToast('Tidak ada bus ditemukan. Coba ubah filter.', 'info');
    else showToast(`Ditemukan ${data.length} bus tersedia!`);
  }, []);

  const handleSelectBus = (bus: BusWithSeats) => {
    setBus(bus);
    setSeats([]);
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitBooking = async (
    contact: { name: string; phone: string; email: string },
    passengers: { full_name: string; gender: string; nik: string; seat_number: number }[],
    promoCode: string,
  ) => {
    if (!selectedBus) return;
    setBookingLoading(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schedule_id: selectedBus.id,
          passengers,
          contact,
          promo_code: promoCode || null,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setCode(json.data.booking_code);
        setResult({
          ...json.data,
          schedule: selectedBus as unknown as Record<string, string>,
          passengers: passengers.map((p) => ({ ...p })),
        });
        setStep(4);
        showToast('Pemesanan berhasil! Selamat menikmati perjalanan 🚌');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        showToast(json.message || 'Gagal membuat pemesanan', 'error');
      }
    } catch {
      showToast('Terjadi kesalahan. Coba lagi.', 'error');
    } finally {
      setBookingLoading(false);
    }
  };

  const reset = () => {
    setStep(1);
    setBuses([]);
    setBus(null);
    setSeats([]);
    setResult(null);
    setCode('');
  };

  const backBtn = (label: string, onClick: () => void) => (
    <button
      onClick={onClick}
      style={{
        background: 'rgba(255,255,255,0.07)',
        border: '1px solid var(--border)',
        borderRadius: 10,
        padding: '0.5rem 1rem',
        color: 'var(--muted)',
        fontFamily: 'inherit',
        fontSize: '0.82rem',
        fontWeight: 600,
        cursor: 'pointer',
        marginBottom: '1.2rem',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.4rem',
      }}
    >
      ← {label}
    </button>
  );

  return (
    <>
      <Navbar activePage={activePage} onNavigate={handleNavigate} />

      {/* Step indicator hanya tampil di halaman booking */}
      {activePage === 'booking' && <StepIndicator current={step} />}

      <main style={{ maxWidth: 900, margin: '0 auto', padding: '2rem' }}>
        {/* ====== HALAMAN CEK BOOKING ====== */}
        {activePage === 'check' && <CheckBooking />}

        {/* ====== HALAMAN BOOKING ====== */}
        {activePage === 'booking' && (
          <>
            {/* STEP 1: Cari + List Bus */}
            {step <= 1 && (
              <div>
                <div style={{ textAlign: 'center', padding: '2rem 0 2rem' }}>
                  <h1
                    style={{
                      fontFamily: "'Playfair Display', serif",
                      fontSize: 'clamp(2rem,5vw,2.8rem)',
                      fontWeight: 700,
                      background: 'linear-gradient(135deg,#fff,var(--orange2))',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                      marginBottom: '0.5rem',
                    }}
                  >
                    Perjalanan Nyaman Dimulai di Sini
                  </h1>
                  <p style={{ color: 'var(--muted)', fontSize: '0.95rem' }}>
                    Pesan tiket bus antar kota dengan mudah, cepat, dan aman
                  </p>
                </div>

                <SearchForm onResults={handleResults} />

                {buses.length > 0 && (
                  <div style={{ marginTop: '2rem' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.8rem',
                        marginBottom: '1rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>Hasil Pencarian</span>
                      <span
                        style={{
                          background: 'rgba(249,115,22,0.12)',
                          border: '1px solid rgba(249,115,22,0.25)',
                          color: 'var(--orange)',
                          borderRadius: 100,
                          padding: '0.2rem 0.7rem',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                        }}
                      >
                        {buses.length} Bus
                      </span>
                      <span style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>
                        · {searchMeta.from} → {searchMeta.to} · {searchMeta.pax} penumpang
                      </span>
                    </div>
                    <BusList buses={buses} pax={searchMeta.pax} onSelect={handleSelectBus} />
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: Pilih Kursi */}
            {step === 2 && selectedBus && (
              <div>
                {backBtn('Kembali Pilih Bus', () => setStep(1))}
                <SeatPicker
                  schedule={selectedBus}
                  pax={searchMeta.pax}
                  selectedSeats={selectedSeats}
                  onSeatsChange={setSeats}
                />
                <div style={{ marginTop: '1rem', textAlign: 'right' }}>
                  <button
                    onClick={() => {
                      setStep(3);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    disabled={selectedSeats.length !== searchMeta.pax}
                    style={{
                      padding: '0.85rem 2.5rem',
                      background: 'var(--orange)',
                      border: 'none',
                      borderRadius: 14,
                      color: '#fff',
                      fontFamily: 'inherit',
                      fontSize: '0.95rem',
                      fontWeight: 700,
                      transition: 'all 0.2s',
                      cursor: selectedSeats.length === searchMeta.pax ? 'pointer' : 'not-allowed',
                      opacity: selectedSeats.length === searchMeta.pax ? 1 : 0.5,
                    }}
                  >
                    Lanjut Isi Data Penumpang →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Data Penumpang */}
            {step === 3 && selectedBus && (
              <div>
                {backBtn('Kembali Pilih Kursi', () => setStep(2))}
                <PassengerForm
                  schedule={selectedBus}
                  seats={selectedSeats}
                  pax={searchMeta.pax}
                  onSubmit={handleSubmitBooking}
                  loading={bookingLoading}
                />
              </div>
            )}

            {/* STEP 4: Konfirmasi */}
            {step === 4 && bookingResult && (
              <ConfirmationPage bookingCode={bookingCode} data={bookingResult} onReset={reset} />
            )}
          </>
        )}
      </main>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <footer
        style={{
          borderTop: '1px solid var(--border)',
          textAlign: 'center',
          padding: '2rem',
          color: 'var(--muted)',
          fontSize: '0.82rem',
          marginTop: '4rem',
        }}
      >
        © 2026 WarBus · Pemesanan Tiket Bus Online · Powered by{' '}
        <a
          className='text-orange-500 hover:underline'
          href='https://github.com/asepsaepudin'
          target='_blank'
          rel='noopener noreferrer'
        >
          Asep Saepudin
        </a>
        .
      </footer>
    </>
  );
}
