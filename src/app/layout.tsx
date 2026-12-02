import type { Metadata, Viewport } from 'next';
import { DM_Sans } from 'next/font/google';
import { AuthProvider } from '@/components/AuthProvider';
import './globals.css';

const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans' });

export const metadata: Metadata = {
  title: 'Synomity',
  description: 'Anonymous support for EEE students, UNILAG',
  icons: { icon: '/logo.png' },
  manifest: '/manifest.webmanifest',
};
export const viewport: Viewport = { themeColor: '#013F31', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body className="min-h-screen bg-page font-sans text-ink antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
