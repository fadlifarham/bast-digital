# Implementation Plan — BAST Digital

> Source PRD: `BAST_Digital_PRD.md` v1.0 (3 Sep 2026)
> Stack: Next.js 14+ App Router + TypeScript + Prisma + MySQL 8 (InnoDB) + Puppeteer HTML→PDF + Google Sheets API
> Mode: Single-user internal tool, no auth (PRD §3)

## 1. Overview

Web app to digitize Berita Acara Serah Terima Barang (BAST) for UPTD Puskesmas Rasanae Timur.
Goals: <1min letter-number registration, gapless auditable yearly sequence with backdated insertion suffixes (nomor sisipan), PDF identical to `templates/BAST_Sample.docx`, searchable registry with copy/download.

Success metrics per PRD §1.4: 0 duplicates, <2min create, 100% backdate handled, pixel parity.

## 2. Architecture Decisions

| Decision | Choice | Notes / PRD Ref |
|---|---|---|
| Framework | Next.js 15 (App Router), TypeScript, Tailwind + shadcn/ui | PRD §4 |
| DB | MySQL 8 InnoDB `localhost:3306` user `root`/`toor` DB `bast_digital` via Prisma | Transaction row-locking §6.6, SERIALIZABLE not needed; `SELECT ... FOR UPDATE` on per-year lock or `MAX(... ) FOR UPDATE` + unique `(year,letterNumber)` |
| PDF | HTML template → Puppeteer `chromium --print` | User Q2; template HTML mirrors docx tokens §8.1; abstraction `lib/pdf/generator.ts` allows future docxtemplater swap |
| Employee roster | `googleapis` Sheets v4 `spreadsheets.values.get`, range `master_pegawai!A2:D`, sheet ID `11mSlv...2ayk` | PRD §5.6; server-only, 5-min cache + `POST /api/employees/refresh`, stale fallback |
| Storage | Local `storage/pdfs/{id}.pdf` (internal server Q4), streamed via `GET /api/letters/:id/pdf` | Abstracted `lib/storage.ts` for future S3 |
| Validation | Zod shared `lib/validators.ts`, validate at API boundary only | PRD §4 |
| Numbering | Pure `lib/numbering.ts` + transactional `lib/letter-service.ts` | PRD §6 most critical |

## 3. Project Structure

```
app/
  layout.tsx, page.tsx               # Letter List home §10.1
  create/page.tsx                    # Type chooser §10.2 + forms §10.3/10.4
  api/letters/route.ts               # POST create, GET list
  api/letters/[id]/route.ts          # GET detail
  api/letters/[id]/pdf/route.ts      # GET stream PDF
  api/letters/[id]/void/route.ts     # PATCH void
  api/employees/route.ts             # GET roster
  api/employees/refresh/route.ts     # POST refresh
  api/settings/institution/route.ts  # GET|PUT
  settings/page.tsx                  # Institution settings §10.6
components/ui/*                      # shadcn: button, input, select, dialog, table, badge
lib/
  db.ts                              # Prisma singleton
  numbering.ts                       # pure algorithm §6.4
  numbering-utils.ts                 # toRoman, terbilang, indoDay/Month
  letter-service.ts                  # transactional create
  google-sheets.ts                   # Sheets fetch + cache
  validators.ts                      # Zod schemas
  pdf/generator.ts                   # HTML → Puppeteer
  pdf/template.ts                    # HTML template
  storage.ts
prisma/schema.prisma
templates/BAST_Sample.docx           # canonical asset
storage/pdfs/                        # generated PDFs (gitignored)
```

## 4. Data Model (Prisma)

```prisma
model InstitutionSetting { id String @id @default(cuid()); party1Name, party1Nip, party1RankGroup, headName, headNip }
model Letter { id String @id @default(cuid()); type Type; documentDate DateTime; letterNumber String; baseSequence Int; suffix String?; year Int; category Category?; employeeName String?; employeeNip String?; employeeRankGroup String?; unit String?; pdfFileUrl String?; status Status @default(ACTIVE); createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; items LetterItem[]
  @@unique([year, letterNumber]) @@index([year]) @@index([documentDate]) }
model LetterItem { id String @id @default(cuid()); letterId String; letter Letter @relation(fields:[letterId], references:[id], onDelete:Cascade); lineNo Int; productName String; procurementYear Int; quantity Decimal; unit String; fundingSource String; remarks String? }
enum Type { GENERATE_PDF NUMBER_ONLY } enum Category { ALKES OBAT } enum Status { ACTIVE VOID }
```

