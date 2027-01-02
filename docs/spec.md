# Spec: Pembangunan Masjid MAAR 3 (landing page + admin)

Status: **draft — requires human review. Not approved.** Written 28 December 2026 and built in the same session; the decisions at the end are open for review.

Source of facts: `proposal-maar-ogp.pdf` (16 January 2026) and 13 architect drawings. Nothing newer was supplied.

## 1. Scope

| In | Out |
| --- | --- |
| Public landing page, full ledger page, progress updates | Payment gateway, donor accounts |
| Admin: donations, donors, expenses, updates + photos, phases, RAB, packages, content, settings, audit trail | Separate admin roles, receipt scans, donation receipts (kwitansi), in-kind donations |

Stack: SvelteKit 3, Svelte 5 runes, TypeScript, PostgreSQL 15 through `postgres`, `sharp`, `nodemailer`, Vercel adapter. Same stack and patterns as the sibling `ramadhan-ogp`.

## 2. Rules that must always hold

1. **One source for money.** Every public total is computed in SQL from `donations`, `expenses`, `budget_items` and the dated opening balance. No total is typed by hand.
2. `collected = opening.amount + sum(donations not voided)`, every place that shows `collected` shows `collectedAsOf` (latest donation or opening date; expenses do not move it), `balance = collected - sum(expenses not voided)`, `shortfall = max(0, target - collected)`, `target = sum(budget_items)`.
3. A donation dated on or before `opening.asOf` is refused (it is already inside the opening balance). Changing `opening.asOf` to a date on/after an existing non-voided donation is refused.
4. Money rows are never deleted. They are voided with a reason and stay in the admin list and history.
5. A donor name is public only if `donor.consent_public` and not `donation.hide_name`. Otherwise the public label is `Hamba Allah`. Donor contact, address, notes, ids, references, vendors and admin emails never leave `/admin`.
6. Account number and QRIS are public only if `accountVerified` is true. If number, bank or name changes, the server stores it as unverified whatever the box says; the admin checks the saved number and verifies in a second save. A new QRIS needs a fresh tick with its upload.
7. No progress is stated until an admin sets it. Phases start as `rencana`.
8. Every admin load and action calls `requireAdmin(locals)`; the hook is the first gate. All input is parsed in `src/lib/validate.ts`.
9. Optimistic concurrency: each editable row has `version`; a stale save returns 409 and changes nothing.
10. Every change writes `history` in the same transaction. Donor contact values are not copied into `history`; only the names of the changed fields are.

## 3. Data model

```mermaid
erDiagram
  donors ||--o{ donations : gives
  packages |o--o{ donations : "chosen for"
  budget_groups ||--o{ budget_items : contains
  budget_groups |o--o{ expenses : "charged to"
  phases |o--o{ updates : about
  updates ||--o{ update_photos : shows
  media ||--o{ update_photos : used
```

`settings(key 'konten'|'donasi', data jsonb, version)`, `media(id, large bytea, small bytea, width, height)`, `login_codes`, `sessions`, `history(at, email, action, label, before, after)`. Money is `bigint` rupiah with `check (amount > 0)`; dates are `date`.

Photos are stored in PostgreSQL after `sharp` re-encodes them to WebP (max 1600 px and 640 px). Re-encoding strips EXIF/GPS and rejects anything that is not JPEG, PNG or WebP.

## 4. Routes and contract

Types are in `src/lib/types.ts`. All form actions return `ActionResult` (`{ saved, message, errors }`) through `fail(...)` or directly; `errors` keys are field names. "→" means a 303 redirect.

### Public

| Route | `data` | Notes |
| --- | --- | --- |
| `/` | `{ site: PublicSite }` | `latest`: 8 rows; `updates`: 3 newest published |
| `/laporan?jenis=masuk\|keluar&hal=n` | `{ funds: FundSummary \| null, budget: BudgetGroup[], ledger: Paged<LedgerRow>, jenis: ''\|'masuk'\|'keluar' }` | 50 rows a page, newest first |
| `/kabar?hal=n` | `{ updates: Paged<UpdateSummary> }` | 12 a page |
| `/kabar/[slug]` | `{ update: UpdateDetail }` | 404 if unpublished |
| `/media/[id]/[size]` | WebP bytes, `size` = `besar`\|`kecil` | only media in a published update, or the verified QRIS; shared cache 1 hour |
| `/robots.txt`, `/sitemap.xml` | text | `/admin` disallowed |

`Picture.src` = `/media/<id>/besar`, `srcSmall` = `/media/<id>/kecil`. Admin previews use `/admin/media/<id>`.
Public pages: `cache-control: public, max-age=0, s-maxage=30, stale-while-revalidate=30`; `no-store` when the database failed.

Languages: the public pages also exist under `/en`, `/nl` and `/ar` (`src/hooks.ts` reroutes them to the same routes; anything else under a prefix, including `/admin`, is 404). `src/routes/+layout.ts` loads only that language's dictionary; `t()` in `src/lib/terjemah.ts` looks up the exact Indonesian text and falls back to it. `<html lang dir>` is written in `hooks.server.ts`. Pages carry `hreflang` links; `/kabar/[slug]` has Indonesian content only, so its canonical is the Indonesian address. Other languages use `static/og.jpg` as share image, because the generated cards contain Indonesian text. Donor names are never looked up in the dictionary.

### Admin

