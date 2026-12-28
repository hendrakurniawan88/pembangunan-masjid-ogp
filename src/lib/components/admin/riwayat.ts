/** Mengubah before/after riwayat menjadi daftar isian yang berubah, dengan sebutan yang sama seperti di form. */
import { channelLabel, rupiah, statusLabel, tanggal } from '#lib/format.ts';

export interface Beda { nama: string; /** null = tidak ada sebelumnya. */ sebelum: string | null; /** null = sudah tidak ada. */ sesudah: string | null }

/** Sebutan isian; dipakai riwayat dan ringkasan galat. */
export const nama: Record<string, string> = {
	// donasi, pengeluaran
	receivedOn: 'Tanggal diterima', spentOn: 'Tanggal dibayar', amount: 'Jumlah', channel: 'Cara donasi', donorName: 'Donatur', donor: 'Donatur',
	hideName: 'Nama disembunyikan', packageName: 'Paket', package: 'Paket', reference: 'Nomor referensi', note: 'Catatan', voidReason: 'Alasan dibatalkan',
	voidedAt: 'Dibatalkan pada', voided: 'Dibatalkan', description: 'Uraian', budgetGroupTitle: 'Kelompok anggaran', budgetGroup: 'Kelompok anggaran', vendor: 'Dibayar kepada',
	// donatur
	name: 'Nama', publicName: 'Nama yang ditampilkan', consentPublic: 'Izin tampil', consentNote: 'Catatan izin', phone: 'Nomor WhatsApp', email: 'Email', berubah: 'Isian yang diubah', dibatalkan: 'Dibatalkan', alasan: 'Alasan dibatalkan', donasi: 'Donasi',
	// kabar, tahapan
	title: 'Judul', date: 'Tanggal', phase: 'Tahapan', phaseTitle: 'Tahapan', body: 'Isi', published: 'Terbit', slug: 'Alamat halaman', photos: 'Foto', alt: 'Keterangan foto',
	monthStart: 'Mulai bulan ke', monthEnd: 'Sampai bulan ke', items: 'Butir', goal: 'Hasil', status: 'Status', progress: 'Progres (%)', startedOn: 'Tanggal mulai', finishedOn: 'Tanggal selesai',
	// RAB, paket
	code: 'Nomor', label: 'Nama', price: 'Harga', unit: 'Satuan', active: 'Ditampilkan', total: 'Total',
	// pengaturan
	bank: 'Bank', accountName: 'Nama pemilik rekening', accountNumber: 'Nomor rekening', accountVerified: 'Rekening sudah dicocokkan', qrisMediaId: 'QRIS', qris: 'QRIS', kitabisa: 'Kitabisa', url: 'Tautan',
	contacts: 'Kontak', role: 'Tugas', confirmMessage: 'Pesan konfirmasi', opening: 'Saldo awal', asOf: 'Sampai tanggal', source: 'Sumber',
	// isi halaman
	notice: 'Pengumuman', heroTitle: 'Judul utama', heroLead: 'Kalimat pembuka', need: 'Mengapa perlu dibangun', capacityNow: 'Daya tampung sekarang', capacityNew: 'Daya tampung nanti', families: 'Jumlah keluarga',
	verse: 'Ayat', hadithBuild: 'Hadits membangun masjid', hadithTrust: 'Hadits amanah', text: 'Teks', goals: 'Tujuan', groundbreakingPlan: 'Rencana peletakan batu pertama', groundbreakingActual: 'Peletakan batu pertama',
	profile: 'Profil masjid', legal: 'Legalitas', activities: 'Kegiatan', reporting: 'Cara pelaporan', faq: 'Tanya jawab', q: 'Pertanyaan', a: 'Jawaban', address: 'Alamat', mapsUrl: 'Tautan peta', reportUrl: 'Tautan laporan lain',
	verseText: 'Teks ayat', verseSource: 'Sumber ayat', hadithBuildText: 'Hadits membangun masjid', hadithBuildSource: 'Sumber hadits membangun masjid', hadithTrustText: 'Hadits amanah', hadithTrustSource: 'Sumber hadits amanah',
	goalTitle: 'Judul tujuan', goalBody: 'Penjelasan tujuan', faqQ: 'Pertanyaan', faqA: 'Jawaban',
	// nama isian yang hanya ada di form
	donorId: 'Donatur', newDonorName: 'Donatur baru', packageId: 'Paket', budgetGroupId: 'Kelompok anggaran', phaseId: 'Tahapan', foto: 'Foto',
	itemCode: 'Nomor pekerjaan', itemLabel: 'Nama pekerjaan', itemAmount: 'Jumlah pekerjaan',
	kitabisaLabel: 'Nama galang dana', kitabisaUrl: 'Tautan Kitabisa', contactName: 'Nama kontak', contactRole: 'Tugas kontak', contactPhone: 'Nomor kontak',
	openingAmount: 'Jumlah saldo awal', openingAsOf: 'Tanggal saldo awal', openingSource: 'Sumber saldo awal'
};
const lewati = new Set(['id', 'version', 'updatedAt', 'updatedBy', 'spent']);
/** Hanya id yang tercatat, jadi cukup disebut dipilih, diganti, atau dikosongkan. */
const rujukan = new Set(['donorId', 'packageId', 'budgetGroupId', 'phaseId', 'qrisMediaId']);
const RUJUKAN = '\u0000';
const uang = new Set(['amount', 'price', 'total']);
const pilihan: Record<string, string> = { ...channelLabel, ...statusLabel };
const waktu = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

