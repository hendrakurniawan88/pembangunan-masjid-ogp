import { BAHASA, kiriKeKanan, type Bahasa } from './bahasa.ts';
import type { Channel, PhaseStatus } from './types.ts';

const utc = (d: string) => new Date(`${d.length === 7 ? `${d}-01` : d}T00:00:00Z`);

/** Rupiah untuk pembaca luar negeri ditulis "IDR", kode yang dikenali bank di mana pun. */
export function buatFormat(bahasa: Bahasa) {
	const { angka: lokalAngka, tanggal: lokalTanggal } = BAHASA[bahasa];
	const num = new Intl.NumberFormat(lokalAngka);
	const waktu = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lokalTanggal, { ...o, timeZone: 'UTC' });
	const dateLong = waktu({ day: 'numeric', month: 'long', year: 'numeric' });
	const dateShort = waktu({ day: 'numeric', month: 'short', year: 'numeric' });
	const monthLong = waktu({ month: 'long', year: 'numeric' });
	const mata = bahasa === 'id' ? 'Rp' : 'IDR\u00a0';
	const satuan = { id: ['juta', 'miliar'], en: ['million', 'billion'], nl: ['miljoen', 'miljard'], ar: null }[bahasa];

	/** 62796802 -> "Rp62.796.802" */
	const rupiah = (n: number) => kiriKeKanan(bahasa, `${n < 0 ? '-' : ''}${mata}${num.format(Math.abs(n))}`);
	return {
		rupiah,
		angka: (n: number) => num.format(n),
		/** Ringkas ke bawah agar tidak melebihkan: 2380000000 -> "Rp2,38 miliar", 62796802 -> "Rp62,7 juta". Arab selalu utuh: bentuk jamaknya bergantung angka. */
		rupiahRingkas(n: number): string {
			const cut = (v: number, digits: number) => (Math.floor(v * 10 ** digits + 1e-9) / 10 ** digits).toLocaleString(lokalAngka, { maximumFractionDigits: digits });
			if (satuan && n >= 1e9) return `${mata}${cut(n / 1e9, 2)} ${satuan[1]}`;
			if (satuan && n >= 1e6) return `${mata}${cut(n / 1e6, 1)} ${satuan[0]}`;
			return rupiah(n);
		},
		persen: (n: number) => kiriKeKanan(bahasa, `${n.toLocaleString(lokalAngka, { maximumFractionDigits: 1 })}%`),
		/** '2026-01-09' -> "9 Januari 2026" */
		tanggal: (d: string) => (d ? dateLong.format(utc(d)) : ''),
		tanggalRingkas: (d: string) => (d ? dateShort.format(utc(d)) : ''),
		/** '2026-01' -> "Januari 2026" */
		bulan: (m: string) => monthLong.format(utc(m))
	};
}
/** Bahasa Indonesia, untuk server dan admin. Halaman warga memakai terjemah.ts. */
export const { rupiah, angka, rupiahRingkas, persen, tanggal, tanggalRingkas, bulan } = buatFormat('id');
/** Tanggal hari ini di WIB. */
export const hariIni = (now = new Date()) => new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);

export const paragraf = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

export const channelLabel: Record<Channel, string> = {
	transfer: 'Transfer bank',
	qris: 'QRIS',
	kitabisa: 'Kitabisa',
	tunai: 'Tunai',
	lainnya: 'Lainnya'
};
export const statusLabel: Record<PhaseStatus, string> = { rencana: 'Rencana', berjalan: 'Sedang berjalan', selesai: 'Selesai' };

/** "0812-3456" / "+62812" -> tautan WhatsApp; '' bila nomor kosong. */
export function waLink(phone: string, text = ''): string {
	const d = phone.replace(/\D/g, '').replace(/^0/, '62');
	if (!d) return '';
	return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
/** "7123456789" -> "7123 4567 89", hanya untuk ditampilkan. */
export const kelompokRekening = (n: string) => n.replace(/(\d{4})(?=\d)/g, '$1 ');
