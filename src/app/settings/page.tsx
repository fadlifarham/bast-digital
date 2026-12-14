"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function SettingsPage() {
  const [form, setForm] = useState({ party1Name: "", party1Nip: "", party1RankGroup: "", headName: "", headNip: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/settings/institution").then((r) => r.json()).then((j) => {
      if (j && j.party1Name) setForm(j);
      setLoading(false);
    });
  }, []);

  async function save() {
    setSaving(true); setMsg("");
    const res = await fetch("/api/settings/institution", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const j = await res.json();
    if (!res.ok) setMsg(j.error?.message || "Gagal simpan");
    else setMsg("Tersimpan ✓");
    setSaving(false);
    setTimeout(() => setMsg(""), 2500);
  }

  if (loading) return <div className="mx-auto max-w-2xl p-8"><div className="h-32 animate-pulse bg-slate-100 rounded-2xl" /></div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Pengaturan Institusi</h1>
        <p className="text-sm text-slate-500 mt-1">Penanda tangan tetap yang muncul di setiap PDF. Ganti tanpa perlu edit kode saat ada pergantian pejabat.</p>
      </div>

      <Card className="overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-teal-600 to-emerald-600" />
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 grid place-items-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>
            </div>
            <div>
              <CardTitle>Pihak Pertama</CardTitle>
              <CardDescription>Penyerah barang — tampil di blok tanda tangan kiri</CardDescription>
            </div>
            <Badge variant="outline" className="ml-auto">Wajib</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Nama Lengkap + Gelar</Label>
            <Input value={form.party1Name} onChange={(e) => setForm({ ...form, party1Name: e.target.value })} placeholder="Muhammad Fadli Farham, S.Tr.Kom." className="mt-1.5" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>NIP</Label>
              <Input value={form.party1Nip} onChange={(e) => setForm({ ...form, party1Nip: e.target.value })} placeholder="19980416 202506 1 003" className="mt-1.5" />
            </div>
            <div>
              <Label>Pangkat / Golongan</Label>
              <Input value={form.party1RankGroup} onChange={(e) => setForm({ ...form, party1RankGroup: e.target.value })} placeholder="Penata Muda / IIIa" className="mt-1.5" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <div className="h-1 w-full bg-slate-900" />
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-slate-100 text-slate-700 grid place-items-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
            </div>
            <div>
              <CardTitle>Kepala Puskesmas</CardTitle>
              <CardDescription>“Mengetahui” — approver di bawah tanda tangan</CardDescription>
            </div>
            <Badge variant="outline" className="ml-auto">Wajib</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Nama</Label>
            <Input value={form.headName} onChange={(e) => setForm({ ...form, headName: e.target.value })} placeholder="H. Abdullah, S.KM." className="mt-1.5" />
          </div>
          <div>
            <Label>NIP</Label>
            <Input value={form.headNip} onChange={(e) => setForm({ ...form, headNip: e.target.value })} placeholder="19690704 198903 1 005" className="mt-1.5" />
          </div>
          <div className="flex items-center gap-3 pt-2">
            <Button variant="teal" onClick={save} disabled={saving} className="min-w-[140px]">{saving ? "Menyimpan…" : "Simpan Pengaturan"}</Button>
            {msg && <span className="text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">{msg}</span>}
          </div>
        </CardContent>
      </Card>

      <Card className="p-4 bg-slate-50 border-dashed">
        <div className="text-xs text-slate-500 leading-relaxed">
          <b>Catatan:</b> Perubahan di sini langsung berlaku untuk PDF berikutnya. Surat yang sudah diterbitkan tidak ikut berubah (nama di-snapshot saat create, PRD §5.3).
        </div>
      </Card>
    </div>
  );
}
