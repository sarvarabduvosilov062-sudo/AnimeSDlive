import './globals.css';
import Script from 'next/script';

export const metadata = {
  title: 'AniSDlive — Liquid Glass Anime & IMDb Hub',
  description: 'AniSDlive — iOS 27 Liquid Glass uslubidagi shaffof anime platformasi va Telegram Mini App',
};

export default function RootLayout({ children }) {
  return (
    <html lang="uz" className="dark">
      <head>
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />
      </head>
      <body className="min-h-screen text-white antialiased selection:bg-cyan-400/30 selection:text-cyan-100">
        {/* iOS 27 Liquid Glass Ambient Background */}
        <div className="fixed inset-0 -z-10 overflow-hidden bg-[#05070d]">
          <div className="liquid-orb orb-1" />
          <div className="liquid-orb orb-2" />
          <div className="liquid-orb orb-3" />
          <div className="liquid-mesh" />
        </div>
        {children}
      </body>
    </html>
  );
}
