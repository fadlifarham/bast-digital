"use client";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

type Letter = {
  id: string;
  letterNumber: string;
  documentDate: string;
  type: string;
  purpose?: string | null;
  unit?: string | null;
  employeeName?: string | null;
  category?: string | null;
  status: string;
  pdfFileUrl?: string | null;
};

function IconSearch(props: any) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
function IconCopy(props: any) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v3" />
    </svg>
  );
}
function IconFile(props: any) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}
function IconCalendar(props: any) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

export default function LetterListPage() {
  const [letters, setLetters] = useState<Letter[]>([]);
  const [search, setSearch] = useState("");
  const [year, setYear] = useState("");
  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [detail, setDetail] = useState<any>(null);
  const [toast, setToast] = useState("");

  const stats = useMemo(() => {
    const total = pagination.totalItems;
    const pdf = letters.filter((l) => l.type === "GENERATE_PDF").length;
    const numOnly = letters.filter((l) => l.type === "NUMBER_ONLY").length;
    const voidCount = letters.filter((l) => l.status === "VOID").length;
    return { total, pdf, numOnly, voidCount };
  }, [letters, pagination]);

  async function fetchLetters(page = 1) {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (year) params.set("year", year);
    if (type) params.set("type", type);
    if (category) params.set("category", category);
    params.set("page", String(page));
    params.set("pageSize", "20");
    const res = await fetch(`/api/letters?${params.toString()}`);
    const json = await res.json();
    setLetters(json.data || []);
    setPagination(json.pagination || { page: 1, totalPages: 1, totalItems: 0 });
    setLoading(false);
  }

  useEffect(() => {
    fetchLetters(1);
  }, []);

  async function openDetail(id: string) {
    const res = await fetch(`/api/letters/${id}`);
    const json = await res.json();
    setDetail(json);
  }

  function copyNumber(num: string) {
    navigator.clipboard.writeText(num);
    setToast(`Disalin: ${num}`);
    setTimeout(() => setToast(""), 1800);
  }

  async function voidLetter(id: string) {
    if (!confirm("Batalkan surat ini? Nomor tetap terpakai dan tidak dapat digunakan kembali.")) return;
    await fetch(`/api/letters/${id}/void`, { method: "PATCH" });
    fetchLetters(pagination.page);
    setDetail(null);
  }

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Daftar Surat BAST</h1>
          <p className="text-sm text-slate-500 mt-1 max-w-[560px]">
            Kelola penomoran resmi, dokumen serah terima, dan arsip PDF dalam satu tempat. Penomoran gapless per tahun dengan dukungan backdate otomatis.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/create" className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-teal-600 text-white text-sm font-medium shadow-lg shadow-teal-600/20 hover:bg-teal-700 transition-all">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Buat BAST Baru
          </a>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total surat", value: pagination.totalItems, sub: "Semua tahun", icon: "📄" },
          { label: "Generate PDF", value: stats.pdf, sub: "Dengan dokumen", icon: "📑" },
          { label: "Number Only", value: stats.numOnly, sub: "Hanya nomor", icon: "🔖" },
          { label: "Void", value: stats.voidCount, sub: "Dibatalkan", icon: "⛔" },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] font-semibold tracking-widest uppercase text-slate-500">{s.label}</div>
                <div className="text-2xl font-semibold mt-1">{s.value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{s.sub}</div>
              </div>
              <div className="h-9 w-9 rounded-xl bg-slate-100 grid place-items-center text-sm">{s.icon}</div>
            </div>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="p-3 sm:p-4">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-end">
          <div className="flex-1">
            <div className="text-[11px] font-semibold tracking-widest uppercase text-slate-500 mb-1.5">Pencarian</div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                <IconSearch />
              </span>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nomor, keperluan, pegawai, atau barang…"
                className="pl-9"
                onKeyDown={(e) => e.key === "Enter" && fetchLetters(1)}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 lg:flex lg:items-end">
            <div className="min-w-[110px]">
              <div className="text-[11px] font-semibold tracking-widest uppercase text-slate-500 mb-1.5">Tahun</div>
              <Input value={year} onChange={(e) => setYear(e.target.value)} placeholder="2026" />
            </div>
            <div className="min-w-[150px]">
              <div className="text-[11px] font-semibold tracking-widest uppercase text-slate-500 mb-1.5">Tipe</div>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="h-9 w-full rounded-full border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              >
                <option value="">Semua tipe</option>
                <option value="GENERATE_PDF">Generate PDF</option>
                <option value="NUMBER_ONLY">Number Only</option>
              </select>
            </div>
            <div className="min-w-[130px]">
              <div className="text-[11px] font-semibold tracking-widest uppercase text-slate-500 mb-1.5">Kategori</div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 w-full rounded-full border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="">Semua</option>
                <option value="ALKES">ALKES</option>
                <option value="OBAT">OBAT</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2 lg:pb-0">
            <Button variant="teal" onClick={() => fetchLetters(1)} className="flex-1 lg:flex-none">
              <IconSearch className="mr-1.5" /> Cari
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setYear("");
                setType("");
                setCategory("");
                setTimeout(() => fetchLetters(1), 0);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
          <div className="text-sm font-medium">Hasil {pagination.totalItems} surat • Halaman {pagination.page} dari {pagination.totalPages || 1}</div>
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Penomoran terverifikasi
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-white border-b border-slate-100 text-[11px] tracking-widest uppercase text-slate-500">
                <th className="text-left px-5 py-3 font-semibold">Nomor Surat</th>
                <th className="text-left px-3 py-3 font-semibold">Tanggal</th>
                <th className="text-left px-3 py-3 font-semibold">Tipe</th>
                <th className="text-left px-3 py-3 font-semibold">Keperluan</th>
                <th className="text-left px-3 py-3 font-semibold">Unit</th>
                <th className="text-left px-3 py-3 font-semibold">Pegawai</th>
                <th className="text-left px-3 py-3 font-semibold">Kategori</th>
                <th className="text-left px-3 py-3 font-semibold">Status</th>
                <th className="text-right px-5 py-3 font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-5 py-4"><div className="h-4 w-48 bg-slate-100 rounded-full" /></td>
                    <td className="px-3 py-4"><div className="h-4 w-20 bg-slate-100 rounded-full" /></td>
                    <td className="px-3 py-4"><div className="h-5 w-14 bg-slate-100 rounded-full" /></td>
                    <td className="px-3 py-4"><div className="h-4 w-36 bg-slate-100 rounded-full" /></td>
                    <td className="px-3 py-4"><div className="h-4 w-16 bg-slate-100 rounded-full" /></td>
                    <td className="px-3 py-4"><div className="h-4 w-24 bg-slate-100 rounded-full" /></td>
                    <td className="px-3 py-4"><div className="h-4 w-12 bg-slate-100 rounded-full" /></td>
                    <td className="px-3 py-4"><div className="h-5 w-12 bg-slate-100 rounded-full" /></td>
                    <td className="px-5 py-4"><div className="h-7 w-20 bg-slate-100 rounded-full ml-auto" /></td>
                  </tr>
                ))
              ) : letters.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center">
                    <div className="mx-auto max-w-sm">
                      <div className="mx-auto h-12 w-12 rounded-2xl bg-slate-100 grid place-items-center text-slate-400 mb-3">
                        <IconSearch width={20} height={20} />
                      </div>
                      <div className="font-medium">Belum ada surat</div>
                      <div className="text-sm text-slate-500 mt-1">Buat BAST pertama untuk memulai arsip digital. Penomoran akan otomatis mulai dari 1.</div>
                      <a href="/create" className="inline-flex mt-4 h-9 px-4 rounded-full bg-teal-600 text-white text-sm font-medium">Buat sekarang</a>
                    </div>
                  </td>
                </tr>
              ) : (
                letters.map((l) => (
                  <tr key={l.id} className="group hover:bg-slate-50/80 cursor-pointer transition-colors" onClick={() => openDetail(l.id)}>
                    <td className="px-5 py-3.5">
                      <div className="font-mono text-[12px] font-medium tracking-tight bg-slate-900 text-white inline-flex px-2.5 py-1 rounded-full" title={l.letterNumber}>{l.letterNumber}</div>
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <IconCalendar className="text-slate-400" />
                        {new Date(l.documentDate).toLocaleDateString("id-ID")}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <Badge variant={l.type === "GENERATE_PDF" ? "teal" : "secondary"}>{l.type === "GENERATE_PDF" ? "PDF" : "Nomor"}</Badge>
                    </td>
                    <td className="px-3 py-3.5 max-w-[220px]">
                      {l.purpose ? (
                        <span className="text-slate-700 line-clamp-2 leading-snug" title={l.purpose}>{l.purpose}</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-slate-700">{l.unit || <span className="text-slate-400">—</span>}</td>
                    <td className="px-3 py-3.5">
                      <div className="font-medium leading-none">{l.employeeName || <span className="text-slate-400">—</span>}</div>
                      {l.employeeName && <div className="text-xs text-slate-500 hidden lg:block">Pihak Kedua</div>}
                    </td>
                    <td className="px-3 py-3.5">{l.category ? <Badge variant="outline">{l.category}</Badge> : <span className="text-slate-400">—</span>}</td>
                    <td className="px-3 py-3.5">{l.status === "VOID" ? <Badge variant="destructive">VOID</Badge> : <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Aktif</span>}</td>
                    <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" className="rounded-full h-7 text-xs" onClick={() => copyNumber(l.letterNumber)}>
                          <IconCopy className="mr-1" /> Salin
                        </Button>
                        {l.type === "GENERATE_PDF" && l.pdfFileUrl && (
                          <a
                            href={`/api/letters/${l.id}/pdf`}
                            target="_blank"
                            className="inline-flex items-center gap-1 h-7 px-3 rounded-full bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
                          >
                            <IconFile /> PDF
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50/30">
          <div className="text-xs text-slate-500">Menampilkan {letters.length} dari {pagination.totalItems}</div>
          <div className="flex gap-1.5">
            <Button variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => fetchLetters(pagination.page - 1)}>
              ← Sebelumnya
            </Button>
            <Button variant="outline" size="sm" disabled={pagination.page >= pagination.totalPages} onClick={() => fetchLetters(pagination.page + 1)}>
              Berikutnya →
            </Button>
          </div>
        </div>
      </Card>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] bg-slate-900 text-white text-sm px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 pointer-events-none">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> {toast}
        </div>
      )}

      {/* Detail drawer */}
      {detail && (
        <div className="fixed inset-0 z-40 flex">
          <div className="flex-1 bg-slate-900/40 backdrop-blur-sm" onClick={() => setDetail(null)} />
          <div className="w-full max-w-[640px] bg-white shadow-2xl flex flex-col h-screen overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-[11px] font-semibold tracking-widest uppercase text-teal-600">Nomor Resmi</div>
                  <div className="font-mono font-semibold text-[17px] leading-tight mt-1">{detail.letterNumber}</div>
                  <div className="text-sm text-slate-500 mt-1 flex items-center gap-1.5">
                    <IconCalendar width="13" height="13" /> {new Date(detail.documentDate).toLocaleDateString("id-ID", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                  </div>
                </div>
                <button onClick={() => setDetail(null)} className="h-8 w-8 grid place-items-center rounded-full hover:bg-slate-100 text-slate-500">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>
              <div className="flex flex-wrap gap-2 mt-4">
                <Badge variant={detail.type === "GENERATE_PDF" ? "teal" : "secondary"}>{detail.type}</Badge>
                {detail.category && <Badge variant="outline">{detail.category}</Badge>}
                {detail.status === "VOID" ? <Badge variant="destructive">VOID</Badge> : <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">Aktif</Badge>}
                {detail.unit && <Badge variant="muted">{detail.unit}</Badge>}
              </div>
            </div>

            <div className="flex-1 overflow-auto p-6 space-y-6">
              {detail.purpose && (
                <Card className="p-4 bg-amber-50/70 border-amber-200">
                  <div className="text-[11px] font-semibold tracking-widest uppercase text-amber-700">Keperluan / Tujuan Surat</div>
                  <div className="text-sm text-slate-800 mt-1 leading-relaxed whitespace-pre-wrap">{detail.purpose}</div>
                </Card>
              )}
              {detail.type === "GENERATE_PDF" ? (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <Card className="p-4 bg-slate-50/60">
                      <div className="text-[11px] font-semibold tracking-widest uppercase text-slate-500">Pihak Kedua</div>
                      <div className="font-medium mt-1">{detail.employeeName}</div>
                      <div className="text-xs text-slate-500 mt-1 break-all">{detail.employeeNip} • {detail.employeeRankGroup}</div>
                    </Card>
                    <Card className="p-4 bg-slate-50/60">
                      <div className="text-[11px] font-semibold tracking-widest uppercase text-slate-500">Rincian</div>
                      <div className="text-sm mt-1 space-y-1">
                        <div>Unit: <span className="font-medium">{detail.unit}</span></div>
                        <div>Kategori: <span className="font-medium">{detail.category}</span></div>
                        <div>Status: <span className="font-medium">{detail.status}</span></div>
                      </div>
                    </Card>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-sm font-semibold">Daftar Barang</div>
                      <div className="text-xs text-slate-500">{detail.items?.length} item</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-[11px] tracking-widest uppercase text-slate-500">
                          <tr>
                            <th className="text-left px-3 py-2.5">No</th>
                            <th className="text-left px-3 py-2.5">Nama</th>
                            <th className="text-center px-2 py-2.5">Tahun</th>
                            <th className="text-center px-2 py-2.5">Jml</th>
                            <th className="text-left px-3 py-2.5">Sumber</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {detail.items?.map((it: any) => (
                            <tr key={it.id}>
                              <td className="px-3 py-2.5 text-slate-500">{it.lineNo}</td>
                              <td className="px-3 py-2.5 font-medium">{it.productName}</td>
                              <td className="px-2 py-2.5 text-center">{it.procurementYear}</td>
                              <td className="px-2 py-2.5 text-center">{Number(it.quantity)} {it.unit}</td>
                              <td className="px-3 py-2.5 text-slate-600">{it.fundingSource}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {detail.pdfFileUrl && (
                    <Card className="p-4 bg-gradient-to-br from-teal-50 to-emerald-50 border-teal-100">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-white shadow grid place-items-center text-teal-600">
                          <IconFile width={18} height={18} />
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-medium">Dokumen PDF siap</div>
                          <div className="text-xs text-slate-600">Cetak dengan kop surat & lampiran barang</div>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-4">
                        <a href={`/api/letters/${detail.id}/pdf`} target="_blank" className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-full bg-teal-600 text-white text-sm font-medium hover:bg-teal-700">
                          <IconFile /> Buka PDF
                        </a>
                        <a href={`/api/letters/${detail.id}/pdf`} download className="flex-1 inline-flex items-center justify-center h-9 rounded-full border border-slate-200 bg-white text-sm font-medium">
                          Unduh
                        </a>
                      </div>
                    </Card>
                  )}
                </>
              ) : (
                <Card className="p-6 text-center bg-slate-50">
                  <div className="text-sm font-medium">Number Only</div>
                  <div className="text-xs text-slate-500 mt-1">Hanya penomoran — tidak ada dokumen PDF atau barang.</div>
                </Card>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => copyNumber(detail.letterNumber)}>
                <IconCopy className="mr-1.5" /> Salin Nomor
              </Button>
              <Button variant="destructive" className="flex-1" onClick={() => voidLetter(detail.id)} disabled={detail.status === "VOID"}>
                {detail.status === "VOID" ? "Sudah Void" : "Void Surat"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
