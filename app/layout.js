import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans'
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['500', '600', '700'],
  variable: '--font-mono'
});

export const metadata = {
  title: 'KryptoRadar PL — Analiza 3D Top 100, Historia, Wiadomości i 5 Giełd MiCA',
  description:
    'Aplikacja Next.js gotowa na Vercel: analiza 100 największych kryptowalut, danych historycznych, bieżących wiadomości i 5 największych legalnych giełd MiCA z wykresami 3D i paralaksą.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="pl" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
