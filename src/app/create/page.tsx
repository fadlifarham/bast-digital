"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Employee = { nip: string; fullName: string; rankGroup: string; position: string };

function IconFile() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>;
}
function IconHash() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="4" y1="9" x2="20" y2="9" /><line x1="4" y1="15" x2="20" y2="15" /><line x1="10" y1="3" x2="8" y2="21" /><line x1="16" y1="3" x2="14" y2="21" /></svg>;
}

export default function CreatePage() {
  const [type, setType] = useState<"GENERATE_PDF" | "NUMBER_ONLY" | null>(null);
  const [documentDate, setDocumentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [unit, setUnit] = useState("POLI DEWASA");
  const [purpose, setPurpose] = useState("");
  const [category, setCategory] = useState<"ALKES" | "OBAT">("ALKES");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
  const [empSearch, setEmpSearch] = useState("");
  const [stale, setStale] = useState(false);
  const [items, setItems] = useState([{ productName: "", procurementYear: new Date().getFullYear(), quantity: 1, unit: "unit", fundingSource: "DAK 2026", remarks: "" }]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/employees").then((r) => r.json()).then((j) => {
      setEmployees(j.employees || []);
      setStale(!!j.stale);
    }).catch(() => {});
  }, []);

  async function refreshRoster() {
    const r = await fetch("/api/employees/refresh", { method: "POST" });
    const j = await r.json();
    if (j.employees) { setEmployees(j.employees); setStale(false); }
  }

  const filtered = employees.filter((e) => !empSearch || e.fullName.toLowerCase().includes(empSearch.toLowerCase()) || e.nip.includes(empSearch));

  async function submit() {
    setError(""); setSubmitting(true); setResult(null);
    try {
      let body: any;
      if (type === "NUMBER_ONLY") {
        if (!purpose.trim() || purpose.trim().length < 3) throw new Error("Keperluan surat wajib diisi (minimal 3 karakter)");
        body = { type: "NUMBER_ONLY", documentDate, purpose: purpose.trim() };
      } else {
        if (!selectedEmp) throw new Error("Pilih pegawai terlebih dahulu");
        if (!unit) throw new Error("Unit wajib diisi");
        if (items.some((it) => !it.productName || !it.fundingSource)) throw new Error("Lengkapi data barang");
        body = {
          type: "GENERATE_PDF",
          documentDate,
          unit,
          employeeNip: selectedEmp.nip,
          employeeName: selectedEmp.fullName,
          employeeRankGroup: selectedEmp.rankGroup,
          category,
          items: items.map((it) => ({ ...it, quantity: Number(it.quantity) })),
          purpose: purpose.trim() || null,
        };
      }
      const res = await fetch("/api/letters", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || "Gagal membuat surat");
      setResult(json);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-teal-600 to-emerald-600" />
          <CardHeader className="text-center pb-4">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 grid place-items-center mb-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 6L9 17l-5-5" /></svg>
            </div>
            <CardTitle className="text-lg">Berhasil — Surat diterbitkan</CardTitle>
            <CardDescription>Nomor resmi telah dihasilkan sesuai urutan tahun {new Date(result.documentDate).getFullYear()}.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-2xl bg-slate-900 text-white p-5 text-center">
              <div className="text-[11px] tracking-widest uppercase text-slate-400">Nomor Surat</div>
              <div className="font-mono text-lg font-semibold mt-1">{result.letterNumber}</div>
              <div className="text-xs text-slate-400 mt-1">{new Date(result.documentDate).toLocaleDateString("id-ID", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="teal" onClick={() => navigator.clipboard.writeText(result.letterNumber)}>Salin Nomor</Button>
              {result.pdfFileUrl ? (
                <a href={result.pdfFileUrl} target="_blank" className="inline-flex items-center justify-center h-9 rounded-full bg-slate-900 text-white text-sm font-medium">Buka PDF</a>
              ) : (
                <a href="/" className="inline-flex items-center justify-center h-9 rounded-full border border-slate-200 bg-white text-sm font-medium">Ke Daftar</a>
              )}
            </div>
            <div className="flex gap-2">
              <a href="/" className="flex-1 inline-flex items-center justify-center h-9 rounded-full border border-slate-200 bg-white text-sm">Kembali ke Daftar</a>
              <Button variant="outline" className="flex-1" onClick={() => { setResult(null); setType(null); }}>Buat Lagi</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!type) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Buat BAST Baru</h1>
          <p className="text-sm text-slate-500 mt-1">Pilih jenis pembuatan. Keduanya berbagi urutan nomor resmi per tahun.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Card className="group cursor-pointer hover:border-teal-200 hover:shadow-md transition-all overflow-hidden" onClick={() => setType("GENERATE_PDF")}>
            <div className="h-1 w-full bg-gradient-to-r from-teal-600 to-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardHeader>
              <div className="h-10 w-10 rounded-xl bg-teal-50 text-teal-700 grid place-items-center">
                <IconFile />
              </div>
              <CardTitle className="mt-3">Generate PDF</CardTitle>
              <CardDescription>Dokumen lengkap siap cetak dengan kop, narasi, tanda tangan, dan lampiran barang. Nomor + PDF disimpan.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 text-xs">
                <Badge variant="teal">Rekomendasi</Badge>
                <span className="text-slate-500">Butuh: tanggal, unit, pegawai, kategori, barang</span>
              </div>
            </CardContent>
          </Card>
          <Card className="group cursor-pointer hover:border-slate-300 hover:shadow-md transition-all overflow-hidden" onClick={() => setType("NUMBER_ONLY")}>
            <div className="h-1 w-full bg-slate-900 opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardHeader>
              <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-700 grid place-items-center">
                <IconHash />
              </div>
              <CardTitle className="mt-3">Number Only</CardTitle>
              <CardDescription>Hanya mendaftarkan nomor resmi tanpa dokumen. Cukup tanggal — tetap masuk urutan resmi, cocok untuk sisipan.</CardDescription>
            </CardHeader>
            <CardContent>
              <span className="text-xs text-slate-500">Butuh: tanggal + keperluan/tujuan surat</span>
            </CardContent>
          </Card>
        </div>
        <Card className="p-4 bg-amber-50 border-amber-200">
          <div className="flex gap-3">
            <div className="h-8 w-8 rounded-full bg-amber-100 text-amber-700 grid place-items-center shrink-0">!</div>
            <div className="text-sm">
              <div className="font-medium text-amber-900">Penomoran otomatis dengan nomor sisipan</div>
              <div className="text-amber-800/80 mt-1">Tanggal lampau akan otomatis mendapat suffix .a, .b, .c mengikuti base terdekat — tidak perlu koreksi manual.</div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => setType(null)} className="h-8 w-8 grid place-items-center rounded-full border border-slate-200 bg-white hover:bg-slate-50">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5" /><path d="M12 19l-7-7 7-7" /></svg>
        </button>
        <h1 className="text-lg font-semibold">{type === "GENERATE_PDF" ? "Generate PDF" : "Number Only"}</h1>
        <Badge variant={type === "GENERATE_PDF" ? "teal" : "secondary"}>{type}</Badge>
      </div>

      {error && <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 flex gap-2"><span className="shrink-0">⚠️</span> {error}</div>}

      <Card>
        <CardContent className="space-y-5 pt-6">
          <div>
            <Label>Tanggal Dokumen *</Label>
            <Input type="date" value={documentDate} onChange={(e) => setDocumentDate(e.target.value)} className="mt-1.5" />
            <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-teal-600" />Boleh backdate — suffix .a/.b otomatis jika mendahului surat terbaru tahun ini.</p>
          </div>

          {type === "NUMBER_ONLY" && (
            <div>
              <Label>Keperluan / Tujuan Surat *</Label>
              <Textarea
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Contoh: Permohonan ATK untuk Poli Dewasa, Undangan rapat koordinasi, Pengajuan perbaikan alat kesehatan..."
                className="mt-1.5 min-h-[90px] resize-none"
                maxLength={500}
              />
              <div className="flex justify-between mt-1">
                <p className="text-xs text-slate-500">Ditampilkan di daftar dan detail surat.</p>
                <span className="text-xs text-slate-400">{purpose.length}/500</span>
              </div>
            </div>
          )}

          {type === "GENERATE_PDF" && (
            <>
              <div>
                <Label>Unit / Label Header *</Label>
                <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="POLI DEWASA" className="mt-1.5" />
                <p className="text-xs text-slate-500 mt-1">Ditampilkan di kop surat, mis. POLI DEWASA, GUDANG FARMASI.</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label>Pegawai — Pihak Kedua *</Label>
                  <Button variant="ghost" size="sm" onClick={refreshRoster} type="button" className="h-7 text-xs">↻ Refresh roster</Button>
                </div>
                {stale && <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-3 py-1.5 mb-2">Data roster mungkin kadaluwarsa — Sheets tidak terjangkau, memakai cache.</p>}
                <Input placeholder="Cari nama atau NIP…" value={empSearch} onChange={(e) => setEmpSearch(e.target.value)} className="mb-2" />
                <div className="max-h-56 overflow-auto rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
                  {filtered.length === 0 ? <div className="p-4 text-sm text-slate-500 text-center">Tidak ada pegawai</div> :
                    filtered.map((e) => (
                      <div key={e.nip} className={`p-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 transition-colors ${selectedEmp?.nip === e.nip ? "bg-teal-600 text-white hover:bg-teal-600" : ""}`} onClick={() => setSelectedEmp(e)}>
                        <div>
                          <div className={`text-sm font-medium ${selectedEmp?.nip === e.nip ? "text-white" : ""}`}>{e.fullName}</div>
                          <div className={`text-xs ${selectedEmp?.nip === e.nip ? "text-teal-100" : "text-slate-500"}`}>{e.nip} • {e.rankGroup}</div>
                        </div>
                        <div className={`text-xs hidden sm:block ${selectedEmp?.nip === e.nip ? "text-teal-100" : "text-slate-500"}`}>{e.position}</div>
                      </div>
                    ))}
                </div>
                {selectedEmp && <div className="mt-2 text-sm p-3 bg-teal-50 border border-teal-200 rounded-2xl flex items-center gap-2"><span className="h-6 w-6 rounded-full bg-teal-600 text-white grid place-items-center text-xs">✓</span> Terpilih: <b>{selectedEmp.fullName}</b> — {selectedEmp.nip}</div>}
              </div>

              <div>
                <Label>Keperluan / Tujuan (opsional)</Label>
                <Textarea
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Opsional: catatan keperluan, mis. Serah terima alkes DAK 2026 untuk Poli Dewasa..."
                  className="mt-1.5 min-h-[72px] resize-none"
                  maxLength={500}
                />
                <div className="flex justify-end mt-1">
                  <span className="text-xs text-slate-400">{purpose.length}/500</span>
                </div>
              </div>

              <div>
                <Label>Kategori *</Label>
                <div className="flex gap-2 mt-1.5">
                  <button type="button" onClick={() => setCategory("ALKES")} className={`flex-1 h-10 rounded-full border text-sm font-medium transition-colors ${category === "ALKES" ? "bg-teal-600 text-white border-teal-600 shadow" : "bg-white border-slate-200 hover:bg-slate-50"}`}>ALKES • Alat Kesehatan</button>
                  <button type="button" onClick={() => setCategory("OBAT")} className={`flex-1 h-10 rounded-full border text-sm font-medium transition-colors ${category === "OBAT" ? "bg-teal-600 text-white border-teal-600 shadow" : "bg-white border-slate-200 hover:bg-slate-50"}`}>OBAT</button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Daftar Barang *</Label>
                  <Button variant="outline" size="sm" onClick={() => setItems([...items, { productName: "", procurementYear: new Date().getFullYear(), quantity: 1, unit: "unit", fundingSource: "DAK 2026", remarks: "" }])} className="rounded-full">+ Tambah Barang</Button>
                </div>
                {items.map((it, idx) => (
                  <div key={idx} className="rounded-2xl border border-slate-200 p-4 bg-slate-50/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">BARANG #{idx + 1}</span>
                      <button onClick={() => setItems(items.filter((_, i) => i !== idx))} disabled={items.length === 1} className="text-xs text-red-600 hover:text-red-700 disabled:opacity-40">Hapus</button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5">
                        <Label className="text-[11px]">Nama Barang</Label>
                        <Input value={it.productName} onChange={(e) => setItems(items.map((x, i) => i === idx ? { ...x, productName: e.target.value } : x))} placeholder="Infus Set" className="mt-1 rounded-xl" />
                      </div>
                      <div className="sm:col-span-2">
                        <Label className="text-[11px]">Tahun</Label>
                        <Input type="number" value={it.procurementYear} onChange={(e) => setItems(items.map((x, i) => i === idx ? { ...x, procurementYear: parseInt(e.target.value) || 0 } : x))} className="mt-1 rounded-xl" />
                      </div>
                      <div className="sm:col-span-2">
                        <Label className="text-[11px]">Jumlah</Label>
                        <Input type="number" value={it.quantity} onChange={(e) => setItems(items.map((x, i) => i === idx ? { ...x, quantity: Number(e.target.value) } : x))} className="mt-1 rounded-xl" />
                      </div>
                      <div className="sm:col-span-3">
                        <Label className="text-[11px]">Satuan / Sumber</Label>
                        <div className="flex gap-1.5 mt-1">
                          <Input value={it.unit} onChange={(e) => setItems(items.map((x, i) => i === idx ? { ...x, unit: e.target.value } : x))} placeholder="pcs" className="rounded-xl" />
                          <Input value={it.fundingSource} onChange={(e) => setItems(items.map((x, i) => i === idx ? { ...x, fundingSource: e.target.value } : x))} placeholder="DAK 2026" className="rounded-xl" />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <Button variant="teal" onClick={submit} disabled={submitting} className="w-full h-11 text-[15px]">
            {submitting ? "Memproses…" : type === "NUMBER_ONLY" ? "Generate Nomor Resmi" : "Buat & Generate PDF"}
          </Button>
          <p className="text-xs text-center text-slate-500">Nomor tidak dapat diedit — salah tanggal harap Void & buat ulang.</p>
        </CardContent>
      </Card>
    </div>
  );
}
