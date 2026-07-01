import type { Metadata } from 'next';
import './globals.css';
import { QueryProvider } from './providers';

export const metadata: Metadata = {
  title: 'EquityPulse — Real-Time Stock Screener',
  description: '5,000+ NSE/BSE stocks, live simulated prices, technical screening built for speed.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light">
      <body className="font-sans antialiased">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
