export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg text-center py-16">
      <div className="mx-auto h-14 w-14 rounded-2xl bg-slate-100 grid place-items-center text-slate-500 mb-4">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
      </div>
      <h1 className="text-xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="text-sm text-slate-500 mt-2">Periksa kembali URL atau kembali ke daftar surat.</p>
      <a href="/" className="inline-flex mt-6 h-9 px-5 rounded-full bg-teal-600 text-white text-sm font-medium">Kembali</a>
    </div>
  );
}
