"use client";
import { usePathname } from "next/navigation";

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || (href !== "/" && pathname.startsWith(href));
  return (
    <a
      href={href}
      className={`px-3.5 py-2 rounded-full text-[13px] font-medium transition-all ${
        active ? "bg-teal-600 text-white shadow-md shadow-teal-600/20" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      {children}
    </a>
  );
}

export function DesktopNav() {
  return (
    <nav className="hidden sm:flex items-center gap-1 bg-slate-100/80 p-1 rounded-full">
      <NavLink href="/">Daftar Surat</NavLink>
      <NavLink href="/create">Buat BAST</NavLink>
      <NavLink href="/settings">Pengaturan</NavLink>
    </nav>
  );
}

export function MobileNav() {
  return (
    <div className="sm:hidden border-t border-slate-100 px-4 py-2 flex gap-1 overflow-auto bg-white/80 backdrop-blur">
      <NavLink href="/">Daftar</NavLink>
      <NavLink href="/create">Buat</NavLink>
      <NavLink href="/settings">Pengaturan</NavLink>
    </div>
  );
}
