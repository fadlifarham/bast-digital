import { getIndoDayName, getIndoMonthName, terbilang, toRoman } from "../numbering-utils";
import fs from "fs";
import path from "path";

let logoCache: string | null = null;
function getLogoBase64(): string {
  if (logoCache) return logoCache;
  try {
    const p = path.join(process.cwd(), "templates", "image.png");
    if (fs.existsSync(p)) {
      const b64 = fs.readFileSync(p).toString("base64");
      logoCache = `data:image/png;base64,${b64}`;
      return logoCache;
    }
  } catch {}
  return "";
}

export type PdfData = {
  letterNumber: string;
  unit: string;
  documentDate: Date;
  party1Name: string;
  party1Nip: string;
  party1RankGroup: string;
  employeeName: string;
  employeeNip: string;
  employeeRankGroup: string;
  headName: string;
  headNip: string;
  category: "ALKES" | "OBAT";
  items: {
    productName: string;
    procurementYear: number;
    quantity: number;
    unit: string;
    fundingSource: string;
    remarks?: string | null;
  }[];
};

function distinctClauses(items: PdfData["items"], category: string): string[] {
  const map = new Map<string, { year: number; source: string }>();
  for (const it of items) {
    const k = `${it.procurementYear}::${it.fundingSource}`;
    if (!map.has(k)) map.set(k, { year: it.procurementYear, source: it.fundingSource });
  }
  const catWord = category === "ALKES" ? "Alat Kesehatan" : "Obat";
  return Array.from(map.values()).map(
    (v) => `${catWord} tahun anggaran ${v.year} melalui ${v.source}`
  );
}

