/**
 * Isi awal, disalin dari "Proposal Renovasi Total Masjid MAAR 3" tanggal 16 Januari 2026.
 * Hanya dipakai sekali saat database pertama kali diisi, dan sebagai cadangan bila database tidak terbaca.
 * Nomor rekening, QRIS, dan nomor telepon sengaja kosong: diisi dan diverifikasi bendahara lewat halaman admin.
 */
import type { BudgetItem, DonationSettings, SiteContent } from './types.ts';

export const defaultContent: SiteContent = {
	notice: '',
	heroTitle: 'Bersama membangun rumah Allah di Orchid Green Park',
	heroLead:
		'Masjid Muniroh Abdullah Ar-Rukban (MAAR) 3 direncanakan menjadi bangunan dua lantai, agar lebih banyak jamaah dapat shalat di dalam masjid.',
	need: `Sejak berdiri, Masjid MAAR 3 telah menjadi pusat ibadah dan pembinaan umat. Seiring bertambahnya jamaah dan berkembangnya kegiatan keislaman, kapasitas dan fasilitas masjid saat ini sudah tidak lagi memadai.

Pada pelaksanaan Shalat Jumat dan Hari Besar Islam, sebagian jamaah harus beribadah di serambi dan area luar masjid. Anak-anak TPIQ pun kerap belajar di ruang terbatas.

Sebagai ikhtiar memakmurkan rumah Allah, DKM Masjid MAAR 3 merencanakan renovasi total masjid menjadi bangunan dua lantai, dengan ruang yang lebih layak untuk shalat berjamaah, TPIQ dan pembinaan remaja, kegiatan pendidikan TK Al Wafa, serta dakwah dan kegiatan sosial umat.`,
	capacityNow: 160,
	capacityNew: 500,
	families: 300,
	verse: {
		text: 'Hanyalah yang memakmurkan masjid-masjid Allah ialah orang-orang yang beriman kepada Allah dan hari kemudian…',
		source: 'QS. At-Taubah: 18'
	},
	hadithBuild: {
		text: 'orang-orang yang akan dibangunkan sebuah istana di surganya Allah SWT, karena telah membangun rumah Allah SWT, dimuka bumi ini.',
		source: 'Hadits Nabi, dikutip dari muqaddimah proposal'
	},
	hadithTrust: {
		text: 'Tunaikanlah amanat terhadap orang yang mengamanatimu dan janganlah berhianat terhadap orang-orang yang mengamanatimu.',
		source: 'HR. Ahmad dan Abu Dawud'
	},
	goals: [
		{ title: 'Pusat kegiatan umat dan masyarakat', body: 'Memfasilitasi berbagai kegiatan keagamaan, pendidikan, dan sosial bagi seluruh lapisan masyarakat, sehingga masjid benar-benar hadir sebagai ruang hidup umat.' },
		{ title: 'Kualitas dan kekhusyukan ibadah', body: 'Pusat keunggulan ibadah, khususnya shalat berjamaah secara rutin, guna membentuk pribadi muslim yang beriman, bertaqwa, dan berakhlak mulia.' },
		{ title: 'Pendidikan dan pencerahan umat', body: 'Pendidikan Islam non-formal, kegiatan TPIQ, pendidikan anak usia dini (TK Al Wafa), kajian keislaman, dan majelis ilmu yang berkesinambungan.' },
		{ title: 'Ukhuwah dan silaturahmi', body: 'Memperkuat ukhuwah Islamiyah, mempererat silaturahmi antar warga muslim, serta membangun hubungan sosial yang harmonis dengan masyarakat sekitar.' },
		{ title: 'Ketaqwaan dan kesadaran umat', body: 'Meningkatkan kesadaran dan tanggung jawab umat dalam memakmurkan masjid dan menghidupkan syiar Islam.' }
	],
	groundbreakingPlan: '1 Muharram 1448 H / 16 Juni 2026',
	groundbreakingActual: '',
	profile: `Masjid Muniroh Abdullah Ar Rukban 3 (Masjid MAAR 3) didirikan dan diresmikan pada hari Ahad, 4 Januari 2015 / 13 Rabiul Awwal 1436 H, di Perumahan Muslim The Orchid Green Park, Kelurahan Pasir Putih, Kecamatan Sawangan, Kota Depok. Pembangunan awalnya merupakan wakaf dari World Assembly of Muslim Youth (WAMY).

Lahan masjid telah resmi diserahkan sebagai Prasarana, Sarana, dan Utilitas Umum (PSU) kepada Pemerintah Daerah, yang dibuktikan dengan Berita Acara Serah Terima PSU, dan digunakan sepenuhnya untuk kepentingan ibadah umat Islam.

Masjid dikelola secara mandiri oleh masyarakat melalui Dewan Kemakmuran Masjid (DKM). Sejak 2 Oktober 2017, masjid berada di bawah naungan Yayasan Masjid Muniroh Abdullah Ar Rukban Orchid Green Park. Renovasi dilakukan tanpa mengubah peruntukan wakaf dan fungsi masjid.`,
	legal: [
		'Badan hukum yayasan: Keputusan Menteri Hukum dan HAM RI Nomor AHU-001816.AH.01.04 Tahun 2017',
		'Terdaftar dan memiliki Nomor ID Masjid resmi',
		'Sertifikat Arah Kiblat dari Kementerian Agama',
		'Surat Rekomendasi dan Dukungan dari Forum Kerukunan Umat Beragama (FKUB)',
		'Izin Pemanfaatan Lahan (IPL) dari Pemerintah Daerah',
		'Surat Dukungan Pembangunan dari Lurah Pasir Putih, serta dukungan unsur kewilayahan setempat'
	],
	activities: [
		'Pendidikan anak usia dini melalui TK Islam Al Wafa',
		"Pembinaan Al-Qur'an melalui TPIQ dan KBMA",
		'Kajian rutin: Tahsin, Tahfidz, Tadabbur, dan Kajian Ahad Subuh',
		'Majelis Dzikir dan Taklim',
		"Program sosial: Sedekah Nasi Jum'at (SIJUM), donor darah, bakti sosial, pembagian daging qurban, dan santunan anak yatim se-RW 08",
		'Pembinaan muslimah dan remaja masjid'
	],
	reporting: [
		'Laporan daring: perolehan dan penggunaan dana dapat dilihat di halaman ini.',
		'Papan informasi masjid: informasi terkini dipublikasikan di papan informasi Masjid MAAR 3.',
		'Penyampaian langsung: laporan dikirimkan kepada Ketua RT/RW setempat dan para donatur.'
	],
	faq: [
		{ q: 'Mengapa masjid perlu direnovasi total?', a: 'Ruang utama bersama serambi utara dan selatan saat ini menampung ±160 jamaah. Saat Shalat Jumat, Tarawih, dan Hari Besar Islam, sebagian jamaah harus shalat di luar. Bangunan baru dua lantai beserta serambi direncanakan menampung ±500 jamaah.' },
		{ q: 'Berapa lama pembangunannya?', a: 'Rencananya ±24 bulan dalam empat fase: struktur, atap, finishing, lalu perabot dan sarana ibadah.' },
		{ q: 'Berapa dana yang dibutuhkan?', a: 'Total Rencana Anggaran Biaya (RAB) dalam proposal adalah Rp2.380.000.000. Rinciannya dapat dilihat di bagian Anggaran.' },
		{ q: 'Apakah harus berdonasi sesuai paket?', a: 'Tidak. Paket bersifat opsional. Bapak/Ibu dapat memilih paket sesuai kemampuan dan niat, atau berdonasi dengan jumlah berapa pun.' },
		{ q: 'Bagaimana saya tahu donasi saya sudah diterima?', a: 'Panitia mencatat setiap donasi yang diterima ke buku kas di halaman ini. Donasi tampil sebagai “Hamba Allah”, kecuali donatur mengizinkan namanya ditampilkan.' },
		{ q: 'Apakah status wakaf masjid berubah?', a: 'Tidak. Renovasi dilakukan tanpa mengubah peruntukan wakaf dan fungsi masjid.' }
	],
	address: 'Perumahan Muslim The Orchid Green Park, Kel. Pasir Putih, Kec. Sawangan, Kota Depok, Jawa Barat',
	mapsUrl: 'https://goo.gl/maps/VFcPbhbEEysyMoM88',
	reportUrl: 'https://s.id/laporandonasirenovasimaar3'
};

