import './globals.css';

export const metadata = {
  title: 'KryptoRadar PL — Analiza 3D Top 100, Historia, Wiadomości i 5 Giełd MiCA',
  description:
    'Aplikacja Next.js gotowa na Vercel: analiza 100 największych kryptowalut, danych historycznych, bieżących wiadomości i 5 największych legalnych giełd MiCA z wykresami 3D i paralaksą.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="pl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