export function renderBastHtml(data: PdfData): string {
  const d = data.documentDate;
  const dayName = getIndoDayName(d);
  const dayNum = d.getDate();
  const daySpell = terbilang(dayNum);
  const monthName = getIndoMonthName(d.getMonth() + 1);
  const yearNum = d.getFullYear();
  const yearSpell = terbilang(yearNum);
  const roman = toRoman(d.getMonth() + 1); // for reference only, number already built
  const clauses = distinctClauses(data.items, data.category);

  const narrative =
    clauses.length === 1
      ? clauses[0]
      : clauses.join(" ; ");

  const logo = getLogoBase64();

  const kopHtml = `
  <div class="kop">
    <table style="width:100%; border-collapse: collapse;">
      <tr>
        <td style="width: 78px; vertical-align: middle; text-align: center; padding-right: 8px;">
          ${logo ? `<img src="${logo}" style="width: 68px; height: 68px; object-fit: contain;" />` : ""}
        </td>
        <td style="vertical-align: middle; text-align: center;">
          <div style="font-size: 13pt; font-weight: bold; letter-spacing: 0.5px; line-height: 1.1;">DINAS KESEHATAN KOTA BIMA</div>
          <div style="font-size: 14pt; font-weight: bold; letter-spacing: 0.6px; line-height: 1.1;">PUSKESMAS RASANAE TIMUR</div>
          <div style="font-size: 7.5pt; line-height: 1.2; margin-top: 2px;">Jln. Lintas Bima – Sape. Kel. Kodo Kec. Rasanae Timur – Kota Bima</div>
        </td>
        <td style="width: 78px;"></td>
      </tr>
    </table>
    <div style="border-top: 2.5px solid #000; margin-top: 6px; margin-bottom: 1px;"></div>
    <div style="border-top: 0.7px solid #000;"></div>
    ${data.unit ? `<div style="text-align:center; font-size: 10pt; font-weight: bold; text-transform: uppercase; letter-spacing: 0.6px; margin-top: 8px;">${escapeHtml(data.unit)}</div>` : ""}
  </div>`;

  const rows = data.items
    .map(
      (it, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>${escapeHtml(it.productName)}</td>
        <td style="text-align:center;">${it.procurementYear}</td>
        <td style="text-align:center;">${it.quantity}</td>
        <td style="text-align:center;">${escapeHtml(it.unit)}</td>
        <td>${escapeHtml(it.remarks ?? "")}</td>
      </tr>`
    )
    .join("");

  // Inline CSS to mimic docx: A4 with margins, simple fonts
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<style>
  @page { size: A4; margin: 1.8cm 1.9cm 1.8cm 1.9cm; }
  body { font-family: "Times New Roman", Times, serif; font-size: 11pt; line-height: 1.4; color: #000; }
  .kop { margin-bottom: 10px; }
  .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 12px; }
  .header .unit { font-size: 13pt; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; }
  .header .sub { font-size: 9pt; }
  .title { text-align: center; font-weight: bold; font-size: 12.5pt; text-decoration: underline; margin: 14px 0 4px 0; letter-spacing: 0.3px; }
  .nomor { text-align: center; margin-bottom: 12px; font-size: 10.5pt; }
  .opening { text-align: justify; margin: 10px 0; }
  .party { margin: 10px 0; }
  .party .label { font-weight: bold; }
  .party table { width: 100%; border-collapse: collapse; }
  .party td { padding: 1px 6px; vertical-align: top; }
  .narrative { text-align: justify; margin: 10px 0; }
  .signatures { display: flex; justify-content: space-between; margin-top: 28px; }
  .sig { text-align: center; width: 45%; }
  .lampiran-title { text-align: center; font-weight: bold; margin: 16px 0 8px 0; }
  table.items { width: 100%; border-collapse: collapse; margin-top: 8px; }
  table.items th, table.items td { border: 1px solid #000; padding: 4px 6px; font-size: 10pt; }
  table.items th { background: #f0f0f0; text-align: center; }
  .footer { margin-top: 24px; text-align: center; font-size: 9pt; color: #555; }
</style>
</head>
<body>
  ${kopHtml}
  <div class="title">BERITA ACARA SERAH TERIMA BARANG</div>
  <div class="nomor">Nomor: ${escapeHtml(data.letterNumber)}</div>

  <div class="opening">
    Pada hari ini <b>${escapeHtml(dayName)}</b> tanggal <b>${dayNum}</b> (<i>${escapeHtml(daySpell)}</i>)
    bulan <b>${escapeHtml(monthName)}</b> tahun <b>${yearNum}</b> (<i>${escapeHtml(yearSpell)}</i>),
    kami yang bertanda tangan di bawah ini:
  </div>

  <div class="party">
    <div class="label">PIHAK PERTAMA:</div>
    <table>
      <tr><td style="width:160px;">Nama</td><td>: ${escapeHtml(data.party1Name)}</td></tr>
      <tr><td>NIP</td><td>: ${escapeHtml(data.party1Nip)}</td></tr>
      <tr><td>Pangkat/Gol</td><td>: ${escapeHtml(data.party1RankGroup)}</td></tr>
    </table>
  </div>

  <div class="party">
    <div class="label">PIHAK KEDUA:</div>
    <table>
      <tr><td style="width:160px;">Nama</td><td>: ${escapeHtml(data.employeeName)}</td></tr>
      <tr><td>NIP</td><td>: ${escapeHtml(data.employeeNip)}</td></tr>
      <tr><td>Pangkat/Gol</td><td>: ${escapeHtml(data.employeeRankGroup)}</td></tr>
    </table>
  </div>

  <div class="narrative">
    Dengan ini <b>PIHAK PERTAMA</b> menyerahkan <b>${escapeHtml(narrative)}</b> kepada <b>PIHAK KEDUA</b>
    dalam keadaan baik dan lengkap untuk dipergunakan sesuai tugas dan fungsi.
    Berita acara ini dibuat untuk dipergunakan sebagaimana mestinya.
  </div>

  <div class="signatures">
    <div class="sig">
      <div>PIHAK KEDUA,</div>
      <br/><br/><br/>
      <div style="font-weight:bold; text-decoration: underline;">${escapeHtml(data.employeeName)}</div>
      <div>NIP. ${escapeHtml(data.employeeNip)}</div>
    </div>
    <div class="sig">
      <div>PIHAK PERTAMA,</div>
      <br/><br/><br/>
      <div style="font-weight:bold; text-decoration: underline;">${escapeHtml(data.party1Name)}</div>
      <div>NIP. ${escapeHtml(data.party1Nip)}</div>
    </div>
  </div>

  <div style="text-align:center; margin-top:28px;">
    <div>Mengetahui,</div>
    <div>Kepala Puskesmas Rasanae Timur</div>
    <br/><br/><br/>
    <div style="font-weight:bold; text-decoration: underline;">${escapeHtml(data.headName)}</div>
    <div>NIP. ${escapeHtml(data.headNip)}</div>
  </div>

  <div style="page-break-before: always;"></div>

  ${kopHtml}
  <div style="text-align:center; margin-top: 2px; margin-bottom: 10px; font-size: 9pt; letter-spacing: 0.4px;">LAMPIRAN — BERITA ACARA SERAH TERIMA BARANG</div>
  <div class="nomor">Nomor: ${escapeHtml(data.letterNumber)}</div>
  <div class="lampiran-title">DAFTAR BARANG</div>

  <table class="items">
    <thead>
      <tr>
        <th style="width:40px;">No.</th>
        <th>Nama Barang</th>
        <th style="width:80px;">Tahun</th>
        <th style="width:70px;">Jumlah</th>
        <th style="width:70px;">Satuan</th>
        <th>Keterangan</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>

  <div class="signatures" style="margin-top: 28px;">
    <div class="sig">
      <div>PIHAK KEDUA,</div>
      <br/><br/><br/>
      <div style="font-weight:bold; text-decoration: underline;">${escapeHtml(data.employeeName)}</div>
    </div>
    <div class="sig">
      <div>PIHAK PERTAMA,</div>
      <br/><br/><br/>
      <div style="font-weight:bold; text-decoration: underline;">${escapeHtml(data.party1Name)}</div>
    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
