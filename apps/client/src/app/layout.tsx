import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Providers } from './providers';

/**
 * Runs before first paint so a persisted dark theme never flashes light.
 * Keep the storage key in sync with THEME_STORAGE_KEY in `providers.tsx`.
 */
const themeInitScript = `(function(){try{var k='darul-shifa-theme';var s=localStorage.getItem(k);var t=(s==='light'||s==='dark')?s:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');var r=document.documentElement;r.classList.toggle('dark',t==='dark');r.dataset.theme=t;r.style.colorScheme=t;}catch(e){}})();`;

export const metadata: Metadata = {
  title: {
    default: 'Darul Shifa Doctor Portal',
    template: '%s | Darul Shifa Doctor Portal',
  },
  description:
    'Book verified doctors and specialist consultations across Bangladesh — in-person at leading Dhaka clinics or online from home.',
  applicationName: 'Darul Shifa Doctor Portal',
  keywords: [
    'Darul Shifa',
    'doctors in Bangladesh',
    'online doctor consultation',
    'Dhaka clinic',
    'specialist appointment',
  ],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFF8F6' },
    { media: '(prefers-color-scheme: dark)', color: '#15100F' },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <Providers>
          <AuthProvider>
            <div className="flex min-h-screen flex-col">
              <Navbar />
              <div className="flex-1">{children}</div>
              <Footer />
            </div>
          </AuthProvider>
        </Providers>
      </body>
    </html>
  );
}
