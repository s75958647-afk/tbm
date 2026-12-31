import type { Metadata, Viewport } from 'next';
import { PwaRegistrar } from '@/components/PwaRegistrar';
import './globals.css';

export const metadata: Metadata = {
  title: 'Taleemat-e-Naqshbandiya (TNM) — Super Admin Portal',
  description:
    'Secure multi-application Super Admin Portal for Taleemat-e-Naqshbandiya spiritual learning, Zikr, Muraqabah, Sabaq, and Stage progression management.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/brand/tnm-logo-192.png',
    apple: '/brand/tnm-logo-192.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'TNM Admin',
  },
};

export const viewport: Viewport = {
  themeColor: '#005522',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-[#F7F8F4] text-[#18251D] min-h-screen"
      >
        {children}
        <PwaRegistrar />
      </body>
    </html>
  );
}