Employee roster external: snapshotted onto Letter at creation; not a FK.

## 5. Letter Numbering Logic (§6)

Format: `400.7.5.5/{seq}/PKM-04/{roman_month}/ASET/{year}` where `seq` is `base` or `base.suffix(a,b,c...)`.

- Scope per `year(documentDate)`, both types share sequence, VOID numbers never reused.
- Rule 1 (forward): if `documentDate >= max(documentDate)` in year → `base = MAX(baseSequence)+1`, `suffix=null`.
- Rule 2 (backdated): if strictly earlier than latest → exact-date match? base = that letter's base else nearest prior date's base; suffix = next alphabet after count of existing suffixed siblings on that base (`a`→`b`→...→`z`, then `aa` if needed).
- Boundary: same-day as latest → Rule 1 (plain increment), never suffix.
- Edge: before first letter → no prior → `base=1` with suffix if base 1 exists else plain 1 (configurable, tested).
- Concurrency: `$transaction` with `SELECT MAX(baseSequence) ... FOR UPDATE` or advisory lock row `LetterYearLock(year PK)` + `FOR UPDATE`; unique constraint as last defense.
- Pure function signature: `generateLetterNumber(documentDate: Date, letters: {documentDate, baseSequence, suffix}[]) => {baseSequence, suffix, letterNumber}`.

Worked example §6.5 must pass unit tests.

## 6. API Design (Route Handlers + Zod)

| Method | Path | Purpose |
|---|---|---|
| POST | /api/letters | Create both types; runs numbering + PDF transaction |
| GET | /api/letters?search&year&category&type&status&dateFrom&dateTo&page&pageSize | List with pagination `{data, pagination}` |
| GET | /api/letters/:id | Detail incl items |
| GET | /api/letters/:id/pdf | Stream PDF (GENERATE_PDF only) |
| PATCH | /api/letters/:id/void | Set VOID |
| GET | /api/employees | Cached roster |
| POST | /api/employees/refresh | Force refresh Sheets |
| GET | /api/settings/institution | Get singleton |
| PUT | /api/settings/institution | Upsert |

Error format: `{error:{code,message,details}}` statuses 400/404/409/422/500.

## 7. PDF Generation (§8)

Tokens §8.1: `<letter number>`, unit header, indo day/date/spelling/month/year/terbilang, Pihak Pertama/ Kedua blocks, Kepala block, narrative clauses per distinct `(procurementYear,fundingSource)` + category word, product table, LAMPIRAN repeat.

Steps: `template.ts` generates HTML with inline CSS mimicking docx (A4, margins, Kop Surat); `generator.ts` launches `puppeteer.launch({args:['--no-sandbox']})`, `page.setContent(html, waitUntil:networkidle0)`, `page.pdf({format:'A4', printBackground:true})`, save to `storage/pdfs/`.

## 8. Google Sheets §5.6

