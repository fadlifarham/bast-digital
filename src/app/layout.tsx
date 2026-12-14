import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { DesktopNav, MobileNav } from "@/components/Nav";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BAST Digital — Puskesmas Rasanae Timur",
  description: "Berita Acara Serah Terima Barang — Letter Numbering & Handover Generator",
};

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white grid place-items-center shadow-md shadow-teal-600/20">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
      </div>
      <div>
        <div className="text-[15px] font-semibold tracking-tight leading-none">BAST Digital</div>
        <div className="text-[11px] text-slate-500 font-medium tracking-wide">PUSKESMAS RASANAE TIMUR • KOTA BIMA</div>
      </div>
    </div>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900 antialiased selection:bg-teal-100 selection:text-teal-900">
        {/* subtle background pattern */}
        <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_rgba(15,118,110,0.06),transparent_60%),radial-gradient(ellipse_at_bottom_right,_rgba(16,185,129,0.05),transparent_50%)]" />
        <header className="sticky top-0 z-30 backdrop-blur-xl bg-white/80 border-b border-slate-200/60">
          <div className="mx-auto max-w-[1280px] flex items-center justify-between px-6 py-3.5">
            <a href="/" className="shrink-0">
              <Logo />
            </a>
            <DesktopNav />
            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center gap-2 pl-3 ml-1 border-l border-slate-200">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-medium text-slate-600">Internal • Penomoran resmi</span>
              </div>
              <a
                href="/create"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-teal-600 text-white text-sm font-medium shadow-md shadow-teal-600/20 hover:bg-teal-700 hover:shadow-lg hover:shadow-teal-600/25 transition-all active:scale-[0.98]"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Buat BAST
              </a>
            </div>
          </div>
          <MobileNav />
        </header>
        <main className="mx-auto max-w-[1280px] w-full flex-1 px-4 sm:px-6 py-6 sm:py-8">{children}</main>
        <footer className="mt-auto border-t border-slate-200/60 bg-white/80 backdrop-blur">
          <div className="mx-auto max-w-[1280px] px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <span>© 2026 UPTD Puskesmas Rasanae Timur • Kota Bima • Internal tool • v1.0</span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
              400.7.5.5/PKM-04/{new Date().getFullYear()} • Gapless per tahun
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
