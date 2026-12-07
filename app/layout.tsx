import type { Metadata } from 'next';
import { NotificationsProvider } from './components/ui/Notifications';
import './globals.css';

export const metadata: Metadata = {
  title: 'WarBus — Pemesanan Tiket Bus Online',
  description: 'Pesan tiket bus antar kota dengan mudah, cepat, dan aman.',
  keywords: ['tiket bus', 'pemesanan tiket', 'bus antar kota'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: mencegah error hydration dari browser extension
    // (misalnya dark mode extension, tooltip injector, dll) yang inject atribut ke <html>/<body>
    <html lang='id' suppressHydrationWarning>
      <head>
        <link rel='preconnect' href='https://fonts.googleapis.com' />
        <link rel='preconnect' href='https://fonts.gstatic.com' crossOrigin='anonymous' />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- The root layout loads these fonts for all App Router pages. */}
        <link
          href='https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Playfair+Display:wght@700&display=swap'
          rel='stylesheet'
        />
      </head>
      <body suppressHydrationWarning><NotificationsProvider>{children}</NotificationsProvider></body>
    </html>
  );
}