export const defaultDonation: DonationSettings = {
	bank: 'Bank Syariah Indonesia (BSI)',
	accountName: 'PEMBANGUNAN MASJID MAAR 3',
	accountNumber: '',
	accountVerified: false,
	qrisMediaId: null,
	kitabisa: [
		{ label: 'Sedekah Masjid MAAR', url: 'https://kitabisa.com/campaign/sedekahmasjidmaar', active: true },
		{ label: 'Pembangunan MAAR 3', url: 'https://kitabisa.com/campaign/pembangunanmaar3', active: true }
	],
	contacts: [],
	confirmMessage: "Assalamu'alaikum, saya ingin mengonfirmasi donasi untuk pembangunan Masjid MAAR 3.",
	opening: { amount: 62_796_802, asOf: '2026-01-09', source: 'Proposal Renovasi Total Masjid MAAR 3, halaman 8' }
};

export interface PhaseSeed { title: string; monthStart: number; monthEnd: number; items: string[]; goal: string }
export const defaultPhases: PhaseSeed[] = [
	{ title: 'Struktur', monthStart: 1, monthEnd: 8, items: ['Pondasi mini pile', 'Kolom, balok, pelat lantai', 'Tangga dan struktur utama'], goal: 'Fondasi utama bangunan 2 lantai' },
	{ title: 'Atap', monthStart: 9, monthEnd: 12, items: ['Dak beton atap utama', 'Baja ringan dan atap selasar', 'Waterproofing'], goal: 'Bangunan terlindung dan siap finishing' },
	{ title: 'Finishing', monthStart: 13, monthEnd: 20, items: ['Dinding, lantai, plafon', 'Pintu, jendela, pengecatan', 'Instalasi listrik dan sanitasi'], goal: 'Masjid siap digunakan secara fungsional' },
	{ title: 'Perabot dan sarana ibadah', monthStart: 21, monthEnd: 24, items: ['Karpet shalat', 'Mimbar dan sound system', 'Sarana TPIQ dan TK Al Wafa'], goal: 'Masjid siap melayani umat secara optimal' }
];