function nilai(kunci: string, v: unknown): string {
	if (v === null || v === undefined || v === '') return '';
	if (typeof v === 'boolean') return v ? 'Ya' : 'Tidak';
	if (uang.has(kunci) && /^\d+$/.test(String(v))) return rupiah(Number(v));
	const s = String(v);
	if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return tanggal(s);
	if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return `${waktu.format(new Date(s))} WIB`;
	return kunci === 'channel' || kunci === 'status' ? (pilihan[s] ?? s) : s;
}

/** Objek bertingkat menjadi baris datar: "Kontak 2, Nama" -> "Budi". */
function datar(v: unknown, awal = '', hasil = new Map<string, string>()): Map<string, string> {
	if (v === null || typeof v !== 'object') return hasil;
	for (const [k, x] of Object.entries(v)) {
		if (lewati.has(k)) continue;
		const sebutan = [awal, nama[k] ?? k].filter(Boolean).join(', ');
		if (rujukan.has(k)) hasil.set(sebutan, x === null || x === '' ? '' : RUJUKAN + x);
		else if (k === 'foto' || k === 'donasi') {
			// Riwayat menyimpan id atau jumlahnya; satu id foto sudah terwakili oleh keterangannya.
			if (typeof x !== 'string') hasil.set(sebutan, `${Array.isArray(x) ? x.length : x} ${k}`);
		} else if (Array.isArray(x)) {
			if (x.some((y) => y !== null && typeof y === 'object')) x.forEach((y, i) => datar(y, `${sebutan} ${i + 1}`, hasil));
			else hasil.set(sebutan, x.map((y) => (k === 'berubah' ? (nama[String(y)] ?? String(y)) : String(y))).join('\n'));
		} else if (x !== null && typeof x === 'object') datar(x, sebutan, hasil);
		else hasil.set(sebutan, nilai(k, x));
	}
	return hasil;
}

export function beda(before: unknown, after: unknown): Beda[] {
	const a = datar(before);
	const b = datar(after);
	return [...new Set([...a.keys(), ...b.keys()])]
		.map((k) => ({ nama: k, sebelum: a.get(k) ?? null, sesudah: b.get(k) ?? null }))
		.filter((x) => (x.sebelum ?? '') !== (x.sesudah ?? ''))
		.map((x) =>
			`${x.sebelum ?? ''}${x.sesudah ?? ''}`.startsWith(RUJUKAN)
				? { nama: x.nama, sebelum: null, sesudah: !x.sebelum ? 'Dipilih' : x.sesudah ? 'Diganti' : 'Dikosongkan' }
				: x
		);
}
