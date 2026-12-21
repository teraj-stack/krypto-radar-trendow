import Script from 'next/script';
import './globals.css';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#020305'
};

export const metadata = {
  title: 'KryptoRadar PL — Analiza 3D Top 100, Historia, Wiadomości i 5 Giełd MiCA',
  description:
    'Aplikacja Next.js gotowa na Vercel (desktop i mobile): analiza 100 największych kryptowalut, danych historycznych, dywergencji RSI/MACD, wiadomości i 5 legalnych giełd MiCA z wykresami 3D i przyciskami CNC.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'KryptoRadar PL'
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="pl" data-kr-rim="on" data-theme="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('kr_theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}var l=localStorage.getItem('kr_lang');if(l==='en'||l==='pl'){document.documentElement.lang=l;document.documentElement.setAttribute('data-kr-lang',l);}}catch(e){}})();`
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap"
        />
      </head>
      <body>
        {children}
        <Script src="/kr-haptic-sound.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
