import type { Channel, PhaseStatus } from './types.ts';

const num = new Intl.NumberFormat('id-ID');
const dateLong = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateShort = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const monthLong = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const utc = (d: string) => new Date(`${d.length === 7 ? `${d}-01` : d}T00:00:00Z`);

/** 62796802 -> "Rp62.796.802" */
export const rupiah = (n: number) => `${n < 0 ? '-' : ''}Rp${num.format(Math.abs(n))}`;
export const angka = (n: number) => num.format(n);
/** Ringkas ke bawah agar tidak melebihkan: 2380000000 -> "Rp2,38 miliar", 62796802 -> "Rp62,7 juta" */
export function rupiahRingkas(n: number): string {
	const cut = (v: number, digits: number) => (Math.floor(v * 10 ** digits + 1e-9) / 10 ** digits).toLocaleString('id-ID', { maximumFractionDigits: digits });
	if (n >= 1e9) return `Rp${cut(n / 1e9, 2)} miliar`;
	if (n >= 1e6) return `Rp${cut(n / 1e6, 1)} juta`;
	return rupiah(n);
}
export const persen = (n: number) => `${n.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
/** '2026-01-09' -> "9 Januari 2026" */
export const tanggal = (d: string) => (d ? dateLong.format(utc(d)) : '');
export const tanggalRingkas = (d: string) => (d ? dateShort.format(utc(d)) : '');
/** '2026-01' -> "Januari 2026" */
export const bulan = (m: string) => monthLong.format(utc(m));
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
