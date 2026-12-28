/** Isi kartu pratinjau (og:image) tiap halaman. Penggambarannya di kartu-gambar.ts, supaya halaman biasa tidak memuat sharp. */
import { createHash } from 'node:crypto';
import { persen, rupiah, rupiahRingkas, tanggal } from '../format.ts';
import type { FundSummary, ShareCard, SiteContent, UpdateDetail } from '../types.ts';

export interface Kartu {
	/** lebar: ilustrasi memenuhi kartu; dinding: tulisan dan dinding bata; foto: tulisan dan foto kabar. */
	gaya: 'lebar' | 'dinding' | 'foto';
	label: string;
	judul: string;
	isi: string;
	/** Alamat foto (/media/<id>/besar), paling banyak tiga. */
	foto: string[];
	percent: number;
}

/** Naikkan bila tata letak berubah, supaya WhatsApp dan CDN mengambil gambar baru. */
const TATA_LETAK = 1;

export const kartuBeranda = (c: SiteContent): Kartu => ({
	gaya: 'lebar',
	label: '',
	judul: c.heroTitle,
	isi: `Renovasi total menjadi dua lantai, dari ±${c.capacityNow} menjadi ±${c.capacityNew} jamaah.`,
	foto: [],
	percent: 0
});

/** Angka selalu disertai tanggal: pratinjau yang sudah tersimpan di percakapan tetap benar walau dana bertambah. */
export const kartuLaporan = (f: FundSummary | null): Kartu =>
	f && f.target > 0
		? {
				gaya: 'dinding',
				label: `Terkumpul per ${tanggal(f.collectedAsOf)}`,
				judul: rupiah(f.collected),
				isi: `${persen(f.percent)} dari kebutuhan ${rupiahRingkas(f.target)}. Masih dibutuhkan ${rupiah(f.shortfall)}. Buku kasnya terbuka untuk semua.`,
				foto: [],
				percent: f.percent
			}
		: {
				gaya: 'dinding', label: 'Laporan dana', judul: 'Buku kas yang terbuka untuk semua',
				isi: 'Donasi masuk, pengeluaran, dan rekap bulanan pembangunan masjid.', foto: [], percent: 0
			};

export const kartuKabar = (u: Pick<UpdateDetail, 'title' | 'date' | 'excerpt' | 'phase' | 'photos'>, awalan = 'Kabar'): Kartu => ({
	gaya: 'foto',
	label: `${awalan}, ${tanggal(u.date)}`,
	judul: u.title,
	// Isi yang hanya mengulang judul diganti fasenya.
	isi: u.excerpt.toLowerCase() !== u.title.toLowerCase() ? u.excerpt : u.phase && `Fase ${u.phase.toLowerCase()}`,
	foto: u.photos.slice(0, 3).map((p) => p.src),
	percent: 0
});

export const versiKartu = (k: Kartu) => createHash('sha256').update(JSON.stringify([TATA_LETAK, k])).digest('hex').slice(0, 12);

/** Untuk Meta.svelte. Alamat berubah setiap kali isinya berubah. */
export const tautanKartu = (path: string, k: Kartu): ShareCard => ({
	src: `${path}?v=${versiKartu(k)}`,
	alt: [k.judul, k.label, k.isi].filter(Boolean).join('. ')
});