export interface BudgetSeed { code: string; title: string; note: string; items: BudgetItem[] }
/** Proposal halaman 21. Rekap halaman 7 tidak memuat kelompok 6, tetapi totalnya sama: Rp2.380.000.000. */
export const defaultBudget: BudgetSeed[] = [
	{ code: '1', title: 'Pekerjaan persiapan', note: '', items: [
		{ code: '1.1', label: 'Pembersihan, bowplank, direksi keet', amount: 25_000_000 },
		{ code: '1.2', label: 'Pengukuran dan setting', amount: 10_000_000 }
	] },
	{ code: '2', title: 'Pekerjaan struktur', note: 'Berdasarkan dimensi kolom, balok, sloof, pelat sesuai data teknis', items: [
		{ code: '2.1', label: 'Pondasi mini pile + pile cap', amount: 220_000_000 },
		{ code: '2.2', label: 'Sloof beton bertulang', amount: 95_000_000 },
		{ code: '2.3', label: 'Kolom utama dan praktis', amount: 210_000_000 },
		{ code: '2.4', label: 'Balok utama dan balok pendukung', amount: 235_000_000 },
		{ code: '2.5', label: 'Pelat lantai L1 dan L2 (t=150 mm)', amount: 260_000_000 },
		{ code: '2.6', label: 'Tangga beton', amount: 45_000_000 }
	] },
	{ code: '3', title: 'Pekerjaan arsitektur', note: '', items: [
		{ code: '3.1', label: 'Dinding bata + plester aci', amount: 180_000_000 },
		{ code: '3.2', label: 'Lantai keramik/granit standar', amount: 165_000_000 },
		{ code: '3.3', label: 'Plafon (gypsum/rangka hollow)', amount: 95_000_000 },
		{ code: '3.4', label: 'Pintu dan jendela aluminium/kayu', amount: 85_000_000 },
		{ code: '3.5', label: 'Finishing cat interior dan eksterior', amount: 75_000_000 }
	] },
	{ code: '4', title: 'Pekerjaan atap', note: '', items: [
		{ code: '4.1', label: 'Dak beton atap utama', amount: 120_000_000 },
		{ code: '4.2', label: 'Baja ringan selasar + penutup atap', amount: 85_000_000 },
		{ code: '4.3', label: 'Talang dan waterproofing', amount: 45_000_000 }
	] },
	{ code: '5', title: 'Pekerjaan ME dan utilitas', note: '', items: [
		{ code: '5.1', label: 'Instalasi listrik dan lampu', amount: 85_000_000 },
		{ code: '5.2', label: 'Instalasi air bersih dan wudhu', amount: 65_000_000 },
		{ code: '5.3', label: 'Sanitasi dan drainase', amount: 45_000_000 },
		{ code: '5.4', label: 'Sound system dasar', amount: 30_000_000 }
	] },
	{ code: '6', title: 'Pekerjaan luar dan pelengkap', note: '', items: [
		{ code: '6.1', label: 'Area wudhu dan toilet', amount: 110_000_000 },
		{ code: '6.2', label: 'Akses dan perkerasan ringan', amount: 55_000_000 },
		{ code: '6.3', label: 'Pagar ringan dan railing', amount: 40_000_000 }
	] }
];

export interface PackageSeed { name: string; price: number; unit: string; description: string }
export const defaultPackages: PackageSeed[] = [
	{ name: 'Wakaf Kolom', price: 25_000_000, unit: '', description: 'Untuk kolom bangunan masjid.' },
	{ name: 'Wakaf Keramik', price: 500_000, unit: 'm²', description: 'Untuk keramik lantai masjid.' },
	{ name: 'Wakaf Karpet', price: 250_000, unit: 'm²', description: 'Untuk karpet shalat.' }
];