- Env: `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_SHEETS_RANGE=master_pegawai!A2:D`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` (newline-escaped).
- Fallback: read `google.json` if env missing (dev).
- `valueRenderOption:FORMATTED_VALUE` to preserve NIP leading zeros as text.
- Cache: `lib/cache` 5-min TTL; on failure return last cache with `stale:true`.

## 9. Task Breakdown (Vertically Sliced, ≤5 files/task)

### Phase 0 — Scaffolding
- **0.1 Init Next.js + Deps** — `create-next-app`, `prisma`, `zod`, `googleapis`, `puppeteer`, `shadcn`, `.env`, `.gitignore`. Verify `npm run build`.
- **0.2 Prisma Schema & DB** — schema + migration `npx prisma migrate dev`, seed InstitutionSetting.
- **0.3 Utils** — `numbering-utils.ts` (toRoman, terbilang 0-9999, indoDay/Month) + unit tests.

### Phase 1 — Numbering (Risk-First)
- **1.1 Pure Numbering Service** — `numbering.ts` + `numbering.test.ts` covering §6.5 + acceptance 1-5 + edge before-first.
- **1.2 Transactional Create** — `letter-service.ts` + `POST /api/letters` with locking + unique constraint retry.
- **Checkpoint A:** Unit tests green, `curl POST` sequential & backdated suffix.

### Phase 2 — Reads & Settings
- **2.1 List/Detail/Void/PDF-stream APIs** — `GET/PATCH` handlers, include VOID in base lookup per §13 edge.
- **2.2 Institution Settings** — `GET|PUT /api/settings/institution` + `app/settings/page.tsx`.
- **2.3 Google Sheets** — `google-sheets.ts` + two employee routes, searchable select component.
- **Checkpoint B:** Registry shows seeded letters, copy number, filter works.

### Phase 3 — PDF
- **3.1 Generator** — `pdf/template.ts` + `pdf/generator.ts`.
- **3.2 Wire into Creation** — atomic PDF save + `pdfFileUrl`, failure rollback/clear error.

### Phase 4 — UI (frontend-ui-engineering)
- **4.1 List Home** — `app/page.tsx` table, search, filters, badges, void styling.
- **4.2 Create Type Chooser** — `app/create/page.tsx` cards §10.2.
- **4.3 Create Forms** — date, unit, employee select, category, dynamic product rows, Zod, success state.
- **4.4 Detail Panel** — sheet/dialog with copy, PDF preview/download, void action.
- **Checkpoint C:** E2E manual: create GENERATE_PDF & NUMBER_ONLY both appear, PDF opens.

### Phase 5 — Polish & Ship
- **5.1 Tests & Concurrency** — vitest/jest + concurrent `Promise.all` suffix test, pagination perf at 2k rows.
- **5.2 A11y/i18n/Deploy** — Bahasa UI, keyboard/a11y, `storage/pdfs` volume, README, `PLAN.md` done.

Dependencies: `0.1→0.2→0.3→1.1→1.2→2.1→2.2→2.3→3.1→3.2→4.1→4.2→4.3→4.4→5.1→5.2` — each phase leaves app buildable.

Estimated scope: S/M per task (≤5 files), total ~15 tasks, 2-3 increments per checkpoint.

## 10. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Concurrent duplicate numbers | Transaction lock + unique constraint retry; tested |
| Puppeteer chromium missing on server | `puppeteer` bundles chromium; internal server install deps, or switch to `puppeteer-core` + system chrome |
| Sheets quota/outage | Stale cache + staleness banner; never block creation |
| Before-first-letter edge §6.7 | Fallback suffix on base 1; unit-tested, confirm with stakeholder |
| VOID handling for nearest prior | Include VOID letters in prior lookup (not reuse number) |
| PDF drift from docx | Visual diff manual per release; keep docx as reference |

## 11. Validation & Acceptance (§14)

1. First letter of year → base 1 ✓ (1.1)
2. Same/after latest → next integer ✓ (1.1)
3. Backdated exact match → `.a` then `.b` ✓ (1.1)
4. Backdated no match → nearest prior base + suffix ✓ (1.1)
5. Roman/month/year from documentDate ✓ (utils)
6. GENERATE_PDF → PDF matches §8.1 ✓ (3.1)
7. NUMBER_ONLY → no PDF ✓ (2.1)
8. List copy vs view/download badges ✓ (4.1/4.4)
9. Concurrent never duplicate ✓ (1.2 + 5.1)

## 12. Environment

```
DATABASE_URL="mysql://root:toor@localhost:3306/bast_digital"
GOOGLE_SHEETS_SPREADSHEET_ID="11mSlvt8zQQgAK1bBycfB71EY6AOxyXhDe9dgTl-2ayk"
GOOGLE_SHEETS_RANGE="master_pegawai!A2:D"
GOOGLE_SERVICE_ACCOUNT_EMAIL="presence-calculation@uranus-267305.iam.gserviceaccount.com"
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
PDF_STORAGE_PATH="./storage/pdfs"
```

`google.json` present but gitignored; env preferred for deploy.

## 13. Verification Checklist

- [ ] Spec covers 6 core areas + boundaries
- [ ] `npm run build` + `npx tsc --noEmit` + `npm test` green per checkpoint
- [ ] Letter numbering unit tests (7-step + edges)
- [ ] API integration tests (create/list/void/pdf)
- [ ] Manual E2E: create both types, backdate, filter, copy, void, refresh roster

