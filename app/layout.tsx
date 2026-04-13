import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Soil Moisture Dashboard',
  description: 'Calm, modern and nature-inspired soil moisture monitoring dashboard.'
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
