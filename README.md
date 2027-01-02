# Pembangunan Masjid MAAR 3, Orchid Green Park

Situs untuk menjelaskan rencana renovasi total Masjid Muniroh Abdullah Ar-Rukban (MAAR) 3 di Orchid Green Park, Sawangan,
Depok, mengajak berdonasi, dan membuka catatan dana serta kemajuan pembangunannya. Disiapkan untuk
`pembangunan.masjidogp.or.id`.

> **Status: draf.** Kode dan isinya masih perlu ditinjau manusia sebelum dipublikasikan. Lihat "Sebelum situs dibuka".

| Halaman | Isi |
| --- | --- |
| `/` | Kebutuhan, desain, tahapan, kabar, anggaran (RAB), dana, cara donasi, profil, tanya jawab, lokasi |
| `/laporan` | Buku kas lengkap: dana masuk, dana keluar, rekap bulanan, pemakaian per kelompok RAB |
| `/kabar` | Kabar pembangunan dengan foto |
| `/admin` | Panitia: donasi, donatur, pengeluaran, kabar, tahapan, RAB, paket, isi halaman, rekening dan kontak, riwayat |

SvelteKit 3, Svelte 5, TypeScript, PostgreSQL 15. Rancangan teknis dan aturan datanya ada di [docs/spec.md](docs/spec.md).

## Menjalankan di komputer sendiri

Perlu Node.js 22.18 atau lebih baru dan Docker.

```sh
npm install
cp .env.example .env          # isi AUTH_SECRET dan ADMIN_EMAILS; SMTP boleh kosong
docker compose up -d --wait   # PostgreSQL khusus proyek ini, port 5434
npm run db:migrate            # buat tabel dan isi data awal dari proposal
npm run dev                   # http://localhost:5174
```

Isi `AUTH_SECRET` dengan hasil `openssl rand -base64 48`. `ADMIN_EMAILS` boleh alamat contoh seperti `admin@contoh.test`.

**Masuk ke admin di komputer sendiri:** buka <http://localhost:5174/admin>, tulis email yang ada di `ADMIN_EMAILS`, lalu lihat
terminal `npm run dev`. Tanpa SMTP, kode 6 angka tampil di sana sebagai `[dev] Kode masuk: ...`. Hanya berlaku pada mode dev.

```sh
npm run check    # periksa tipe
npm test         # butuh database lokal menyala; memakai skema sementara, data Anda tidak tersentuh
npm run build
```

`docker compose down` mematikan database dan menyimpan isinya. `docker compose down -v` menghapus isinya.

## Cara kerja angka dana

- Semua jumlah di halaman warga dihitung dari catatan donasi, pengeluaran, RAB, dan **saldo awal yang bertanggal**. Tidak ada
  total yang diketik.
- Saldo awal Rp62.796.802 berasal dari proposal, **per 9 Januari 2026**. Donasi sampai tanggal itu tidak dicatat lagi.
- Donasi dan pengeluaran tidak bisa dihapus, hanya dibatalkan dengan alasan. Setiap perubahan masuk ke Riwayat.
- Nama donatur tampil sebagai "Hamba Allah" kecuali izinnya dicatat. Kontak donatur tidak pernah dikirim ke halaman warga.
- Nomor rekening baru tampil setelah dua langkah: simpan nomornya, cocokkan yang tersimpan dengan buku rekening, lalu centang dan
  simpan lagi. Mengubah nomor, nama, atau bank menyembunyikannya kembali.
- Perubahan tampil di halaman warga dalam sekitar 1 menit. Foto yang ditarik bisa masih tersimpan di CDN sampai 1 jam.

## Memasang di Vercel

1. **Proyek.** Impor repo ini di Vercel. Framework terdeteksi sebagai SvelteKit.
2. **Database.** Buat PostgreSQL (misalnya Neon), wilayah Singapura. Pakai alamat *pooled*. Nyalakan cadangan otomatis:
   catatan dana dan foto tersimpan di sini.
3. **Email pengirim.** Akun Gmail milik DKM dengan Verifikasi 2 Langkah dan App Password.
4. **Environment Variables**, untuk Production saja: `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_EMAILS` (2-3 orang, dipisah koma),
   `SMTP_USER`, `SMTP_PASS`. Penjelasannya ada di [.env.example](.env.example).
5. **Isi awal.** Jalankan sekali dari komputer: `DATABASE_URL='...' npm run db:migrate`. Aman diulang.
6. **Domain.** Tambahkan `pembangunan.masjidogp.or.id` di Vercel, lalu masukkan data CNAME yang ditampilkan ke pengelolaan DNS.
   Tautan berbagi dan `og:image` mengikuti alamat yang dibuka, jadi kode tidak perlu diubah. Setelah domain aktif, alihkan
   alamat `vercel.app` ke domain itu di Vercel supaya hanya ada satu alamat kanonis.
7. Buka `/admin`, masuk, lalu selesaikan daftar di Ringkasan.

Menambah atau mencabut admin: ubah `ADMIN_EMAILS`, lalu deploy ulang. Setelah `db/schema.sql` berubah, jalankan
`npm run db:migrate` ke database Production sebelum deploy.

**Mengubah tabel yang sudah ada:** `create table if not exists` tidak menambah kolom ke tabel lama. Tulis juga
`alter table ... add column if not exists ...` di `db/schema.sql`, seperti petunjuk di awal berkas itu.

## Bahasa

Halaman warga tersedia dalam empat bahasa: Indonesia di alamat biasa, Inggris (AS) di `/en`, Belanda di `/nl`, dan Arab di `/ar`
(kanan ke kiri). `/admin` dan isi kabar hanya berbahasa Indonesia.

