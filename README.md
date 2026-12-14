# BAST Digital — Berita Acara Serah Terima Barang

Web-based Letter Numbering & Handover Document Generator for UPTD Puskesmas Rasanae Timur.

> Stack: Next.js 16 App Router + TypeScript + Prisma + MySQL 8 (InnoDB) + Puppeteer HTML→PDF + Google Sheets API
> PRD: `BAST_Digital_PRD.md`, Plan: `PLAN.md`

## Features
- **Two creation modes:** Generate PDF (full BAST with items) and Number Only (reserve number only) — share same yearly sequence `400.7.5.5/{seq}/PKM-04/{roman_month}/ASET/{year}` with backdated insertion suffixes `.a`, `.b` (nomor sisipan) per PRD §6.
- **Transactional numbering:** `SELECT ... FOR UPDATE` + unique `(year, letterNumber)` prevents duplicates under concurrency.
- **PDF:** HTML template mirroring `templates/BAST_Sample.docx` → Puppeteer A4 PDF (2 pages incl. LAMPIRAN), stored `storage/pdfs/{id}.pdf`.
- **Registry:** Search by number/employee/product, filter by year/type/category/status/date, copy number, view/download PDF, void.
- **Roster:** Google Sheets `master_pegawai!A2:D` via `googleapis`, 5-min cache + `POST /api/employees/refresh`, stale fallback.
- **Settings:** Singleton `InstitutionSetting` for Pihak Pertama & Kepala Puskesmas.

## Quick Start (Internal Server)

```bash
# 1. DB
brew services start mysql
mysql -u root -ptoor -e "CREATE DATABASE IF NOT EXISTS bast_digital;"

# 2. Env
cp .env.example .env
# edit DATABASE_URL, GOOGLE_SHEETS_*; or place google.json at repo root

# 3. Install & migrate
npm install --legacy-peer-deps
npx prisma migrate dev
node -e "const {PrismaClient}=require('@prisma/client');const p=new PrismaClient();p.institutionSetting.create({data:{party1Name:'Muhammad Fadli Farham, S.Tr.Kom.',party1Nip:'19980416 202506 1 003',party1RankGroup:'Penata Muda / IIIa',headName:'H. Abdullah, S.KM.',headNip:'19690704 198903 1 005'}}).then(()=>p.\$disconnect())"

# 4. Dev
npm run dev
# http://localhost:3000

# 5. Build
npm run build && npm start
```

## API
- `POST /api/letters` — create (NUMBER_ONLY or GENERATE_PDF, Zod validated, transactional)
- `GET /api/letters?search&year&category&type&status&dateFrom&dateTo&page&pageSize`
- `GET /api/letters/:id`, `GET /api/letters/:id/pdf`, `PATCH /api/letters/:id/void`
- `GET /api/employees`, `POST /api/employees/refresh`
- `GET|PUT /api/settings/institution`

## Tests
```bash
npm test                # vitest unit (numbering 7-step PRD 6.5)
npm run build           # typecheck + build
```

## Deployment (Internal)
- `PDF_STORAGE_PATH` local volume `storage/pdfs` (mount persistent)
- Ensure `chromium` deps for Puppeteer (bundled). For Docker: `apt-get install chromium`.
- `.env` + `google.json` gitignored; set via env on server.