| Route | `data` | Actions and fields |
| --- | --- | --- |
| `+layout` | `{ admin: string \| null }` | |
| `/admin/masuk` | `{ ready, waiting }` | `kirim(email)`, `periksa(kode)`, `ulang` — return `{ message }` |
| `/admin` | `{ funds: FundSummary, todo: { key: string, text: string, href: string }[], recent: HistoryRow[] }` | `keluar` → `/admin/masuk` |
| `/admin/donasi?cari&bulan=YYYY-MM&cara&status=batal&hal` | `{ list: PagedMoney<Donation>, filter: { cari, bulan, cara, status } }` | |
| `/admin/donasi/ekspor` | CSV of the same filter | formula-escaped, no contact columns |
| `/admin/donasi/[id]` (`baru`) | `{ isNew, donation: Donation, donors: { id, name, publicLabel }[], packages: { id, name }[], openingAsOf: string, today: string }` | `simpan(id, version, receivedOn, amount, channel, donorId, newDonorName, packageId, reference, note, hideName)`, `batalkan(version, voidReason)`, `pulihkan(version)` → `/admin/donasi?tersimpan=1` |
| `/admin/donatur?cari&hal` | `{ list: Paged<Donor>, cari }` | |
| `/admin/donatur/[id]` (`baru`) | `{ isNew, donor: Donor, donations: Donation[] }` | `simpan(version, name, publicName, consentPublic, consentNote, phone, email, address, note)`, `hapus(version)` → `/admin/donatur?tersimpan=1` |
| `/admin/pengeluaran?cari&bulan&kelompok&status=batal&hal` | `{ list: PagedMoney<Expense>, filter: { cari, bulan, kelompok, status }, groups: { id, title }[] }` | |
| `/admin/pengeluaran/[id]` (`baru`) | `{ isNew, expense: Expense, groups: { id, title }[], today }` | `simpan(id, version, spentOn, amount, description, budgetGroupId, vendor, reference, note)`, `batalkan`, `pulihkan` → `/admin/pengeluaran?tersimpan=1` |
| `/admin/kabar?hal` | `{ list: Paged<ProjectUpdate> }` | |
| `/admin/kabar/[id]` (`baru`) | `{ isNew, update: ProjectUpdate, phases: { id, title }[], today }` | `simpan(version, title, date, phaseId, body, published)` new → `/admin/kabar/<id>?tersimpan=1`, existing stays; `foto(files 'foto' multiple, alt)`, `ubahFoto(mediaId, alt)`, `hapusFoto(mediaId)`, `hapus(version)` → `/admin/kabar?tersimpan=1` |
| `/admin/pembangunan` | `{ phases: Versioned<Phase>[] }` | `simpan(id, version, title, monthStart, monthEnd, items (one per line), goal, status, progress, startedOn, finishedOn, note)` |
| `/admin/rab` | `{ groups: Versioned<BudgetGroup>[], total: number }` | `simpan(id ('' = new), version, code, title, note, itemCode[], itemLabel[], itemAmount[])`, `hapus(id, version)` refused if it has expenses |
| `/admin/paket` | `{ packages: PackageAdmin[] }` | `simpan(id ('' = new), version, name, price, unit, description, active)`, `hapus(id, version)` refused if used by a donation |
| `/admin/konten` | `{ content: SiteContent, version }` | `simpan(version, notice, heroTitle, heroLead, need, capacityNow, capacityNew, families, verseText, verseSource, hadithBuildText, hadithBuildSource, hadithTrustText, hadithTrustSource, goalTitle[], goalBody[], groundbreakingPlan, groundbreakingActual, profile, legal, activities, reporting (one per line), faqQ[], faqA[], address, mapsUrl, reportUrl)` |
| `/admin/pengaturan` | `{ donation: DonationSettings, version, qrisPreview: string \| null }` | `simpan(version, bank, accountName, accountNumber, accountVerified, kitabisaLabel[], kitabisaUrl[], kitabisaActive[] (one 'ya'/'tidak' per row), contactName[], contactRole[], contactPhone[], confirmMessage, openingAmount, openingAsOf, openingSource)`, `qris(version, file 'qris', accountVerified)`, `hapusQris(version)` |
| `/admin/riwayat?hal` | `{ list: Paged<HistoryRow> }` | |

Field conventions: money accepts `1.500.000` or `Rp1.500.000`; checkboxes post `on`; repeated rows post parallel arrays and fully empty rows are ignored; for non-create actions on pages without `[id]`, `errors` and the row id are returned as `{ ..., id }` so the UI can place the message on the right card.
Donations and expenses carry a server-generated `id` in the form, so a double submit is stored once.

## 5. Security

Email code login (sibling pattern: HMAC-hashed codes, 10 min, 5 attempts, limits per email and IP together, 30 codes a day per email from all IPs, and a limit per IP, same reply for unknown emails), HttpOnly session cookie scoped to `/admin`, SvelteKit origin check for CSRF, hash CSP whose only third-party origins are the Google Analytics ones on public pages (none on `/admin`), `x-frame-options: DENY`, parameterized SQL only, `no-store` + `noindex` on admin. Bank/QRIS changes email all admins.

## 6. Design

Identity comes from the building: white concrete slabs, black *roster* (breeze-block) screens, brick, climbing plants. Tokens in `src/app.css`. One family, Archivo, with stretched headings. Signature element: the **dinding roster**, a block wall where one block is Rp10 juta of the RAB (238 blocks) and blocks fill with brick as funds are collected. It is honest at a glance and works without JavaScript.

## 7. Decisions needed

See the project README, section "Yang perlu diputuskan".

## Share previews (Open Graph)

Every public page has its own generated 1200 x 630 JPEG: `/bagikan/{beranda,laporan,kabar}.jpg` and `/kabar/[slug]/bagikan.jpg` (`src/lib/server/kartu*.ts`). The address carries `?v=<hash of the content>`, so changed content gets a new image; any other `v` redirects to the current one. Fund figures appear only with their date. Unpublished updates return 404. Error pages use `static/og.jpg`; admin pages have no preview.