- Terjemahan ada di `src/lib/terjemahan/{en,nl,ar}.ts`. Kuncinya adalah tulisan Indonesia yang **persis sama**, per paragraf.
- **Bila admin mengubah isi halaman, RAB, paket, atau tahapan, tulisan itu tampil dalam bahasa Indonesia di semua bahasa** sampai
  kuncinya diperbarui. Ini disengaja: terjemahan lama yang sudah tidak sesuai lebih berbahaya daripada yang belum ada.
- Tulisan baru di komponen ditulis `t('...')`. `npm test` gagal bila ada yang belum diterjemahkan.
- Jumlah uang untuk pembaca luar negeri ditulis `IDR`. Tidak ada konversi mata uang, karena kursnya berubah.
- Menambah bahasa: satu baris di `BAHASA`, awalan di `pisahBahasa`, satuan di `buatFormat`, dan satu berkas kamus.

## Analitik (Google Analytics lewat Firebase)

Hanya halaman warga di `pembangunan.masjidogp.or.id` yang dihitung. Admin, komputer sendiri, dan pratinjau Vercel tidak.
Semua acara membawa `content_type` dan `content_id`; kodenya di `src/lib/analitik.ts` dan `src/lib/components/publik/Analitik.svelte`.

| Acara | Kapan | Contoh `content_id` |
| --- | --- | --- |
| `page_view` | Halaman dibuka | |
| `section_view` | Bagian berada di tengah layar minimal 2 detik | `anggaran`, `donasi`, `buku-kas` |
| `select_content` | Tanya jawab, RAB, atau tahapan dibuka; gambar, saringan, atau kontak ditekan | judul pertanyaan, `denah-1` |
| `donation_cta` | Tombol ajakan donasi ditekan | `hero`, `bilah-ponsel`, `kabar` |
| `donation_intent` | Salin rekening, Kitabisa, paket, atau konfirmasi WhatsApp ditekan | `salin-rekening`, `paket: Wakaf Karpet` |
| `share` | Tombol bagikan ditekan | `/kabar/...` |

Untuk mencatat elemen baru, beri `data-lacak="jenis" data-konten="isi"`. **Jangan** isi dengan nama orang, nomor telepon, atau
nomor rekening. `donation_intent` adalah niat, bukan donasi yang diterima; angka donasi tetap dari buku kas.

## Sebelum situs dibuka

- [ ] Bendahara mengisi nomor rekening dan QRIS, lalu mencocokkannya dengan buku rekening.
- [ ] Bendahara mencatat donasi dan pengeluaran sesudah 9 Januari 2026.
- [ ] Panitia mengisi kontak WhatsApp yang boleh dilihat umum.
- [ ] Panitia memastikan kedua galang dana Kitabisa masih aktif; sembunyikan yang sudah berakhir.
- [ ] Panitia mengisi tanggal peletakan batu pertama bila sudah terlaksana, dan status tiap tahap.
- [ ] DKM memeriksa kutipan ayat dan hadits, termasuk sumber hadits di bagian donasi.
- [ ] Penutur asli memeriksa terjemahan Arab, Belanda, dan Inggris.
- [ ] DKM memastikan ejaan Arab nama masjid (sekarang `مسجد منيرة عبدالله الركبان`) dengan dokumen wakaf.
- [ ] DKM memeriksa kutipan pada bahasa lain: versi Arab memakai teks asli Sahih Muslim 533 dan Abu Dawud 3535, bukan terjemahan balik.
- [ ] Bendahara menyiapkan data transfer internasional (BIC/SWIFT, alamat bank), dan pengurus memeriksa aturan penerimaan dana luar negeri.
- [ ] DKM menyetujui pemakaian foto jamaah dan gambar desain di situs dan di repo publik ini.

## Yang perlu diputuskan

| Keputusan | Yang dipakai sekarang | Pilihan lain |
| --- | --- | --- |
| Peran admin | Satu peran, semua admin bisa mengubah semuanya | Pisahkan bendahara dan pengelola isi |
| Tempat foto | Di PostgreSQL, sudah diperkecil | Penyimpanan objek, bila foto sudah ratusan |
| Pengeluaran sebelum saldo awal | Boleh dicatat dan mengurangi saldo | Tolak, bila Rp62.796.802 sudah dikurangi pengeluaran |
| Dana Kitabisa di saldo awal | Belum diketahui apakah sudah termasuk dalam Rp62.796.802 | Bila sudah termasuk, jangan catat lagi pencairannya |
| Laporan lama panitia (tautan s.id di proposal) | Tetap ditautkan sebagai "situs lain" | Lepas tautannya supaya hanya ada satu sumber angka |
| Nama donatur di Riwayat setelah donatur dihapus | Tetap ada, hanya terlihat admin | Ikut disamarkan |

## Repo ini publik

Jangan commit `.env`, hasil ekspor CSV, cadangan database, nomor rekening, nomor telepon, atau data donatur. Semua itu hanya
diisi lewat halaman admin. Contoh data di `tests/` sepenuhnya rekaan.

## Sumber gambar

- `static/desain/`: gambar desain Wasath Architect, dipotong per tampilan.
- `static/foto/hero-*` dan `static/og.jpg`: ilustrasi sampul proposal. Tulisan nama di fasadnya cacat pada berkas asli, jadi
  panel itu diganti dengan panel dari gambar arsitek (halaman A.11).
- `static/foto/jamaah-luar-*`, `static/foto/masjid-sekarang-*`: foto dari proposal; yang kedua dipotong.
- `static/logo-dkm.png`: logo DKM.
